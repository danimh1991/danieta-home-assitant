"""Adaptador opcional para la API pública de Roomba+ Prime."""
import probatio as vol
from homeassistant.core import callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.event import async_track_state_change_event
from homeassistant.helpers.storage import Store
from homeassistant.helpers.service import async_register_admin_service

PLUS = "vacuum.bicho"
CATALOG = "sensor.danieta_escenas_roomba"
DUE = ("binary_sensor.bicho_maintenance_due", "binary_sensor.bicho_prime_dock_error")
INFO = {
    "maps": ["image.bicho_" + x for x in ("rooms_map", "map", "prime_cleaning_map")],
    "stats": ["sensor.bicho_" + x for x in (
        "last_mission", "last_mission_result", "last_mission_area", "last_mission_duration",
        "current_room", "mission_elapsed_time", "mission_progress", "total_missions",
        "successful_missions", "failed_missions", "canceled_missions", "missions_last_30d",
        "completion_rate_30d", "room_cleaning_history")],
    "care": [*DUE, "binary_sensor.bicho_bin_present", "binary_sensor.bicho_mop_tank_present"] +
            ["sensor.bicho_" + x for x in ("maintenance", "prime_runtime_hours",
             "prime_dock_status", "prime_detected_pad", "prime_pad_wash_status", "prime_pad_dry_status")],
}


def catalog(hass):
    robot = hass.states.get(PLUS)
    buttons = {str(b.attributes["favorite_id"]): b for b in hass.states.async_all("button")
               if b.attributes.get("favorite_id")}
    if not robot or robot.state in ("unavailable", "unknown"):
        return {key: {"name": b.attributes.get("friendly_name") or key,
                      "button": b.entity_id, "icon": "mdi:star-outline", "available": False}
                for key, b in buttons.items() if b.entity_id.startswith("button.bicho_")}
    ok = hass.services.has_service("roomba_plus", "run_favorite")
    result = {}
    for item in robot.attributes.get("favorites") or []:
        if not isinstance(item, dict) or not item.get("id"):
            continue
        key = str(item["id"])
        b = buttons.get(key)
        result[key] = {"name": item.get("name") or key,
                       "button": b.entity_id if b else None,
                       "icon": (b.attributes.get("icon") if b else None) or "mdi:star-outline",
                       "available": ok and (b is None or b.state != "unavailable")}
    return result


async def setup_plus(hass):
    store = Store(hass, 1, "danieta_roomba.preferencias")
    prefs = {"order": [], "stars": [], "confirm": True, "alerts": False, "notified": []}
    prefs.update(await store.async_load() or {})

    @callback
    def publish(event=None):
        rows = catalog(hass)
        care = sorted(s.entity_id for s in hass.states.async_all("sensor")
                      if s.entity_id.startswith("sensor.bicho_prime_part_"))
        hass.states.async_set(CATALOG, str(len(rows)), {
            "friendly_name": "Escenas de limpieza", "icon": "mdi:star-circle-outline",
            "items": rows, "plus": PLUS, **INFO, "care": INFO["care"] + care,
            **{k: prefs[k] for k in ("order", "stars", "confirm", "alerts")},
        })

    @callback
    def changed(event):
        eid = event.data.get("entity_id","")
        if eid.startswith(("button.bicho_favorite_", "sensor.bicho_prime_part_")):
            publish()

    async def notify(event=None):
        if not prefs["alerts"]:
            return
        engine = getattr(hass.data.get("danieta_config"), "engine", None)
        if not engine:
            return
        for eid, message in zip(DUE, ("Mantenimiento pendiente", "Error de la estación")):
            s = hass.states.get(eid)
            if not s:
                continue
            if s.state == "on" and eid not in prefs["notified"]:
                prefs["notified"].append(eid)
                try:
                    await engine.notify("persistent", "Roomba · " + message)
                except Exception:
                    prefs["notified"].remove(eid)
                    raise
                await store.async_save(prefs)
            elif s.state == "off" and eid in prefs["notified"]:
                prefs["notified"].remove(eid)
                await store.async_save(prefs)

    async def configure(call):
        rows = catalog(hass)
        key = call.data.get("id")
        op = call.data.get("op")
        if op in ("alerts", "confirm") and type(call.data.get("value")) is bool:
            prefs[op] = call.data["value"]
        elif key in rows and op == "star":
            if key in prefs["stars"]:
                prefs["stars"].remove(key)
            else:
                prefs["stars"].append(key)
        elif key in rows and op in ("up", "down"):
            ids = [k for k in prefs["order"] if k in rows]
            ids += [k for k in rows if k not in ids]
            i = ids.index(key)
            j = max(0, min(len(ids)-1, i + (-1 if op == "up" else 1)))
            ids[i], ids[j] = ids[j], ids[i]
            prefs["order"] = ids
        else:
            raise HomeAssistantError("Preferencia o favorito no válido")
        await store.async_save(prefs)
        publish()
        if op == "alerts":
            await notify()

    async_register_admin_service(hass, "danieta_roomba", "preferencias", configure,
        schema=vol.Schema({vol.Required("op"): str, vol.Optional("id"): str, vol.Optional("value"): bool}))
    async_track_state_change_event(hass, [PLUS], publish)
    async_track_state_change_event(hass, DUE, notify)
    hass.bus.async_listen("state_changed", changed)
    hass.bus.async_listen_once("homeassistant_started", publish)
    hass.bus.async_listen_once("homeassistant_started", notify)
    publish()

