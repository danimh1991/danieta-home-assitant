from homeassistant.components.switch import SwitchEntity
from homeassistant.helpers.event import async_track_state_change_event
from .voice import DOMAIN, Command

class VoiceSwitch(Command,SwitchEntity):
    @property
    def is_on(self):
        return any(self.hass.states.get(x["id"]) and self.hass.states.get(x["id"]).state not in ("unknown","unavailable","off","standby")
                   for x in self.manager.commands.get(self.entity_id,[]))

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        self.watch()

    def watch(self):
        if getattr(self,"stop_watch",None):
            self.stop_watch()
        async def changed(event):
            self.async_write_ha_state()
        ids=[x["id"] for x in self.manager.commands[self.entity_id]]
        self.stop_watch=async_track_state_change_event(self.hass,ids,changed)

    async def async_will_remove_from_hass(self):
        self.stop_watch()
        await super().async_will_remove_from_hass()

    async def async_turn_on(self,**kwargs):
        await self.perform()

    async def async_turn_off(self,**kwargs):
        await self.perform(True)

async def async_setup_platform(hass,config,async_add_entities,discovery_info=None):
    m=hass.data[DOMAIN].voice
    m.platforms["switch"]=(VoiceSwitch,async_add_entities)
    m.add()
