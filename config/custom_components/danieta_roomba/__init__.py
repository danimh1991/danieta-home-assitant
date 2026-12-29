"""Control local común de la Roomba Matter."""
import asyncio
import logging
from time import monotonic
from homeassistant.core import callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import area_registry as ar, entity_registry as er
from homeassistant.helpers.event import async_track_state_change_event

DOMAIN = "danieta_roomba"
BASE = "roomba_plus_505_combo"
ROBOT = f"vacuum.{BASE}"
MODE = f"select.{BASE}_modo_limpio"
SENSORS = {key: f"sensor.{BASE}_{key}" for key in
           ("bateria", "estado_de_carga_de_la_bateria", "estado_operativo", "error_operativo")}
DEFAULTS = ["input_select.danieta_roomba_intensidad", "input_select.danieta_roomba_tipo"]
MODES = ["Auto", "Quick", "Deep Clean"]
TYPES = ["", ", Vacuum Only", ", Mop Only"]
LOG = logging.getLogger(__name__)


def mapped(hass):
    entry = er.async_get(hass).async_get(ROBOT)
    if not entry or entry.platform != "matter":
        return {}
    options = entry.options.get("vacuum", {})
    known = {s["id"] for s in options.get("last_seen_segments", [])}
    registry = ar.async_get(hass)
    return {key: area.name for key, ids in options.get("area_mapping", {}).items()
            if ids and set(ids) <= known and (area := registry.async_get_area(key))}


async def async_setup(hass, config):
    from .plus import PLUS, catalog, setup_plus
    lock = asyncio.Lock()
    transport = asyncio.Lock()
    next_start = 0

    def state(key):
        item = hass.states.get(key)
        return item.state if item else "unavailable"

    @callback
    def publish(event=None):
        if event and event.event_type == "entity_registry_updated":
            if ROBOT not in (event.data.get("entity_id"), event.data.get("old_entity_id")):
                return
        attrs = {key: state(entity) for key, entity in SENSORS.items()}
        attrs.update(areas=mapped(hass), defaults=DEFAULTS, icon="mdi:robot-vacuum",
                     friendly_name="Roomba", modo=state(MODE), robot=ROBOT, battery_id=SENSORS["bateria"])
        previous = hass.states.get("sensor.danieta_roomba")
        if previous is None or previous.state != state(ROBOT) or previous.attributes != attrs:
            hass.states.async_set("sensor.danieta_roomba", state(ROBOT), attrs)

    async_track_state_change_event(hass, [ROBOT, MODE, *SENSORS.values()], publish)
    hass.bus.async_listen("entity_registry_updated", publish)
    hass.bus.async_listen("area_registry_updated", publish)
    hass.bus.async_listen_once("homeassistant_started", publish)
    publish()

    def skip(reason):
        LOG.warning("Roomba · orden omitida · %s", reason)
        raise HomeAssistantError(f"Roomba · {reason}")

    def ready():
        if state(ROBOT) not in ("idle", "docked") or state(SENSORS["estado_operativo"]) not in (
                "stopped", "charging", "docked") or state(SENSORS["error_operativo"]) != "no_error":
            skip(f"Robot ocupado o no disponible ({state(ROBOT)}, {state(SENSORS['estado_operativo'])})")

    async def control(call):
        nonlocal next_start
        gate = lock if call.data.get("orden") in ("iniciar", "favorito") else transport
        if gate.locked():
            skip("Orden en curso")
        async with gate:
            data = call.data
            op = data.get("orden")
            async def send(service, **params):
                if not hass.services.has_service("vacuum", service):
                    skip("Acción no disponible")
                await hass.services.async_call("vacuum", service, {"entity_id": ROBOT, **params},
                                               blocking=True, context=call.context)

            if op == "favorito":
                ready()
                if monotonic() < next_start:
                    skip("Ya se solicitó una limpieza hace menos de un minuto")
                key = data.get("favorite_id")
                if not isinstance(key, str) or not catalog(hass).get(key, {}).get("available"):
                    skip("Favorito eliminado o Roomba+ no disponible. Revisa la selección")
                next_start = monotonic() + 60
                try:
                    async with asyncio.timeout(35):
                        await hass.services.async_call("roomba_plus", "run_favorite",
                            {"entity_id": PLUS, "favorite_id": key}, blocking=True, context=call.context)
                except Exception as err:
                    LOG.warning("Roomba+ no confirmó el favorito (%s). No se reintenta", type(err).__name__)
                    raise HomeAssistantError("Favorito sin confirmar. Comprueba Roomba+ antes de repetir") from err
                return
            if op != "iniciar":
                allowed = {"pausar": ("pause", ("cleaning",)), "reanudar": ("start", ("paused",)),
                           "detener": ("stop", ("cleaning", "paused", "returning")),
                           "base": ("return_to_base", ("cleaning", "paused", "idle"))}
                if op not in allowed or state(ROBOT) not in allowed[op][1]:
                    skip("Orden incompatible con el estado actual")
                await send(allowed[op][0])
                return
            ready()
            if monotonic() < next_start:
                skip("Ya se solicitó una limpieza hace menos de un minuto")
            rooms = data.get("areas", [])
            whole = data.get("vivienda", False)
            def check_rooms():
                linked = mapped(hass) if rooms else {}
                if (type(whole) is not bool or not isinstance(rooms, list) or whole == bool(rooms)
                        or not all(isinstance(r, str) and r in linked for r in rooms)):
                    skip("Selecciona la vivienda o áreas vinculadas")
            check_rooms()
            parts = []
            for key, entity, values in zip(("intensidad", "tipo"), DEFAULTS, (MODES, TYPES)):
                helper = hass.states.get(entity)
                options = helper.attributes.get("options", []) if helper else []
                choice = data.get(key) or state(entity)
                if choice not in options or len(options) != 3:
                    skip("Preferencia no disponible")
                parts.append(values[options.index(choice)])
            option = "".join(parts)
            mode = hass.states.get(MODE)
            if not mode or option not in mode.attributes.get("options", []) or mode.state in ("unknown","unavailable"):
                skip("Modo Matter no disponible")
            if mode.state != option:
                await hass.services.async_call("select", "select_option", {"entity_id": MODE, "option": option},
                                               blocking=True, context=call.context)
                for _ in range(40):
                    if state(MODE) == option:
                        break
                    await asyncio.sleep(.2)
                if state(MODE) != option:
                    skip("Matter no confirmó el modo")
            ready()
            check_rooms()
            next_start = monotonic() + 60
            if whole:
                await send("start")
            else:
                await send("clean_area", cleaning_area_id=list(dict.fromkeys(rooms)))

    hass.services.async_register(DOMAIN, "control", control)
    try:
        await setup_plus(hass)
    except Exception:
        LOG.exception("No se pudieron cargar las escenas. Matter continúa activo")
    return True
