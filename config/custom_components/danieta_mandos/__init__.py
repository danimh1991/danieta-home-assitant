"""Read-only inventory of learned Broadlink commands; actual control stays native."""
from __future__ import annotations

import hashlib
import re
import logging
import unicodedata
try:
    import probatio as vol
except ImportError:
    import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.auth.permissions.const import POLICY_READ
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.storage import Store

DOMAIN = "danieta_mandos"
_LOGGER = logging.getLogger(__name__)
CONFIG_SCHEMA = vol.Schema({vol.Optional(DOMAIN): dict}, extra=vol.ALLOW_EXTRA)
SAFE_UID = re.compile(r"[a-zA-Z0-9:_-]{1,100}\Z")

def slug(value):
    value = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "_", value.lower()).strip("_")[:35] or "mando"

def script_key(uid, device, command):
    suffix = hashlib.sha256("\0".join((uid, device, command)).encode()).hexdigest()[:12]
    return f"danieta_mando_{slug(device)}_{slug(command)}_{suffix}"

def public_devices(uid, data):
    if data is None:
        return []
    if not isinstance(data, dict):
        raise ValueError("Formato de códigos Broadlink no reconocido.")
    result = []
    for device, commands in data.items():
        if not isinstance(device, str) or not isinstance(commands, dict):
            continue
        rows = []
        for command, code in commands.items():
            if isinstance(command, str) and code:
                rows.append({"id": command, "script": script_key(uid, device, command)})
        if rows:
            result.append({"id": device, "commands": rows})
    return result

async def async_setup(hass, config):
    websocket_api.async_register_command(hass, ws_catalog)
    return True

@websocket_api.websocket_command({vol.Required("type"): DOMAIN + "/catalog"})
@websocket_api.async_response
async def ws_catalog(hass, connection, msg):
    """Expose names only, never raw IR/RF codes, to users who may read the entity."""
    registry = er.async_get(hass)
    result = []
    for entry in registry.entities.values():
        if entry.domain != "remote" or entry.platform != "broadlink" or entry.disabled_by:
            continue
        eid = entry.entity_id
        if not connection.user.permissions.check_entity(eid, POLICY_READ):
            continue
        state = hass.states.get(eid)
        row = {
            "entity_id": eid,
            "name": (state.name if state else entry.name or entry.original_name or eid),
            "state": state.state if state else "unavailable",
            "devices": [],
        }
        try:
            if not SAFE_UID.fullmatch(entry.unique_id):
                raise ValueError("Identificador de almacenamiento no compatible.")
            # Own Store instance is only used for reading native Broadlink storage.
            # All modifications use Home Assistant's remote services.
            data = await Store(hass, 1, f"broadlink_remote_{entry.unique_id}_codes").async_load()
            row["devices"] = public_devices(entry.unique_id, data)
        except Exception as err:
            _LOGGER.warning("No se pudo leer el catálogo de %s: %s", eid, err)
            row["error"] = "No se pudo leer el catálogo de este Broadlink. Consulta los registros."
        result.append(row)
    connection.send_result(msg["id"], {"remotes": result})
