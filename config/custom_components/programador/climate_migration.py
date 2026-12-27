"""One-time, conservative migration to the native seasonal floor scripts."""

from __future__ import annotations

from datetime import datetime, timezone
import logging
import unicodedata
from typing import Any
from uuid import uuid4

from .executor import CLIMATE_LEGACY_SCENES, FLOOR_THERMOSTATS
from .validation import validate_automation

_LOGGER = logging.getLogger(__name__)
MIGRATION_KEY = "suelo_climatizacion_v1"

# Preserve the old working values only for identifying exact legacy commands.
# Runtime temperatures are always read from native input_number helpers.
CONTROLS = {
    "script.encender_calefaccion": ("Encender calefacción", "mdi:fire", "Invierno", 22),
    "script.apagar_calefaccion": ("Apagar calefacción", "mdi:fire-off", "Invierno", 8),
    "script.encender_refrigeracion": ("Encender refrigeración", "mdi:snowflake", "Verano", 25),
    "script.apagar_refrigeracion": ("Apagar refrigeración", "mdi:snowflake-off", "Verano", 45),
}


def _normalize(value: str) -> str:
    return " ".join("".join(c for c in unicodedata.normalize("NFKD", value.casefold()) if not unicodedata.combining(c)).split())


def _target_ids(action: dict[str, Any]) -> set[str] | None:
    target = action.get("target", {})
    if target.get("mode") != "entities":
        return None
    ids = target.get("entity_ids")
    return set(ids) if isinstance(ids, list) and all(isinstance(e, str) for e in ids) else None


def _is_direct(action: dict[str, Any], op: str, value: str | int) -> bool:
    return (
        action.get("type") == "climate"
        and action.get("operation") == op
        and not action.get("save_before")
        and _target_ids(action) == FLOOR_THERMOSTATS
        and action.get("params", {}).get("value") == value
    )


def _legacy_control(automation: dict[str, Any]) -> str | None:
    """Only migrate the named general controls with their exact old sequence.

    Never reinterpret a per-room, customized, all-domain, or restore sequence.
    """
    name = _normalize(str(automation.get("name", "")))
    actions = automation.get("actions", [])
    for script_id, (title, _icon, _season, temp) in CONTROLS.items():
        names = {_normalize(title)}
        if title.startswith("Encender "):
            names.add(_normalize(title.replace("Encender ", "Activar ", 1)))
        if name not in names:
            continue
        if len(actions) == 1 and _is_direct(actions[0], "set_temperature", temp):
            return script_id
        if title.startswith("Encender ") and len(actions) == 3:
            if (
                _is_direct(actions[0], "set_hvac_mode", "heat_cool")
                and actions[1].get("type") == "wait"
                and actions[1].get("seconds") == 2
                and _is_direct(actions[2], "set_temperature", temp)
            ):
                return script_id
    return None


def _script_action(script_id: str, action_id: str | None = None) -> dict[str, Any]:
    return {
        "id": action_id or uuid4().hex,
        "type": "script",
        "operation": "run",
        "target": {"mode": "entities", "entity_ids": [script_id]},
        "params": {},
    }


def _standalone_script(automation: dict[str, Any], script_id: str) -> bool:
    actions = automation.get("actions", [])
    return len(actions) == 1 and actions[0].get("type") == "script" and actions[0].get("operation") == "run" and _target_ids(actions[0]) == {script_id}


def migrate_climate_controls(data: dict[str, Any]) -> dict[str, int] | None:
    """Upgrade existing general controls in place, create missing manual cards once.

    The stored automation IDs (including shortcuts/widgets referring to them),
    schedules, enable flags and unrelated actions are not replaced. Persisted
    execution snapshots are intentionally not rewritten.
    """
    if data.get(MIGRATION_KEY):
        return None
    automations = data["automations"]
    now = datetime.now(timezone.utc).isoformat()
    migrated = created = 0
    for automation in automations:
        actions = automation.get("actions", [])
        script_id = _legacy_control(automation)
        changed = False
        if script_id:
            automation["actions"] = [_script_action(script_id, actions[0].get("id"))]
            changed = True
        else:
            # Single explicitly targeted old scene actions are equivalent to the
            # new scripts. Do not touch mixed targets or snapshot actions.
            for i, action in enumerate(actions):
                ids = _target_ids(action)
                if action.get("type") == "scene" and action.get("operation") == "activate" and not action.get("save_before") and ids and len(ids) == 1:
                    old_scene = next(iter(ids))
                    if old_scene in CLIMATE_LEGACY_SCENES:
                        actions[i] = _script_action(CLIMATE_LEGACY_SCENES[old_scene], action.get("id"))
                        changed = True
        if changed:
            automation["updated_at"] = now
            migrated += 1
    categories = data["settings"]["categories"]
    category = "Climatización"
    if category not in categories:
        if len(categories) < 50:
            categories.append(category)
        else:
            category = ""
    names = {_normalize(str(a.get("name", ""))) for a in automations}
    for script_id, (title, icon, season, _temp) in CONTROLS.items():
        if any(_standalone_script(a, script_id) for a in automations):
            continue
        name = title
        if _normalize(name) in names:
            # A customized old definition is left intact. The new card is
            # explicitly distinguished and never auto-scheduled.
            name = title + " · control general"
            suffix = 2
            while _normalize(name) in names:
                name = title + f" · control general {suffix}"
                suffix += 1
            _LOGGER.warning("Programador: se conserva la automatización personalizada '%s'; se crea '%s' con el nuevo script.", title, name)
        automation = validate_automation({
            "name": name,
            "description": f"Control general del suelo · solo {season}. Configurable en Automatizaciones / Climatización.",
            "icon": icon,
            "category": category,
            "enabled": False,
            "schedule": {"type": "manual"},
            "actions": [_script_action(script_id)],
        })
        automation.update(created_at=now, updated_at=now, last_run=None, next_run=None)
        automations.append(automation)
        names.add(_normalize(name))
        created += 1
    data[MIGRATION_KEY] = True
    return {"migrated": migrated, "created": created}
