"""Calibrated cover entities, with authoritative device feedback."""
from homeassistant.components.cover import CoverEntity, CoverEntityFeature
from homeassistant.core import callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_track_state_change_event
from .model import raw_position, read_position

DOMAIN = 'danieta_config'

async def async_setup_platform(hass, config, async_add_entities, discovery_info=None):
    runtime = hass.data[DOMAIN]
    runtime.add_entities = async_add_entities
    runtime.sync_entities()


class CalibratedCover(CoverEntity):
    _attr_should_poll = False
    _attr_has_entity_name = False

    def __init__(self, runtime, config):
        self.runtime = runtime
        self.cfg = config
        self._attr_unique_id = 'danieta_cover_' + config['id']
        self._attr_name = config['name']
        self.entity_id = 'cover.' + config['id']
        self._unsubscribe = None

    @property
    def source_state(self):
        return self.hass.states.get(self.cfg['source'])

    @property
    def reading(self):
        s = self.source_state
        if not s or s.state in ('unknown','unavailable') or not (int(s.attributes.get('supported_features') or 0) & 4):
            return None
        try:
            return read_position(self.cfg, s.attributes.get('current_position'))
        except (ValueError, TypeError):
            return None

    @property
    def available(self):
        return self.reading is not None

    @property
    def icon(self):
        return 'mdi:fan' if self.cfg['id'] == 'extractor_bano' else 'mdi:blinds'

    @property
    def supported_features(self):
        features = CoverEntityFeature.OPEN | CoverEntityFeature.CLOSE | CoverEntityFeature.SET_POSITION
        s = self.source_state
        if s and int(s.attributes.get('supported_features') or 0) & 8:
            features |= CoverEntityFeature.STOP
        return features

    @property
    def current_cover_position(self):
        reading = self.reading
        return reading['position'] if reading else None

    @property
    def is_closed(self):
        p = self.current_cover_position
        return None if p is None else p == 0

    @property
    def extra_state_attributes(self):
        r = self.reading or {}
        return {'source_entity_id': self.cfg['source'], 'closed_position': self.cfg['closed'],
                'opened_position': self.cfg['opened'], 'inverted': self.cfg['invert'],
                **{k:v for k,v in r.items() if k != 'position'}}

    @callback
    def _changed(self, event):
        self.async_write_ha_state()

    def _subscribe(self):
        if self._unsubscribe: self._unsubscribe()
        self._unsubscribe = async_track_state_change_event(self.hass, [self.cfg['source']], self._changed)

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        self._subscribe()
        self.runtime.copy_area(self)

    async def async_will_remove_from_hass(self):
        if self._unsubscribe: self._unsubscribe(); self._unsubscribe = None
        await super().async_will_remove_from_hass()

    @callback
    def update_config(self, config):
        previous = self.cfg
        self.cfg = config
        self._attr_name = config['name']
        if getattr(self,"hass",None) and self._unsubscribe:
            if previous['source'] != config['source']:
                self._subscribe()
                self.runtime.copy_area(self)
            self.async_write_ha_state()

    async def _send(self, percent):
        if not self.available:
            raise HomeAssistantError('Extractor/dispositivo físico no disponible o sin posición válida')
        try: target = raw_position(self.cfg, percent)
        except ValueError as err: raise HomeAssistantError(str(err)) from err
        # Never skip a command based on the clipped virtual position. Never call open/close on physical device.
        await self.hass.services.async_call('cover','set_cover_position',
            {'entity_id': self.cfg['source'], 'position': target}, blocking=True, context=self._context)

    async def async_set_cover_position(self, **kwargs):
        await self._send(kwargs['position'])

    async def async_open_cover(self, **kwargs):
        await self._send(100)

    async def async_close_cover(self, **kwargs):
        await self._send(0)

    async def async_stop_cover(self, **kwargs):
        if not self.available or not self.supported_features & CoverEntityFeature.STOP:
            raise HomeAssistantError('Detención no disponible')
        await self.hass.services.async_call('cover','stop_cover',{'entity_id':self.cfg['source']},blocking=True,context=self._context)
