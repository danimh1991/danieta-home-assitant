"""Sensores de medición derivados. No se escribe sobre el origen."""
from homeassistant.components.sensor import SensorEntity, SensorStateClass
from homeassistant.core import callback
from homeassistant.helpers.event import async_track_state_change_event
from .rules import calibrated,outside

async def async_setup_platform(hass, config, async_add_entities, discovery_info=None):
    engine=hass.data['danieta_config'].engine
    engine.add=async_add_entities
    engine.sync()
    async_add_entities([Cost(engine.home)])

class Measurement(SensorEntity):
    _attr_should_poll=False
    _attr_state_class=SensorStateClass.MEASUREMENT
    def __init__(self,engine,row):
        self.engine=engine
        self.row=row
        self._attr_unique_id='measure_'+row['id']
        self.entity_id='sensor.danieta_'+row['id']
        self._attr_name=row['name']
        self.cancel=None

    @callback
    def changed(self,event):
        self.async_write_ha_state()

    def update_row(self,r):
        self.row=r
        self._attr_name=r['name']
        if self.cancel:
            self.cancel()
            self.subscribe()
            self.changed(None)

    def subscribe(self):
        self.cancel=async_track_state_change_event(self.hass,[self.row['source']],self.changed)

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        self.subscribe()

    async def async_will_remove_from_hass(self):
        if self.cancel:self.cancel()
        self.cancel=None
        await super().async_will_remove_from_hass()

    @property
    def source(self):
        return self.engine.hass.states.get(self.row['source'])

    @property
    def native_value(self):
        s=self.source
        return calibrated(self.row,s.state) if s else None

    @property
    def native_unit_of_measurement(self):
        s=self.source
        return s.attributes.get('unit_of_measurement') if s else None

    @property
    def device_class(self):
        s=self.source
        kind=s.attributes.get('device_class') if s else None
        return kind if kind in ('temperature','humidity') else None

    @property
    def available(self):
        return self.native_value is not None

    @property
    def extra_state_attributes(self):
        n=self.native_value
        return dict(original=self.source.state if self.source else None,source_entity_id=self.row['source'],
                    out_of_range=outside(self.row,n) if n is not None else None)


class Cost(SensorEntity):
    _attr_should_poll=False
    _attr_name='Danieta coste por franjas'
    _attr_unique_id='danieta_cost_by_period'
    _attr_native_unit_of_measurement='EUR'
    _attr_icon='mdi:cash-clock'
    def __init__(self,home):
        self.home=home
        self.entity_id='sensor.danieta_coste_por_franjas'

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        self.home.publish=self.async_write_ha_state

    async def async_will_remove_from_hass(self):
        self.home.publish=None
        await super().async_will_remove_from_hass()

    @property
    def native_value(self):return self.home.summary.get('cost')
    @property
    def extra_state_attributes(self):return self.home.summary
