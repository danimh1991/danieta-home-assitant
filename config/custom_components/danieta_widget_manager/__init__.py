from __future__ import annotations

import logging
from uuid import uuid4

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_HOMEASSISTANT_STOP
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.storage import Store
from homeassistant.helpers.debounce import Debouncer

try:
    from .shutdown_probe import install_probe
except ImportError:
    install_probe = None

from .api import WorkerClient
from .api import WorkerError
from .const import (
    CONF_CONNECTOR_TOKEN, CONF_HOME_ID, CONF_WORKER_URL, DOMAIN, STORAGE_KEY, STORAGE_VERSION, EVENT_COLLECTIONS_CHANGED,
)
from .runtime import RuntimeData
from .materializer import materialize_collection
from .websocket import async_register_websocket_commands

_LOGGER = logging.getLogger(__name__)


async def async_setup(hass: HomeAssistant, config: dict) -> bool:
    hass.data.setdefault(DOMAIN, {})
    async_register_websocket_commands(hass)
    if install_probe is not None:
        try:
            install_probe(hass)
        except Exception:
            _LOGGER.warning("Diagnóstico de parada inactivo")
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    client = WorkerClient(
        async_get_clientsession(hass),
        entry.data[CONF_WORKER_URL],
        entry.data[CONF_CONNECTOR_TOKEN],
    )
    store = Store(hass, STORAGE_VERSION, f"{STORAGE_KEY}.{entry.entry_id}")
    cached = await store.async_load() or {}
    runtime = RuntimeData(
        hass=hass,
        client=client,
        home_id=entry.data[CONF_HOME_ID],
        store=store,
        cached_collections=cached.get("collections", []),
        revision=cached.get("revision", 0),
    )
    hass.data[DOMAIN][entry.entry_id] = runtime
    entry.runtime_data = runtime
    await runtime.async_refresh()

    closed = False

    def _closing() -> bool:
        return closed or hass.is_stopping

    async def _rematerialize() -> None:
        if _closing():
            return
        changed = False
        await runtime.async_refresh()
        if _closing() or runtime.last_error: return
        def signature(collection):
            return ([(item['entityId'],item.get('source','explicit')) for item in collection.get('items',[])],
                    [(section.get('id'),signature(section)) for section in collection.get('sections',[])])
        for source in list(runtime.cached_collections):
            if _closing():
                return
            if not source.get("rules") and not any(s.get("rules") for s in source.get("sections",[])):
                continue
            materialized = materialize_collection(hass, source)
            if signature(source) == signature(materialized):
                continue
            try:
                await runtime.client.save_collection(runtime.home_id, materialized)
                changed = True
            except WorkerError as err:
                runtime.last_error = str(err)
                _LOGGER.warning("No se pudo rematerializar la colecciÃƒÂ³n %s: %s", source.get("id"), err)
        if changed and not _closing():
            await runtime.async_refresh()
            if _closing():
                return
            await runtime.client.event(
                runtime.home_id, str(uuid4()), runtime.revision, "collections_changed"
            )
            if _closing():
                return
            hass.bus.async_fire(EVENT_COLLECTIONS_CHANGED,{"home_id":runtime.home_id,"revision":runtime.revision})

    debouncer = Debouncer(
        hass, _LOGGER, cooldown=5.0, immediate=False, function=_rematerialize
    )
    @callback
    def _schedule_rematerialization(_event) -> None:
        if not _closing():
            hass.async_create_task(debouncer.async_call())

    @callback
    def _close(_event=None) -> None:
        nonlocal closed
        if not closed:
            closed = True
            debouncer.async_shutdown()

    entry.async_on_unload(_close)
    entry.async_on_unload(hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STOP, _close))

    for event_type in (
        "entity_registry_updated",
        "device_registry_updated",
        "area_registry_updated",
        "label_registry_updated",
        "danieta_config_changed",
    ):
        entry.async_on_unload(hass.bus.async_listen(event_type, _schedule_rematerialization))

    # RuntimeData.async_refresh already persists each successful fetch.
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    hass.data[DOMAIN].pop(entry.entry_id, None)
    return True

