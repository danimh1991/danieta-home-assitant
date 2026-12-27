from homeassistant.components.button import ButtonEntity
from .voice import DOMAIN, Command

class VoiceButton(Command,ButtonEntity):
    async def async_press(self):
        await self.perform()

async def async_setup_platform(hass,config,async_add_entities,discovery_info=None):
    m=hass.data[DOMAIN].voice
    m.platforms["button"]=(VoiceButton,async_add_entities)
    m.add()
