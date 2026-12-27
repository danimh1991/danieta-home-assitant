"""Casa 3D Workspace: local, persistent dashboard profiles. No cloud dependency."""
from __future__ import annotations

from copy import deepcopy
from typing import Any

try:
    import probatio as vol
except ImportError:
    import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

DOMAIN = "casa_3d_workspace"
VERSION = 1
STORAGE_KEY = "casa_3d_workspace.layout"
MAX_DOCUMENT_BYTES = 500_000


def _default_data() -> dict[str, Any]:
    return {
        "revision": 0,
        "active_profile": "casa",
        "floorplan": {"type": "custom:picture-studio", "image": "/local/plano_casa.png", "items": []},
        "profiles": [
            {"id": "casa", "name": "Casa", "icon": "mdi:home", "widgets": [
                {"id": "escenas", "type": "actions", "title": "Acciones rápidas", "entities": []},
                {"id": "clima", "type": "climate", "title": "Climatización", "entities": []},
                {"id": "favoritos", "type": "entities", "title": "Favoritos", "entities": ["switch.comedor_comedor", "switch.salon_lampara_enchufe", "cover.salon_awning_0001", "cover.dormitorio_awning_0002"]}
            ]},
            {"id": "agenda", "name": "Agenda", "icon": "mdi:calendar-month", "widgets": [
                {"id": "calendario", "type": "calendar", "title": "Calendario", "entities": []}
            ]},
            {"id": "tareas", "name": "Tareas", "icon": "mdi:check-circle-outline", "widgets": [
                {"id": "pendientes", "type": "todo", "title": "Lista de tareas", "entities": []}
            ]},
            {"id": "favoritos", "name": "Favoritos", "icon": "mdi:star", "widgets": []}
        ],
    }


def _validate(data: Any) -> dict[str, Any]:
    if not isinstance(data, dict):
        raise ValueError("La configuración debe ser un objeto JSON")
    if len(str(data).encode("utf-8")) > MAX_DOCUMENT_BYTES:
        raise ValueError("Configuración demasiado grande")
    floor = data.get("floorplan")
    if not isinstance(floor, dict) or floor.get("type") != "custom:picture-studio":
        raise ValueError("El plano debe utilizar custom:picture-studio")
    if not isinstance(floor.get("items", []), list):
        raise ValueError("Los elementos del plano deben ser una lista")
    profiles = data.get("profiles")
    if not isinstance(profiles, list) or not 1 <= len(profiles) <= 16:
        raise ValueError("Debe haber entre 1 y 16 perfiles")
    ids = set()
    for profile in profiles:
        if not isinstance(profile, dict) or not isinstance(profile.get("id"), str):
            raise ValueError("Perfil inválido")
        pid = profile["id"]
        if not 1 <= len(pid) <= 60 or pid in ids:
            raise ValueError("ID de perfil inválido o duplicado")
        ids.add(pid)
        widgets = profile.get("widgets", [])
        if not isinstance(widgets, list) or len(widgets) > 40:
            raise ValueError("Demasiados widgets")
        widget_ids = set()
        for widget in widgets:
            if not isinstance(widget, dict) or not isinstance(widget.get("id"), str):
                raise ValueError("Widget inválido")
            if widget["id"] in widget_ids or widget.get("type") not in {
                "entities", "actions", "climate", "sensors", "calendar", "todo", "android_collection", "danieta_group"
            }:
                raise ValueError("Widget duplicado o tipo no reconocido")
            widget_ids.add(widget["id"])
            if widget.get("type") == "danieta_group" and (not isinstance(widget.get("group_id"), str) or not widget["group_id"]):
                raise ValueError("Selecciona un grupo de Danieta")
            if not isinstance(widget.get("entities", []), list) or len(widget.get("entities", [])) > 60:
                raise ValueError("Lista de entidades inválida")
    if data.get("active_profile") not in ids:
        raise ValueError("Perfil activo inexistente")
    return {"revision": int(data.get("revision", 0)), "active_profile": data["active_profile"],
            "floorplan": floor, "profiles": profiles}


async def async_setup(hass: HomeAssistant, config: dict) -> bool:
    store = Store(hass, VERSION, STORAGE_KEY)
    loaded = await store.async_load()
    try:
        data = _validate(loaded) if loaded else _default_data()
    except (ValueError, TypeError):
        # Never destroy unexpected stored data; return defaults in-memory instead.
        data = _default_data()
    # Migrate only the known extractor in the existing layout, not the document itself.
    raw, calibrated = "cover.bano_pasillo_extractor_bano_cortina", "cover.extractor_bano"
    def replace(value):
        if isinstance(value, dict): return {calibrated if k == raw else k: replace(v) for k,v in value.items()}
        if isinstance(value, list): return [replace(v) for v in value]
        return calibrated if value == raw else value
    if isinstance(loaded,dict) and data.get("revision") == loaded.get("revision") and calibrated not in str(loaded):
        migrated = replace(data)
        if migrated != data:
            migrated["revision"] += 1
            await store.async_save(migrated)
            data = migrated
    hass.data[DOMAIN] = {"store": store, "data": data}

    @websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/get"})
    @websocket_api.async_response
    async def ws_get(hass, connection, msg):
        connection.send_result(msg["id"], deepcopy(hass.data[DOMAIN]["data"]))

    @websocket_api.websocket_command({
        vol.Required("type"): f"{DOMAIN}/save",
        vol.Required("data"): dict,
        vol.Required("expected_revision"): vol.All(int, vol.Range(min=0)),
    })
    @websocket_api.require_admin
    @websocket_api.async_response
    async def ws_save(hass, connection, msg):
        runtime = hass.data[DOMAIN]
        current = runtime["data"]
        if msg["expected_revision"] != current["revision"]:
            connection.send_error(msg["id"], "revision_conflict", "Otro dispositivo ha actualizado el panel. Recarga antes de guardar.")
            return
        try:
            data = _validate(msg["data"])
        except (ValueError, TypeError) as err:
            connection.send_error(msg["id"], "invalid_config", str(err))
            return
        data["revision"] = current["revision"] + 1
        await runtime["store"].async_save(data)
        runtime["data"] = data
        hass.bus.async_fire(f"{DOMAIN}_updated", {"revision": data["revision"]})
        connection.send_result(msg["id"], deepcopy(data))

    websocket_api.async_register_command(hass, ws_get)
    websocket_api.async_register_command(hass, ws_save)
    return True
