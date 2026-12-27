"""Restart-safe execution engine using only native Home Assistant services."""

from __future__ import annotations

import asyncio
from copy import deepcopy
from datetime import datetime, timezone
import logging
import math
from typing import Any
from uuid import uuid4

from homeassistant.core import Context, HomeAssistant, State

from .inventory import Inventory
from .storage import ProgramadorStore
from .validation import ValidationError
from homeassistant.exceptions import HomeAssistantError
from .parameters import resolve_action

_LOGGER = logging.getLogger(__name__)

# Seasonal soil-climate control. The original scene IDs remain compatible inside
# Programador, but their dispatch goes through the guarded native scripts.
CLIMATE_MODE = "input_select.modo_climatizacion"
CLIMATE_INITIALIZED = "input_boolean.suelo_config_inicializada"
CLIMATE_DIRECT_GUARD = "input_boolean.suelo_bloquear_directas_verano"
CLIMATE_CATALOG = "sensor.suelo_control_general"
FLOOR_THERMOSTATS = frozenset({
    "climate.salon_salon",
    "climate.dormitorio_habitacion_principal",
    "climate.despaho_despacho",
    "climate.gonzalo_gonzalo",
    "climate.bano_pasillo_bano_pasillo",
})
CLIMATE_SCRIPTS = {
    "script.encender_calefaccion": "Invierno",
    "script.apagar_calefaccion": "Invierno",
    "script.encender_refrigeracion": "Verano",
    "script.apagar_refrigeracion": "Verano",
}
CLIMATE_LEGACY_SCENES = {
    "scene.casa_" + script_id.split(".", 1)[1]: script_id
    for script_id in CLIMATE_SCRIPTS
}



def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _fingerprint(state: State | None, functional_type: str) -> dict[str, Any] | None:
    if state is None:
        return None
    keys: dict[str, tuple[str, ...]] = {
        "light": ("brightness", "color_mode", "rgb_color", "color_temp_kelvin"),
        "climate": ("temperature", "hvac_mode"),
        "fan": ("percentage",),
        "cover": ("current_position",),
        "switch": (),
        "script": (),
        "scene": (),
    }
    return {
        "state": state.state,
        "attributes": {key: state.attributes.get(key) for key in keys[functional_type]},
    }


class ExecutionEngine:
    """Execute validated actions and persist progress before every wait."""

    def __init__(
        self, hass: HomeAssistant, store: ProgramadorStore, inventory: Inventory
    ) -> None:
        self.hass = hass
        self.store = store
        self.inventory = inventory
        self.tasks: dict[str, asyncio.Task[None]] = {}
        self.entity_locks: dict[str, str] = {}
        self.automation_locks: dict[str, str] = {}
        self._stopping = False

    def _danieta(self):
        return getattr(getattr(self.hass.data.get('danieta_config'),'engine',None),'home',None)

    def _priority(self,execution,entity_id):
        home=self._danieta()
        return home.guard(execution,entity_id) if home else None

    def _resources(self, automation: dict[str, Any]) -> list[str]:
        entities: set[str] = set()
        for action in automation["actions"]:
            if action["type"] not in {"wait", "restore"}:
                entities.update(self.inventory.resolve(action["type"], action["target"], runtime=True))
        return sorted(entities)

    async def async_start(
        self,
        automation: dict[str, Any],
        source: str,
        *,
        scheduled_for: str | None = None,
        user_id: str | None = None,
    ) -> dict[str, Any]:
        automation_id = automation["id"]
        if automation_id in self.automation_locks:
            await self._record_skipped(automation, source, "La automatización ya está ejecutándose")
            return {"started": False, "reason": "automation_running"}
        # Freeze numeric parameters and dynamic group membership per execution.
        # Existing persisted executions retain their original semantics.
        try:
            resolved = deepcopy(automation)
            resolved['actions'] = [resolve_action(self.hass,a) for a in automation['actions']]
            for a in resolved['actions']:
                if a.get('target',{}).get('mode')=='group':
                    members=self.inventory.resolve(a['type'],a['target'],runtime=True)
                    if not members: raise ValueError('Grupo sin dispositivos compatibles')
                    a['target']={'mode':'entities','entity_ids':members}
        except ValueError as err:
            await self._record_skipped(automation,source,str(err))
            return {'started':False,'reason':str(err)}
        resources = self._resources(resolved)
        conflicts = [entity_id for entity_id in resources if entity_id in self.entity_locks]
        if conflicts:
            await self._record_skipped(
                automation,
                source,
                "Recursos ocupados por otra ejecución: " + ", ".join(conflicts),
            )
            return {"started": False, "reason": "resources_busy", "entities": conflicts}
        execution = {
            "id": uuid4().hex,
            "automation_id": automation_id,
            "automation_name": automation["name"],
            "automation": resolved,
            "source": source,
            "scheduled_for": scheduled_for,
            "user_id": user_id,
            "started_at": _now(),
            "action_index": 0,
            "wake_at": None,
            "snapshots": {},
            "expected": {},
            "resources": resources,
        }
        await self.store.async_upsert_execution(execution)
        self._claim(execution)
        self._launch(execution)
        return {"started": True, "execution_id": execution["id"]}

    async def _record_skipped(
        self, automation: dict[str, Any], source: str, reason: str
    ) -> None:
        await self.store.async_add_history(
            {
                "id": uuid4().hex,
                "automation_id": automation["id"],
                "automation_name": automation["name"],
                "source": source,
                "status": "skipped",
                "started_at": _now(),
                "message": reason,
            }
        )

    def _claim(self, execution: dict[str, Any]) -> None:
        execution_id = execution["id"]
        self.automation_locks[execution["automation_id"]] = execution_id
        for entity_id in execution["resources"]:
            self.entity_locks[entity_id] = execution_id

    def _release(self, execution: dict[str, Any]) -> None:
        execution_id = execution["id"]
        if self.automation_locks.get(execution["automation_id"]) == execution_id:
            self.automation_locks.pop(execution["automation_id"], None)
        for entity_id in execution["resources"]:
            if self.entity_locks.get(entity_id) == execution_id:
                self.entity_locks.pop(entity_id, None)

    def _launch(self, execution: dict[str, Any]) -> None:
        task = self.hass.async_create_background_task(
            self._async_execute(execution),
            f"programador execution {execution['id']}",
            eager_start=True,
        )
        self.tasks[execution["id"]] = task

    async def async_resume(self) -> None:
        for execution in list(self.store.data["executions"]):
            automation = self.store.automation(execution["automation_id"])
            if automation is None:
                await self.store.async_remove_execution(execution["id"])
                continue
            conflicts = [
                entity_id
                for entity_id in execution.get("resources", [])
                if entity_id in self.entity_locks
            ]
            if conflicts or execution["automation_id"] in self.automation_locks:
                await self.store.async_add_history(
                    {
                        "id": execution["id"],
                        "automation_id": execution["automation_id"],
                        "automation_name": execution["automation_name"],
                        "source": "recovery",
                        "status": "error",
                        "started_at": execution["started_at"],
                        "message": "Conflicto al recuperar la ejecución persistida",
                    }
                )
                await self.store.async_remove_execution(execution["id"])
                continue
            self._claim(execution)
            self._launch(execution)

    async def _async_execute(self, execution: dict[str, Any]) -> None:
        status = "completed"
        message = "Ejecución finalizada"
        preserve_for_restart = False
        try:
            if execution.get("wake_at"):
                wake_at = datetime.fromisoformat(execution["wake_at"])
                remaining = (wake_at - datetime.now(timezone.utc)).total_seconds()
                if remaining > 0:
                    await asyncio.sleep(remaining)
                execution["wake_at"] = None
                await self.store.async_upsert_execution(execution)
            actions = execution["automation"]["actions"]
            while execution["action_index"] < len(actions):
                action = actions[execution["action_index"]]
                if action["type"] == "wait":
                    if (len(actions) == 3 and execution["action_index"] == 1
                        and actions[0].get("type") == "climate" and actions[0].get("operation") == "set_temperature"
                        and actions[2].get("type") == "restore" and not execution.get("temperature_records")
                        and not execution.get("successful_calls")):
                        break
                    execution["action_index"] += 1
                    wake_at = datetime.now(timezone.utc).timestamp() + action["seconds"]
                    execution["wake_at"] = datetime.fromtimestamp(
                        wake_at, timezone.utc
                    ).isoformat()
                    await self.store.async_upsert_execution(execution)
                    await asyncio.sleep(action["seconds"])
                    execution["wake_at"] = None
                    await self.store.async_upsert_execution(execution)
                    continue
                await self._async_action(execution, action)
                execution["action_index"] += 1
                await self.store.async_upsert_execution(execution)
            failures = execution.get("failures", [])
            skipped = execution.get("skipped_actions", [])
            if failures:
                status = "partial" if execution.get("successful_calls", 0) else "error"
                message = ("Ejecución parcial: " if status == "partial" else "Sin acciones completadas: ") + "; ".join(failures + skipped)
            elif skipped:
                status = "partial" if execution.get("successful_calls", 0) else "skipped"
                message = ("Ejecución parcial: " if status == "partial" else "Omitida: ") + "; ".join(skipped)
        except asyncio.CancelledError:
            if self._stopping:
                preserve_for_restart = True
            else:
                status = "cancelled"
                message = "Ejecución cancelada"
        except Exception as err:  # noqa: BLE001
            _LOGGER.exception("Programador execution %s failed", execution["id"])
            status = "error"
            message = str(err)
        finally:
            self.tasks.pop(execution["id"], None)
            self._release(execution)
            if not preserve_for_restart:
                await self.store.async_remove_execution(execution["id"])
                await self.store.async_add_history(
                    {
                        "id": execution["id"],
                        "automation_id": execution["automation_id"],
                        "automation_name": execution["automation_name"],
                        "source": execution["source"],
                        "status": status,
                        "started_at": execution["started_at"],
                        "message": message + (" | " + " | ".join(execution.get("details", [])) if execution.get("details") else ""),
                        "details": execution.get("details", []),
                    }
                )

    def _climate_state(self, entity_id: str) -> str:
        state = self.hass.states.get(entity_id)
        return state.state if state is not None else "unknown"

    def _is_floor_thermostat(self, entity_id: str) -> bool:
        if entity_id == "climate.salon_aire_salon" or not entity_id.startswith("climate."):
            return False
        if entity_id in FLOOR_THERMOSTATS:
            return True
        catalog = self.hass.states.get(CLIMATE_CATALOG)
        ids = catalog.attributes.get("termostatos", []) if catalog else []
        return isinstance(ids, (list, tuple, set)) and entity_id in ids

    def _direct_floor_block_reason(self, entity_id: str, kind: str) -> str | None:
        if kind != "climate" or not self._is_floor_thermostat(entity_id):
            return None
        if self._climate_state(CLIMATE_INITIALIZED) != "on":
            return "configuración de suelo no inicializada"
        season = self._climate_state(CLIMATE_MODE)
        if season not in {"Invierno", "Verano"}:
            return "modo de climatización no disponible"
        # Fail closed in summer if the optional helper is unavailable.
        if season == "Verano" and self._climate_state(CLIMATE_DIRECT_GUARD) != "off":
            return "acción directa del suelo bloqueada en Verano"
        return None

    def _climate_script_for(self, kind: str, entity_id: str) -> str | None:
        if kind == "scene":
            return CLIMATE_LEGACY_SCENES.get(entity_id)
        if kind == "script" and entity_id in CLIMATE_SCRIPTS:
            return entity_id
        return None

    def _record_action_skip(self, execution: dict[str, Any], entity_id: str, reason: str) -> None:
        execution.setdefault("skipped_actions", []).append(
            f"Acción {execution['action_index'] + 1}, {entity_id}: {reason}"
        )
        _LOGGER.info("Programador: %s", execution["skipped_actions"][-1])

    async def _async_climate_script(
        self, execution: dict[str, Any], original_id: str, script_id: str
    ) -> None:
        required = CLIMATE_SCRIPTS[script_id]
        if self._climate_state(CLIMATE_INITIALIZED) != "on":
            self._record_action_skip(execution, original_id, "configuración de suelo no inicializada")
            return
        actual = self._climate_state(CLIMATE_MODE)
        if actual != required:
            self._record_action_skip(execution, original_id, f"requiere {required}; modo actual: {actual}")
            return
        service = script_id.split(".", 1)[1]
        # Calling the script's own service (not script.turn_on) waits until it
        # finishes, so an existing Programador wait starts after the command.
        if not self.hass.services.has_service("script", service):
            raise ValidationError(f"Script de climatización no disponible: {script_id}")
        await self.hass.services.async_call(
            "script", service, {}, blocking=True,
            context=Context(user_id=execution.get("user_id")),
        )
        execution["successful_calls"] = execution.get("successful_calls", 0) + 1

    def _temperature(self, entity_id: str) -> float | None:
        state = self.hass.states.get(entity_id)
        if state is None or state.state in {"unknown", "unavailable"}:
            return None
        try:
            value = float(state.attributes.get("temperature"))
            return value if math.isfinite(value) else None
        except (ValueError, TypeError):
            return None

    @staticmethod
    def _same_temperature(a, b) -> bool:
        return a is not None and b is not None and math.isclose(float(a), float(b), abs_tol=0.01)

    def _event(self, execution, entity_id, message):
        entry = f"{_now()} {entity_id}: {message}"
        execution.setdefault("details", []).append(entry)
        _LOGGER.info("Programador: %s", entry)

    def _temperature_guard(self, entity_id, record):
        block = self._direct_floor_block_reason(entity_id, "climate")
        if block:
            return block
        if record.get("suelo_season") is not None and record["suelo_season"] != self._climate_state(CLIMATE_MODE):
            return "la estación cambió desde la captura"
        return None

    async def _confirmed_temperature(self, execution, entity_id, target, record, *, restoring=False, respect=True):
        # Only absolute temperature commands are retried; never toggle.
        # Recovery uses the same durable deadline, even after a restart.
        key = "restore_deadline" if restoring else "apply_deadline"
        deadline = record.setdefault(key, datetime.now(timezone.utc).timestamp() + (900 if restoring else 100))
        await self.store.async_upsert_execution(execution)
        original = record.get("original")
        requested = record.get("requested")
        delays = (0, 5, 15, 30) if not restoring else (0, 5, 15, 30, 60, 120, 120, 120, 120, 120, 120)
        last = "sin confirmación"
        for attempt, delay in enumerate(delays, 1):
            remaining = deadline - datetime.now(timezone.utc).timestamp()
            if remaining <= 0:
                break
            if delay:
                await asyncio.sleep(min(delay, remaining))
            if datetime.now(timezone.utc).timestamp() >= deadline:
                break
            block = (self.vacation.target_block(execution["automation"], entity_id) if getattr(self, "vacation", None) else None) or self._priority(execution,entity_id) or self._temperature_guard(entity_id, record)
            if block:
                raise ValidationError(block)
            current = self._temperature(entity_id)
            if self._same_temperature(current, target):
                self._event(execution, entity_id, f"{'Restauración' if restoring else 'Consigna'} confirmada: {target} °C")
                return True
            if respect and current is not None and not any(self._same_temperature(current, v) for v in (original, requested)):
                self._record_action_skip(execution, entity_id, f"cambio externo de consigna a {current} °C; no se sobrescribe")
                return False
            state = self.hass.states.get(entity_id)
            if respect and state is not None and state.state not in {"unknown", "unavailable"} and record.get("original_mode") and state.state != record["original_mode"]:
                self._record_action_skip(execution, entity_id, "cambio externo de modo HVAC; no se sobrescribe")
                return False
            if current is None:
                last = "entidad no disponible o consigna desconocida"
                self._event(execution, entity_id, f"Intento {attempt}: {last}")
                continue
            try:
                self._event(execution, entity_id, f"Intento {attempt}: solicitar {target} °C")
                await asyncio.wait_for(self.hass.services.async_call(
                    "climate", "set_temperature", {"entity_id": entity_id, "temperature": target},
                    blocking=True, context=Context(user_id=execution.get("user_id")),
                ), timeout=15)
            except Exception as err:
                last = str(err) or type(err).__name__
                self._event(execution, entity_id, f"Orden no confirmada: {last}")
            # Even rejected or timed-out calls can have reached the device.
            for _ in range(10):
                block = (self.vacation.target_block(execution["automation"], entity_id) if getattr(self, "vacation", None) else None) or self._priority(execution,entity_id) or self._temperature_guard(entity_id, record)
                if block:
                    raise ValidationError(block)
                current = self._temperature(entity_id)
                if self._same_temperature(current, target):
                    self._event(execution, entity_id, f"Confirmado: {target} °C (intento {attempt})")
                    return True
                if respect and current is not None and not any(self._same_temperature(current, v) for v in (original, requested)):
                    self._record_action_skip(execution, entity_id, f"cambio externo a {current} °C")
                    return False
                if datetime.now(timezone.utc).timestamp() >= deadline:
                    break
                await asyncio.sleep(1)
            await self.store.async_upsert_execution(execution)
        raise ValidationError(f"{'Restauración' if restoring else 'Consigna'} {target} °C no confirmada: {last}")

    async def _async_temperature_action(self, execution, action, entity_id, snapshot):
        # Keep the original value across a crash between command and confirmation.
        records = execution.setdefault("temperature_records", {})
        key = f"{execution['action_index']}:{entity_id}"
        record = records.get(key)
        if record is None:
            original = self._temperature(entity_id)
            if original is None:
                raise ValidationError("No se puede capturar la consigna original")
            state = self.hass.states.get(entity_id)
            record = {"original": original, "requested": action["params"]["value"], "original_mode": state.state}
            if self._is_floor_thermostat(entity_id):
                record["suelo_season"] = self._climate_state(CLIMATE_MODE)
            records[key] = record
            self._event(execution, entity_id, f"Consigna anterior: {original} °C")
        if snapshot is not None:
            saved = snapshot.setdefault(entity_id, {"functional_type": "climate", "value": {"state": record["original_mode"], "attributes": {"temperature": record["original"]}}, "suelo_season": record.get("suelo_season")})
            # JSON persistence breaks shared object identity; reconnect on resume.
            saved["temperature_record"] = record
        await self.store.async_upsert_execution(execution)
        if record.get("confirmed"):
            return
        if await self._confirmed_temperature(execution, entity_id, record["requested"], record):
            record["confirmed"] = True
            execution["successful_calls"] = execution.get("successful_calls", 0) + 1
        await self.store.async_upsert_execution(execution)

    async def _async_action(
        self, execution: dict[str, Any], action: dict[str, Any]
    ) -> None:
        if action["type"] == "restore":
            await self._async_restore(execution, action)
            return
        entity_ids = self.inventory.resolve(action["type"], action["target"], runtime=True)
        failures = execution.setdefault("failures", [])
        if not entity_ids:
            failures.append(f"Acción {execution['action_index'] + 1}: sin entidades")
            return
        snapshot = None
        if action.get("save_before"):
            snapshot = execution["snapshots"].setdefault(action["snapshot_key"], {})
        for entity_id in entity_ids:
            try:
                vacation = getattr(self, "vacation", None)
                reason = (vacation.target_block(execution["automation"], entity_id) if vacation else None) or self._priority(execution,entity_id)
                if reason:
                    self._record_action_skip(execution, entity_id, reason)
                    continue
                home=self._danieta()
                if home:home.scheduled(execution,entity_id)
                # Intercept both public climate scripts and the four legacy scenes.
                # The native scripts independently verify the mode on each device.
                guarded_script = self._climate_script_for(action["type"], entity_id)
                if guarded_script is not None:
                    await self._async_climate_script(execution, entity_id, guarded_script)
                    continue
                block = self._direct_floor_block_reason(entity_id, action["type"])
                if block is not None:
                    self._record_action_skip(execution, entity_id, block)
                    continue
                if action["type"] == "climate" and action["operation"] == "set_temperature":
                    individual = {**action, "target": {"mode": "entities", "entity_ids": [entity_id]}}
                    self.inventory.validate_action(individual, require_available=False)
                    await self._async_temperature_action(execution, action, entity_id, snapshot)
                    continue
                # Validate each device independently, including its current availability.
                individual = {**action, "target": {"mode": "entities", "entity_ids": [entity_id]}}
                self.inventory.validate_action(individual, require_available=True)
                if snapshot is not None:
                    snapshot[entity_id] = {
                        "functional_type": action["type"],
                        "value": _fingerprint(self.hass.states.get(entity_id), action["type"]),
                    }
                    if action["type"] == "climate" and self._is_floor_thermostat(entity_id):
                        snapshot[entity_id]["suelo_season"] = self._climate_state(CLIMATE_MODE)
                    await self.store.async_upsert_execution(execution)
                if entity_id == "script.danieta_roomba":
                    favorite = "favorite_id" in action.get("params", {})
                    if not favorite and not action.get("params", {}).get("tipo"):
                        self._record_action_skip(execution, entity_id, "Falta la selección de limpieza")
                        continue
                    try:
                        await self.hass.services.async_call(
                            "danieta_roomba", "control", {"orden": "favorito" if favorite else "iniciar", **action["params"]},
                            blocking=True, context=Context(user_id=execution.get("user_id")),
                        )
                    except HomeAssistantError as err:
                        self._record_action_skip(execution, entity_id, str(err))
                        continue
                    execution["successful_calls"] = execution.get("successful_calls", 0) + 1
                    continue
                domain, service, data = self._service(action, [entity_id])
                await self.hass.services.async_call(
                    domain, service, data, blocking=True,
                    context=Context(user_id=execution.get("user_id")),
                )
                execution["successful_calls"] = execution.get("successful_calls", 0) + 1
                execution["expected"][entity_id] = _fingerprint(
                    self.hass.states.get(entity_id), action["type"]
                )
            except Exception as err:
                failures.append(f"Acción {execution['action_index'] + 1}, {entity_id}: {err}")
                _LOGGER.warning("Programador: %s", failures[-1])
        

    def _service(
        self, action: dict[str, Any], entity_ids: list[str]
    ) -> tuple[str, str, dict[str, Any]]:
        kind = action["type"]
        operation = action["operation"]
        params = action.get("params", {})
        data: dict[str, Any] = {"entity_id": entity_ids}
        if kind == "light":
            native_groups: dict[str, list[str]] = {"light": [], "switch": []}
            for entity_id in entity_ids:
                native_groups[entity_id.split(".", 1)[0]].append(entity_id)
            if operation in {"turn_on", "turn_off", "toggle"} and native_groups["switch"]:
                # Mixed native domains are split by the caller through a dedicated path.
                return "homeassistant", operation, data
            # Only read params.value for operations that actually require it.
            # The old eagerly evaluated mapping raised KeyError for ordinary ON/OFF.
            if operation in {"turn_on", "turn_off", "toggle"}:
                return "light", operation, data
            parameter = {
                "brightness": "brightness_pct",
                "rgb_color": "rgb_color",
                "color_temp": "color_temp_kelvin",
            }[operation]
            data[parameter] = params["value"]
            return "light", "turn_on", data
        if kind == "climate":
            if operation == "set_temperature":
                data["temperature"] = params["value"]
                return "climate", "set_temperature", data
            data["hvac_mode"] = params["value"]
            return "climate", "set_hvac_mode", data
        if kind == "fan":
            if operation == "set_percentage":
                data["percentage"] = params["value"]
                return "fan", "set_percentage", data
            return "fan", operation, data
        if kind == "cover":
            mapping = {
                "open": "open_cover",
                "close": "close_cover",
                "stop": "stop_cover",
                "set_position": "set_cover_position",
            }
            if operation == "set_position":
                data["position"] = params["value"]
            return "cover", mapping[operation], data
        if kind == "switch":
            return "switch", operation, data
        if kind == "script":
            return "script", "turn_on", data
        return "scene", "turn_on", data

    async def _async_restore(
        self, execution: dict[str, Any], action: dict[str, Any]
    ) -> None:
        snapshots = execution["snapshots"].get(action["snapshot_key"])
        if snapshots is None:
            raise ValidationError(f"No existe la captura {action['snapshot_key']}")
        for entity_id, snapshot in snapshots.items():
            vacation = getattr(self, "vacation", None)
            reason = (vacation.target_block(execution["automation"], entity_id) if vacation else None) or self._priority(execution,entity_id)
            if reason:
                self._record_action_skip(execution, entity_id, reason)
                continue
            block = self._direct_floor_block_reason(entity_id, snapshot["functional_type"])
            if block is None and snapshot["functional_type"] == "climate" and self._is_floor_thermostat(entity_id):
                captured_season = snapshot.get("suelo_season")
                if captured_season is not None and captured_season != self._climate_state(CLIMATE_MODE):
                    block = "la estación cambió desde la captura; no se restaura la consigna anterior"
            if block is not None:
                self._record_action_skip(execution, entity_id, "Restauración: " + block)
                continue
            record = snapshot.get("temperature_record")
            if record is not None:
                if record.get("restored"):
                    continue
                try:
                    self._event(execution, entity_id, "Restauración pendiente de confirmación")
                    if await self._confirmed_temperature(execution, entity_id, record["original"], record, restoring=True, respect=action["respect_manual_changes"]):
                        record["restored"] = True
                        execution["successful_calls"] = execution.get("successful_calls", 0) + 1
                    await self.store.async_upsert_execution(execution)
                except Exception as err:
                    execution.setdefault("failures", []).append(f"Restaurar {entity_id}: {err}")
                continue
            current = self.hass.states.get(entity_id)
            expected = execution["expected"].get(entity_id)
            if action["respect_manual_changes"] and _fingerprint(
                current, snapshot["functional_type"]
            ) != expected:
                self._record_action_skip(execution, entity_id, "Restauración omitida: estado distinto del esperado")
                continue
            try:
                if current is None or current.state in {"unknown", "unavailable"}:
                    raise ValidationError("Entidad no disponible")
                await self._restore_entity(execution, entity_id, snapshot)
                execution["successful_calls"] = execution.get("successful_calls", 0) + 1
            except Exception as err:
                execution.setdefault("failures", []).append(f"Restaurar {entity_id}: {err}")

    async def _restore_entity(
        self, execution: dict[str, Any], entity_id: str, snapshot: dict[str, Any]
    ) -> None:
        kind = snapshot["functional_type"]
        value = snapshot["value"]
        if value is None:
            return
        attrs = value["attributes"]
        context = Context(user_id=execution.get("user_id"))
        domain = entity_id.split(".", 1)[0]
        service: str
        data: dict[str, Any] = {"entity_id": entity_id}
        if kind in {"light", "switch"}:
            service = "turn_on" if value["state"] == "on" else "turn_off"
            if domain == "light" and service == "turn_on":
                if attrs.get("brightness") is not None:
                    data["brightness"] = attrs["brightness"]
                color_mode = attrs.get("color_mode")
                if color_mode in {"hs", "xy", "rgb", "rgbw", "rgbww"} and attrs.get("rgb_color") is not None:
                    data["rgb_color"] = attrs["rgb_color"]
                elif color_mode == "color_temp" and attrs.get("color_temp_kelvin") is not None:
                    data["color_temp_kelvin"] = attrs["color_temp_kelvin"]
        elif kind == "climate":
            if attrs.get("temperature") is not None:
                await self.hass.services.async_call(
                    "climate",
                    "set_temperature",
                    {"entity_id": entity_id, "temperature": attrs["temperature"]},
                    blocking=True,
                    context=context,
                )
            if value["state"] not in {"unknown", "unavailable"}:
                await self.hass.services.async_call(
                    "climate",
                    "set_hvac_mode",
                    {"entity_id": entity_id, "hvac_mode": value["state"]},
                    blocking=True,
                    context=context,
                )
            return
        elif kind == "fan":
            if value["state"] == "off":
                service = "turn_off"
            elif attrs.get("percentage") is not None:
                service = "set_percentage"
                data["percentage"] = attrs["percentage"]
            else:
                service = "turn_on"
        elif kind == "cover":
            if attrs.get("current_position") is not None:
                service = "set_cover_position"
                data["position"] = attrs["current_position"]
            else:
                service = "open_cover" if value["state"] == "open" else "close_cover"
        else:
            return
        await self.hass.services.async_call(
            domain, service, data, blocking=True, context=context
        )

    async def async_shutdown(self) -> None:
        self._stopping = True
        tasks = list(self.tasks.values())
        for task in tasks:
            task.cancel()
        if tasks:
            await asyncio.gather(*tasks, return_exceptions=True)

