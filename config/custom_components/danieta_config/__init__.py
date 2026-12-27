"""Shared configuration, native label groups and admin-only editor API."""
from __future__ import annotations
import asyncio
from copy import deepcopy
import logging
try:
    import probatio as vol
except ImportError:
    import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.auth.permissions.const import POLICY_READ
from homeassistant.core import callback
from homeassistant.helpers import discovery, entity_registry as er, label_registry as lr
from homeassistant.helpers.storage import Store
from .model import DEFAULT, validate

DOMAIN = 'danieta_config'
PREFIX = 'Danieta · '
_LOGGER = logging.getLogger(__name__)
CONFIG_SCHEMA = vol.Schema({vol.Optional(DOMAIN): dict},extra=vol.ALLOW_EXTRA)

class Runtime:
    def __init__(self,hass):
        self.hass = hass
        self.store = Store(hass,1,DOMAIN,atomic_writes=True)
        self.data = deepcopy(DEFAULT)
        self.entities = {}
        self.add_entities = None
        self.lock = asyncio.Lock()

    @callback
    def copy_area(self, entity):
        reg = er.async_get(self.hass)
        src = reg.async_get(entity.cfg['source']); dst = reg.async_get(entity.entity_id)
        if not src or not dst: return
        area = er.async_get_effective_area_id(self.hass,src)
        if area and dst.area_id is None:
            reg.async_update_entity(entity.entity_id,area_id=area)

    @callback
    def sync_entities(self):
        from .cover import CalibratedCover
        if self.add_entities is None: return
        new = []
        for cfg in self.data['covers']:
            entity = self.entities.get(cfg['id'])
            if entity is None:
                entity = self.entities[cfg['id']] = CalibratedCover(self,cfg)
                new.append(entity)
            else: entity.update_config(cfg)
        if new: self.add_entities(new)

    def sources(self):
        reg = er.async_get(self.hass)
        return {c['source']:reg.async_get_entity_id('cover',DOMAIN,'danieta_cover_'+c['id']) or 'cover.'+c['id'] for c in self.data['covers']}

    async def save(self, data, revision):
        async with self.lock:
            if type(revision) is not int or revision != self.data['revision']: raise ValueError('La configuración cambió en otra sesión. Recarga antes de guardar.')
            clean = validate(data)
            current_ids = {c['id'] for c in self.data['covers']}
            if any(not c['id'].strip('_') or c['id'].strip('_') != c['id'] or '__' in c['id'] for c in clean['covers'] if c['id'] not in current_ids):
                raise ValueError('Identificador incompatible con Home Assistant')
            if not current_ids <= {c['id'] for c in clean['covers']}:
                raise ValueError('No se permite eliminar calibraciones desde este editor: podrían tener referencias activas.')
            reg = er.async_get(self.hass)
            old = {c['id']:c for c in self.data['covers']}
            for c in clean['covers']:
                src = reg.async_get(c['source']); s = self.hass.states.get(c['source'])
                if (src and src.platform == DOMAIN) or c['source'] in self.sources().values(): raise ValueError('La fuente debe ser un dispositivo físico, no una calibración')
                if c['id'] not in current_ids and (reg.async_get('cover.'+c['id']) or self.hass.states.get('cover.'+c['id'])): raise ValueError('El identificador ya existe: cover.'+c['id'])
                if old.get(c['id'],{}).get('source') != c['source']:
                    if not s or s.state in ('unknown','unavailable') or not int(s.attributes.get('supported_features') or 0) & 4:
                        raise ValueError('Selecciona una fuente disponible que admita posición')
            changed_ids = {c['id'] for c in clean['covers'] if old.get(c['id']) != c}
            manager = self.hass.data.get('programador',{}).get('manager')
            if manager and changed_ids:
                affected = {self.sources().get(old[cid]['source'],'cover.'+cid) for cid in changed_ids if cid in old}
                affected.update(c['source'] for c in clean['covers'] if c['id'] in changed_ids)
                affected.update(old[k]['source'] for k in changed_ids if k in old)
                if any(affected.intersection(x.get('resources',[])) for x in manager.store.data.get('executions',[])):
                    raise ValueError('Espera a que termine el ciclo del dispositivo antes de cambiar su calibración')
                if manager.vacation.active() and any(x.get('entity') in affected for x in manager.store.data['vacation']['config'].get('devices',[])):
                    raise ValueError('No se puede recalibrar un dispositivo reservado por Vacaciones activas')
            # Keep identity stable; editing limits never sends device commands.
            clean['revision'] = revision+1
            await self.store.async_save(clean)
            self.data = clean
            self.sync_entities()
            self.hass.bus.async_fire('danieta_config_changed',{'revision':clean['revision']})
            return self.public()

    def public(self):
        return {**deepcopy(self.data), 'entity_ids':self.sources(), 'groups':groups(self.hass)}


def group_labels(hass):
    return [label for label in lr.async_get(hass).async_list_labels() if label.name.startswith(PREFIX)]


def groups(hass):
    reg=er.async_get(hass)
    return [{'id':l.label_id,'name':l.name[len(PREFIX):], 'members':sorted(e.entity_id for e in reg.entities.values() if l.label_id in e.labels and not e.disabled_by)} for l in group_labels(hass)]


async def async_setup(hass,config):
    rt = Runtime(hass)
    loaded = await rt.store.async_load()
    if loaded is not None:
        try: rt.data = validate(loaded)
        except (ValueError,TypeError) as err:
            _LOGGER.error('Danieta: configuración no válida; no se sustituirá el fichero: %s',err)
            return False
    reg=er.async_get(hass)
    for row in rt.data['covers']:
        entry=reg.async_get('cover.'+row['id'])
        src=reg.async_get(row['source'])
        if (entry and (entry.platform!=DOMAIN or entry.unique_id!='danieta_cover_'+row['id'])) or (src and src.platform==DOMAIN):
            _LOGGER.error('Danieta: conflicto de identidad en %s. Se cancela la carga',row['id'])
            return False
    hass.data[DOMAIN] = rt
    websocket_api.async_register_command(hass,ws_get)
    websocket_api.async_register_command(hass,ws_groups)
    websocket_api.async_register_command(hass,ws_save)
    websocket_api.async_register_command(hass,ws_group)
    from .engine import setup
    await setup(rt,config)
    try:
        from . import voice
        await voice.setup(rt,config)
    except Exception as exc:
        _LOGGER.error("Voz no disponible (%s)",type(exc).__name__)
    # Standard HA entity-platform discovery; no direct state emulation.
    hass.async_create_task(discovery.async_load_platform(hass,'cover',DOMAIN,{},config))
    return True


@websocket_api.websocket_command({vol.Required('type'):DOMAIN+'/get'})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_get(hass,connection,msg):
    connection.send_result(msg['id'],hass.data[DOMAIN].public())


@websocket_api.websocket_command({vol.Required('type'):DOMAIN+'/save',vol.Required('revision'):int,vol.Required('data'):dict})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_save(hass,connection,msg):
    try: result=await hass.data[DOMAIN].save(msg['data'],msg['revision'])
    except (ValueError,TypeError,KeyError) as err: connection.send_error(msg['id'],'invalid_config',str(err)); return
    connection.send_result(msg['id'],result)


@websocket_api.websocket_command({vol.Required('type'):DOMAIN+'/group',vol.Optional('group_id'):str,vol.Required('name'):str,vol.Required('members'):[str],vol.Optional('expected_members'):[str]})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_group(hass,connection,msg):
    try:
        name=msg['name'].strip(); members=set(msg['members']); reg=er.async_get(hass); labels=lr.async_get(hass)
        if not name or len(name)>70 or len(members)>200: raise ValueError('Nombre obligatorio; máximo 200 dispositivos')
        if any(not reg.async_get(e) or reg.async_get(e).disabled_by for e in members): raise ValueError('Alguna entidad no existe o está deshabilitada')
        if members & set(hass.data[DOMAIN].sources()): raise ValueError('Selecciona el dispositivo calibrado, no su fuente física')
        existing=next((x for x in group_labels(hass) if x.label_id==msg.get('group_id')),None)
        if msg.get('group_id') and not existing: raise ValueError('El grupo ya no existe')
        if any(x.name.casefold()==(PREFIX+name).casefold() and x!=existing for x in group_labels(hass)): raise ValueError('El nombre ya existe')
        if existing:
            current={e.entity_id for e in reg.entities.values() if existing.label_id in e.labels and not e.disabled_by}
            if set(msg.get('expected_members',[]))!=current: raise ValueError('El grupo cambió en otra sesión. Recarga.')
            label=(getattr(labels,"async_update",None) or labels.async_update_label)(existing.label_id,name=PREFIX+name)
        else: label=labels.async_create(name=PREFIX+name,icon='mdi:group')
        for entry in list(reg.entities.values()):
            if entry.disabled_by: continue
            old=set(entry.labels); new=old|{label.label_id} if entry.entity_id in members else old-{label.label_id}
            if new!=old: reg.async_update_entity(entry.entity_id,labels=new)
        hass.bus.async_fire('danieta_config_changed',{'group':label.label_id})
        connection.send_result(msg['id'],hass.data[DOMAIN].public())
    except (ValueError,TypeError,KeyError) as err: connection.send_error(msg['id'],'invalid_group',str(err))


@websocket_api.websocket_command({vol.Required('type'):DOMAIN+'/groups'})
@websocket_api.async_response
async def ws_groups(hass,connection,msg):
    visible=[]
    for group in groups(hass):
        visible.append({**group,'members':[eid for eid in group['members'] if connection.user.permissions.check_entity(eid,POLICY_READ)]})
    connection.send_result(msg['id'],visible)

