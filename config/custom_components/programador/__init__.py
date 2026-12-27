"""Programador de Automatizaciones integration."""
from __future__ import annotations

import probatio

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.service import async_register_admin_service

from .const import DATA_MANAGER, DATA_WS_REGISTERED, DOMAIN
from .manager import ProgramadorManager
from .validation import ValidationError
from . import websocket

PLATFORMS = [Platform.BUTTON]


async def async_setup(hass: HomeAssistant, config: dict) -> bool:
    hass.data.setdefault(DOMAIN, {})
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    manager = ProgramadorManager(hass)
    domain_data = hass.data.setdefault(DOMAIN, {})
    domain_data[DATA_MANAGER] = manager
    if not domain_data.get(DATA_WS_REGISTERED):
        websocket.async_setup(hass)
        domain_data[DATA_WS_REGISTERED] = True
    await manager.async_setup()
    try:
        await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    except Exception:
        await manager.async_shutdown()
        domain_data.pop(DATA_MANAGER, None)
        raise

    async def run(call: ServiceCall) -> None:
        automation_id = call.data.get('automation_id')
        if not isinstance(automation_id, str) or not automation_id:
            raise HomeAssistantError('automation_id obligatorio')
        try:
            result = await manager.async_run(automation_id, 'service', user_id=call.context.user_id)
        except ValidationError as err:
            raise HomeAssistantError(str(err)) from err
        if not result.get('started'):
            raise HomeAssistantError(f"No se inició la automatización: {result.get('reason', 'error')}")

    async_register_admin_service(hass, DOMAIN, 'run', run, schema=probatio.Schema({probatio.Required('automation_id'): str}))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    hass.services.async_remove(DOMAIN, 'run')
    manager: ProgramadorManager = hass.data[DOMAIN].pop(DATA_MANAGER)
    await manager.async_shutdown()
    return True
