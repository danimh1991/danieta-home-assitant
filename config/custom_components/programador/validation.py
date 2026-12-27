"""Strict data validation for the Programador public API."""

from __future__ import annotations

from copy import deepcopy
from datetime import time, datetime
from typing import Any
from uuid import uuid4

from .parameters import LIMITS, reference
from .const import FUNCTIONAL_TYPES, HISTORY_LIMIT_DEFAULT, RECOVERY_WINDOW_MINUTES_DEFAULT


class ValidationError(ValueError):
    """Raised when public configuration is invalid."""


OPERATIONS: dict[str, set[str]] = {
    "light": {"turn_on", "turn_off", "toggle", "brightness", "rgb_color", "color_temp"},
    "climate": {"set_temperature", "set_hvac_mode"},
    "fan": {"turn_on", "turn_off", "toggle", "set_percentage"},
    "cover": {"open", "close", "stop", "set_position"},
    "switch": {"turn_on", "turn_off", "toggle"},
    "script": {"run"},
    "scene": {"activate"},
}


def _text(value: Any, field: str, maximum: int) -> str:
    if not isinstance(value, str) or not value.strip() or len(value.strip()) > maximum:
        raise ValidationError(f"{field}: texto obligatorio de 1 a {maximum} caracteres")
    return value.strip()


def _number(value: Any, field: str, minimum: float, maximum: float) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValidationError(f"{field}: debe ser numérico")
    result = float(value)
    if not minimum <= result <= maximum:
        raise ValidationError(f"{field}: debe estar entre {minimum} y {maximum}")
    return result


def validate_target(target: Any) -> dict[str, Any]:
    if not isinstance(target, dict):
        raise ValidationError("target: selección obligatoria")
    mode = target.get("mode")
    if mode not in {"entities", "area", "all", "group"}:
        raise ValidationError("target.mode: debe ser entities, area, group o all")
    result: dict[str, Any] = {"mode": mode}
    if mode == "entities":
        values = target.get("entity_ids")
        if not isinstance(values, list) or not values or len(values) > 200:
            raise ValidationError("target.entity_ids: selecciona entre 1 y 200 entidades")
        if any(not isinstance(item, str) or "." not in item for item in values):
            raise ValidationError("target.entity_ids: contiene una entidad no válida")
        result["entity_ids"] = list(dict.fromkeys(values))
    elif mode == "area":
        values = target.get("area_ids")
        if not isinstance(values, list) or not values or len(values) > 100:
            raise ValidationError("target.area_ids: selecciona entre 1 y 100 estancias")
        if any(not isinstance(item, str) or not item for item in values):
            raise ValidationError("target.area_ids: contiene una estancia no válida")
        result["area_ids"] = list(dict.fromkeys(values))
    elif mode == "group":
        result["group_id"] = _text(target.get("group_id"), "group_id", 100)
    return result


def validate_schedule(value: Any) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValidationError("schedule: configuración obligatoria")
    schedule_type = value.get("type")
    if schedule_type == "once":
        try:
            dt = datetime.fromisoformat(value["at"])
            if dt.tzinfo is None: raise ValueError()
        except (KeyError, TypeError, ValueError) as err:
            raise ValidationError("Fecha puntual inválida; requiere zona horaria") from err
        return {"type": "once", "at": dt.isoformat()}
    if schedule_type == "manual":
        return {"type": "manual"}
    if schedule_type not in {"times", "interval"}:
        raise ValidationError("schedule.type: debe ser times, interval o manual")
    weekdays = value.get("weekdays", list(range(7)))
    if (
        not isinstance(weekdays, list)
        or not weekdays
        or any(type(day) is not int or day < 0 or day > 6 for day in weekdays)
    ):
        raise ValidationError("schedule.weekdays: usa días 0..6")
    result: dict[str, Any] = {
        "type": schedule_type,
        "weekdays": sorted(set(weekdays)),
    }
    if schedule_type == "times":
        values = value.get("times")
        if not isinstance(values, list) or not values or len(values) > 48:
            raise ValidationError("schedule.times: añade entre 1 y 48 horas")
        parsed: list[str] = []
        for item in values:
            try:
                current = time.fromisoformat(item)
            except (TypeError, ValueError) as err:
                raise ValidationError(f"schedule.times: hora no válida: {item}") from err
            if current.second or current.microsecond or len(item) != 5:
                raise ValidationError("schedule.times: usa el formato HH:MM")
            parsed.append(item)
        result["times"] = sorted(set(parsed))
    else:
        interval = int(_number(value.get("interval_minutes"), "interval_minutes", 1, 1440))
        offset = int(_number(value.get("offset_minutes", 0), "offset_minutes", 0, interval - 1))
        result.update(interval_minutes=interval, offset_minutes=offset)
    return result


def validate_action(value: Any, position: int) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValidationError(f"actions[{position}]: debe ser un objeto")
    kind = value.get("type")
    action_id = value.get("id") if isinstance(value.get("id"), str) else uuid4().hex
    if kind == "wait":
        if value.get("seconds_entity"):
            try: return {"id": action_id, "type": "wait", "seconds_entity": reference(value["seconds_entity"])}
            except ValueError as err: raise ValidationError(str(err)) from err
        seconds = _number(value.get("seconds"), f"actions[{position}].seconds", 1, 86400)
        return {"id": action_id, "type": "wait", "seconds": seconds}
    if kind == "restore":
        return {
            "id": action_id,
            "type": "restore",
            "snapshot_key": _text(value.get("snapshot_key"), "snapshot_key", 64),
            "respect_manual_changes": bool(value.get("respect_manual_changes", True)),
        }
    if kind not in FUNCTIONAL_TYPES:
        raise ValidationError(f"actions[{position}].type: tipo no permitido")
    operation = value.get("operation")
    if operation not in OPERATIONS[kind]:
        raise ValidationError(f"actions[{position}].operation: acción no permitida para {kind}")
    result: dict[str, Any] = {
        "id": action_id,
        "type": kind,
        "operation": operation,
        "target": validate_target(value.get("target")),
    }
    params = value.get("params", {})
    if not isinstance(params, dict):
        raise ValidationError(f"actions[{position}].params: debe ser un objeto")
    clean: dict[str, Any] = {}
    if kind == "script" and result["target"].get("entity_ids") == ["script.danieta_roomba"]:
        if "favorite_id" in params:
            if set(params) != {"favorite_id"}:
                raise ValidationError("Un favorito no admite parámetros de limpieza adicionales")
            result["params"] = {"favorite_id": _text(params["favorite_id"], "favorito", 160)}
            return result
        rooms = params.get("areas", [])
        whole = params.get("vivienda", False)
        if (type(whole) is not bool or not isinstance(rooms, list) or whole == bool(rooms)
                or len(rooms) > 100 or not all(isinstance(r, str) and r for r in rooms)):
            raise ValidationError("Roomba · indica estancias o toda la vivienda")
        clean = {"areas": list(dict.fromkeys(rooms)), "vivienda": whole}
        for key in ("intensidad", "tipo"):
            clean[key] = _text(params.get(key), key, 64)
    elif params.get("value_entity"):
        if operation not in LIMITS: raise ValidationError("La operación no admite parámetros")
        try: clean["value_entity"] = reference(params["value_entity"])
        except ValueError as err: raise ValidationError(str(err)) from err
    elif operation in {"brightness", "set_percentage", "set_position"}:
        clean["value"] = _number(params.get("value"), "params.value", 0, 100)
    elif operation == "rgb_color":
        rgb = params.get("value")
        if not isinstance(rgb, list) or len(rgb) != 3:
            raise ValidationError("params.value: usa [rojo, verde, azul]")
        clean["value"] = [int(_number(item, "rgb", 0, 255)) for item in rgb]
    elif operation == "color_temp":
        clean["value"] = _number(params.get("value"), "params.value", 1000, 12000)
    elif operation == "set_temperature":
        clean["value"] = _number(params.get("value"), "params.value", 5, 40)
    elif operation == "set_hvac_mode":
        clean["value"] = _text(params.get("value"), "params.value", 32)
    result["params"] = clean
    if value.get("save_before"):
        result["save_before"] = True
        result["snapshot_key"] = _text(value.get("snapshot_key"), "snapshot_key", 64)
    return result


def validate_automation(value: Any, *, existing_id: str | None = None) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValidationError("automation: debe ser un objeto")
    actions = value.get("actions")
    if not isinstance(actions, list) or not actions or len(actions) > 100:
        raise ValidationError("actions: añade entre 1 y 100 acciones")
    clean_actions = [validate_action(action, index) for index, action in enumerate(actions)]
    available_snapshots: set[str] = set()
    for index, action in enumerate(clean_actions):
        if action.get("save_before"):
            if action["snapshot_key"] in available_snapshots:
                raise ValidationError("snapshot_key: cada captura debe tener un nombre único")
            available_snapshots.add(action["snapshot_key"])
        if action["type"] == "restore" and action["snapshot_key"] not in available_snapshots:
            raise ValidationError(
                f"actions[{index}]: la restauración debe referirse a una captura anterior"
            )
    result = {
        "id": existing_id or value.get("id") or uuid4().hex,
        "name": _text(value.get("name"), "name", 100),
        "description": str(value.get("description", "")).strip()[:500],
        "icon": str(value.get("icon", "mdi:clock-outline"))[:80],
        "category": str(value.get("category", "")).strip()[:80],
        "enabled": bool(value.get("enabled", False)),
        "overlap_policy": "skip",
        "expose_button": value.get("expose_button", False) is True,
        "schedule": validate_schedule(value.get("schedule")),
        "actions": clean_actions,
    }
    scope = value.get("scope", "always")
    if scope not in {"always", "normal", "vacation"}:
        raise ValidationError("Ámbito inválido")
    result["scope"] = scope
    if result["schedule"]["type"] == "manual":
        result["enabled"] = False
    return result


def validate_automation_batch(value: Any) -> list[dict[str, Any]]:
    """Validate a pasted batch and always make imported automations inactive."""
    if not isinstance(value, list) or not value or len(value) > 200:
        raise ValidationError("Importación: añade entre 1 y 200 automatizaciones")
    result: list[dict[str, Any]] = []
    for index, item in enumerate(value, start=1):
        if not isinstance(item, dict):
            raise ValidationError(f"Automatización {index}: debe ser un objeto")
        raw = deepcopy(item)
        raw.pop("id", None)
        for action in raw.get("actions", []):
            if isinstance(action, dict):
                action.pop("id", None)
        try:
            automation = validate_automation(raw)
        except ValidationError as err:
            raise ValidationError(f"Automatización {index}: {err}") from err
        automation["enabled"] = False
        result.append(automation)
    return result


def validate_settings(value: Any) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValidationError("settings: debe ser un objeto")
    categories = value.get("categories", [])
    if not isinstance(categories, list) or len(categories) > 50:
        raise ValidationError("categories: máximo 50 categorías")
    clean_categories = list(
        dict.fromkeys(_text(item, "category", 80) for item in categories)
    )
    switches = value.get("light_switches", [])
    if not isinstance(switches, list) or len(switches) > 200:
        raise ValidationError("light_switches: máximo 200 entidades")
    if any(not isinstance(item, str) or not item.startswith("switch.") for item in switches):
        raise ValidationError("light_switches: solo admite entidades switch.*")
    return {
        "categories": clean_categories,
        "light_switches": list(dict.fromkeys(switches)),
        "history_limit": int(
            _number(value.get("history_limit", HISTORY_LIMIT_DEFAULT), "history_limit", 25, 2000)
        ),
        "recovery_window_minutes": int(
            _number(
                value.get("recovery_window_minutes", RECOVERY_WINDOW_MINUTES_DEFAULT),
                "recovery_window_minutes",
                0,
                10080,
            )
        ),
    }


def copy_for_duplicate(value: dict[str, Any]) -> dict[str, Any]:
    result = deepcopy(value)
    result["id"] = uuid4().hex
    result["name"] = f"{result['name']} (copia)"[:100]
    result["enabled"] = False
    result["expose_button"] = False
    result.pop("next_run", None)
    result.pop("last_run", None)
    for action in result["actions"]:
        action["id"] = uuid4().hex
    return result
