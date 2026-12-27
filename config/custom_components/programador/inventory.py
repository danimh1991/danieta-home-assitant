"""Home Assistant inventory, target resolution and capability intersection."""

from __future__ import annotations

from typing import Any

from homeassistant.const import STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import HomeAssistant, State
from homeassistant.helpers import area_registry as ar, entity_registry as er

from .const import FUNCTIONAL_TYPES
from .validation import ValidationError
from .parameters import resolve_action


CAPABILITY_OPERATION: dict[str, str] = {
    "brightness": "brightness",
    "rgb_color": "color",
    "color_temp": "color_temp",
    "set_temperature": "temperature",
    "set_hvac_mode": "hvac_mode",
    "set_percentage": "percentage",
    "set_position": "position",
}


def functional_type_for(entity_id: str, light_switches: set[str]) -> str | None:
    domain = entity_id.split(".", 1)[0]
    if domain == "switch" and entity_id in light_switches:
        return "light"
    if domain == "switch" and entity_id not in light_switches:
        return "switch"
    return domain if domain in FUNCTIONAL_TYPES else None


def _capabilities(state: State, functional_type: str) -> set[str]:
    attrs = state.attributes
    result: set[str] = {"turn_on", "turn_off", "toggle"}
    if functional_type == "light":
        if state.domain == "switch":
            return result
        color_modes = set(attrs.get("supported_color_modes") or [])
        if color_modes - {"onoff"}:
            result.add("brightness")
        if color_modes & {"hs", "xy", "rgb", "rgbw", "rgbww"}:
            result.add("color")
        if "color_temp" in color_modes:
            result.add("color_temp")
    elif functional_type == "climate":
        result = set()
        if int(attrs.get("supported_features", 0)) & 1:
            result.add("temperature")
        if attrs.get("hvac_modes"):
            result.add("hvac_mode")
    elif functional_type == "fan":
        if "percentage_step" in attrs or "percentage" in attrs:
            result.add("percentage")
    elif functional_type == "cover":
        features = int(attrs.get("supported_features", 0))
        result = set()
        if features & 1:
            result.add("open")
        if features & 2:
            result.add("close")
        if features & 8:
            result.add("stop")
        if features & 4:
            result.add("position")
    elif functional_type == "script":
        result = {"run"}
    elif functional_type == "scene":
        result = {"activate"}
    return result


class Inventory:
    """Build a safe, current view of controllable entities."""

    def __init__(self, hass: HomeAssistant, settings_provider: Any) -> None:
        self.hass = hass
        self._settings_provider = settings_provider

    @property
    def light_switches(self) -> set[str]:
        return set(self._settings_provider()["light_switches"])

    def _effective_area(self, entity_id: str) -> str | None:
        registry = er.async_get(self.hass)
        entry = registry.async_get(entity_id)
        return er.async_get_effective_area_id(self.hass, entry) if entry else None

    def entities(self) -> list[dict[str, Any]]:
        areas = ar.async_get(self.hass)
        result: list[dict[str, Any]] = []
        danieta = self.hass.data.get('danieta_config')
        raw = set(danieta.sources()) if danieta else set()
        for state in self.hass.states.async_all():
            if state.entity_id in raw:
                continue
            functional_type = functional_type_for(state.entity_id, self.light_switches)
            if functional_type is None:
                continue
            area_id = self._effective_area(state.entity_id)
            area = areas.async_get_area(area_id) if area_id else None
            result.append(
                {
                    "entity_id": state.entity_id,
                    "name": state.name,
                    "functional_type": functional_type,
                    "native_domain": state.domain,
                    "area_id": area_id,
                    "area_name": area.name if area else None,
                    "available": state.state not in {STATE_UNAVAILABLE, STATE_UNKNOWN},
                    "capabilities": sorted(_capabilities(state, functional_type)),
                    "hvac_modes": state.attributes.get("hvac_modes", [])
                    if functional_type == "climate"
                    else [],
                }
            )
        return sorted(result, key=lambda item: (item["functional_type"], item["name"].lower()))

    def areas(self) -> list[dict[str, str]]:
        registry = ar.async_get(self.hass)
        return sorted(
            ({"area_id": area.id, "name": area.name} for area in registry.async_list_areas()),
            key=lambda item: item["name"].lower(),
        )

    def groups(self):
        if not self.hass.data.get('danieta_config'): return []
        from custom_components.danieta_config import groups
        return groups(self.hass)

    def resolve(self, functional_type: str, target: dict[str, Any], *, runtime: bool = False) -> list[str]:
        if functional_type not in FUNCTIONAL_TYPES:
            raise ValidationError("Tipo funcional desconocido")
        current = {
            item["entity_id"]: item
            for item in self.entities()
            if item["functional_type"] == functional_type
        }
        mode = target["mode"]
        if mode == "entities":
            requested = target["entity_ids"]
            invalid = [item for item in requested if item not in current]
            if invalid and not runtime:
                raise ValidationError(
                    "Entidades inexistentes o de otro tipo funcional: " + ", ".join(invalid)
                )
            return list(dict.fromkeys(requested))
        if mode == "group":
            group = next((g for g in self.groups() if g['id']==target.get('group_id')), None)
            if not group:
                if runtime: return []
                raise ValidationError('Grupo inexistente')
            return [eid for eid in group['members'] if eid in current]
        if mode == "area":
            area_ids = set(target["area_ids"])
            return [
                entity_id
                for entity_id, item in current.items()
                if item["area_id"] in area_ids
            ]
        if functional_type == 'light' and mode == 'all':
            sensor = self.hass.states.get('sensor.casa_luces_encendidas')
            rows = sensor.attributes.get('luces') if sensor else None
            if not isinstance(rows, list) or not rows:
                raise ValidationError('Sin inventario de Iluminación. Revisa la etiqueta.')
            return list(dict.fromkeys(row['entity_id'] for row in rows
                        if row.get('entity_id') in current))
        return list(current)

    def validate_action(
        self, action: dict[str, Any], *, require_available: bool = False
    ) -> list[str]:
        if action.get("target", {}).get("entity_ids") == ["script.danieta_roomba"] and "favorite_id" in action.get("params", {}):
            sensor = self.hass.states.get("sensor.danieta_escenas_roomba")
            key = action["params"]["favorite_id"]
            if require_available and (not sensor or not sensor.attributes["items"].get(key, {}).get("available")):
                raise ValidationError("Roomba · favorito no disponible. Revisa la programación")
        elif action.get("target", {}).get("entity_ids") == ["script.danieta_roomba"]:
            robot = self.hass.states.get("sensor.danieta_roomba")
            params = action.get("params", {})
            if not robot or not set(params.get("areas", [])) <= set(robot.attributes.get("areas", {})):
                raise ValidationError("Roomba · área no disponible")
            for key, eid in zip(("intensidad", "tipo"), robot.attributes["defaults"]):
                helper = self.hass.states.get(eid)
                if not helper or params.get(key) not in helper.attributes.get("options", []):
                    raise ValidationError("Roomba · modo no disponible")
        try: resolve_action(self.hass,action)
        except ValueError as err: raise ValidationError(str(err)) from err
        if action["type"] in {"wait", "restore"}:
            return []
        entity_ids = self.resolve(action["type"], action["target"])
        if not entity_ids:
            raise ValidationError("La selección dinámica no contiene entidades actualmente")
        by_id = {item["entity_id"]: item for item in self.entities()}
        if require_available:
            unavailable = [
                entity_id for entity_id in entity_ids if not by_id[entity_id]["available"]
            ]
            if unavailable:
                raise ValidationError(
                    "Entidades no disponibles: " + ", ".join(unavailable)
                )
        if not require_available:
            entity_ids_to_check = [eid for eid in entity_ids if by_id[eid]["available"]]
        else:
            entity_ids_to_check = entity_ids
        required = CAPABILITY_OPERATION.get(action["operation"])
        if required:
            unsupported = [
                entity_id
                for entity_id in entity_ids_to_check
                if required not in by_id[entity_id]["capabilities"]
            ]
            if unsupported:
                raise ValidationError(
                    f"La acción {action['operation']} no es compatible con: "
                    + ", ".join(unsupported)
                )
        if action["operation"] == "set_hvac_mode":
            mode = action["params"]["value"]
            unsupported = [
                entity_id
                for entity_id in entity_ids_to_check
                if mode not in by_id[entity_id]["hvac_modes"]
            ]
            if unsupported:
                raise ValidationError(
                    f"El modo HVAC {mode} no está disponible en: " + ", ".join(unsupported)
                )
        return entity_ids

