"""Native buttons for explicitly exposed Programador automations."""
from __future__ import annotations

import asyncio
import logging

from homeassistant.components.button import ButtonEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DATA_MANAGER, DOMAIN, EVENT_CHANGED
from .validation import ValidationError

_LOGGER = logging.getLogger(__name__)


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    manager = hass.data[DOMAIN][DATA_MANAGER]
    buttons: dict[str, ProgramadorButton] = {}
    lock = asyncio.Lock()
    stopped = False

    async def reconcile(event=None):
        async with lock:
            if stopped:
                return
            desired = {
                a['id']: a for a in manager.store.data['automations']
                if a.get('expose_button') is True
            }
            for automation_id in list(buttons):
                if automation_id not in desired:
                    entity = buttons.pop(automation_id)
                    if entity.hass is not None:
                        # Keep the registry mapping so re-exposure keeps the entity ID.
                        await entity.async_remove()
            new = []
            for automation_id, automation in desired.items():
                if automation_id in buttons:
                    entity = buttons[automation_id]
                    if entity.hass is not None and entity.entity_id:
                        entity.async_write_ha_state()
                else:
                    entity = ProgramadorButton(manager, automation)
                    buttons[automation_id] = entity
                    new.append(entity)
            if new:
                async_add_entities(new)

    async def changed(event):
        if event.data.get('change') in {'created', 'updated', 'deleted', 'duplicated', 'imported'}:
            await reconcile()

    unsubscribe = hass.bus.async_listen(EVENT_CHANGED, changed)

    def cleanup():
        nonlocal stopped
        stopped = True
        unsubscribe()

    entry.async_on_unload(cleanup)
    await reconcile()


class ProgramadorButton(ButtonEntity):
    _attr_should_poll = False
    _attr_has_entity_name = False

    def __init__(self, manager, automation):
        self.manager = manager
        self.automation_id = automation['id']
        # Matches the existing registry unique IDs; never recreate by name.
        self._attr_unique_id = f'automation_{self.automation_id}'
        self._fallback_name = automation['name']

    @property
    def automation(self):
        return self.manager.store.automation(self.automation_id)

    @property
    def name(self):
        return (self.automation or {}).get('name', self._fallback_name)

    @property
    def icon(self):
        return (self.automation or {}).get('icon', 'mdi:play')

    @property
    def available(self):
        # The scheduled enabled flag is deliberately irrelevant to manual execution.
        return bool(self.automation and self.automation.get('expose_button') is True)

    async def async_press(self):
        if not self.available:
            raise HomeAssistantError('La automatización no está expuesta como botón')
        context = self._context
        user_id = context.user_id if context else None
        if user_id is not None:
            user = await self.hass.auth.async_get_user(user_id)
            if user is None or not user.is_admin:
                raise HomeAssistantError('Solo un administrador puede ejecutar el Programador')
        try:
            result = await self.manager.async_run(self.automation_id, 'button', user_id=user_id)
        except ValidationError as err:
            raise HomeAssistantError(str(err)) from err
        if not result.get('started'):
            raise HomeAssistantError(f"No se inició la automatización: {result.get('reason', 'error')}")
