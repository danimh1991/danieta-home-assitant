"""Botones dinámicos del gestor de widgets. No guardan comandos iRobot."""
from hashlib import sha256
from homeassistant.components.button import ButtonEntity
from homeassistant.core import callback
from homeassistant.helpers.event import async_track_state_change_event
from .plus import CATALOG


async def async_setup_platform(hass, config, async_add_entities, discovery_info=None):
    known = {}

    @callback
    def sync(event=None):
        sensor = hass.states.get(CATALOG)
        items = sensor.attributes["items"] if sensor else {}
        new = []
        for key in items:
            if key not in known:
                known[key] = Favorite(key)
                new.append(known[key])
        for entity in known.values():
            if entity.hass and entity.entity_id:
                entity.async_write_ha_state()
        if new:
            async_add_entities(new)
    async_track_state_change_event(hass, [CATALOG], sync)
    sync()


class Favorite(ButtonEntity):
    _attr_should_poll = False
    _attr_icon = "mdi:robot-vacuum"

    def __init__(self, key):
        self.key = key
        self._attr_unique_id = "danieta_fav_" + sha256(key.encode()).hexdigest()[:24]
        self.entity_id = "button." + self._attr_unique_id

    @property
    def item(self):
        sensor = self.hass.states.get(CATALOG)
        return sensor.attributes["items"].get(self.key, {}) if sensor else {}

    @property
    def name(self):
        return "Roomba · " + self.item.get("name", "Revisar favorito")

    @property
    def available(self):
        return self.item.get("available", False)

    async def async_press(self):
        await self.hass.services.async_call("danieta_roomba", "control",
            {"orden":"favorito", "favorite_id":self.key}, blocking=True, context=self._context)
