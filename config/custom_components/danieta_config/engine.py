"""Persistencia y coordinación de la configuración avanzada."""
import asyncio
from copy import deepcopy
from datetime import timedelta
import logging
import time
from homeassistant.components import websocket_api as ws
from homeassistant.helpers import discovery,entity_registry as er
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.util import dt
from . import vol, DOMAIN
from .rules import SCHEMA,validate,require,evaluate,transition
from .diagnosis import areas,report

LOGGER=logging.getLogger(__name__)

class Engine:
    def __init__(self,rt):
        self.hass=rt.hass
        self.rt=rt
        self.lock=asyncio.Lock()
        self.store=Store(rt.hass,1,'danieta_advanced',atomic_writes=True)
        self.add=None
        self.entities={}
        self.state={'revision':0,'doc':{'version':2},'history':[],'alerts':{}}
        from .home import Home
        self.home=Home(self)
        self.ready=time.time()+90

    @property
    def doc(self):return self.state['doc']
    @property
    def manager(self):return self.hass.data.get('programador',{}).get('manager')

    def log(self,name,event):
        history=self.state['history']
        history.insert(0,[dt.now().isoformat(timespec='seconds'),name,event])
        del history[300:]

    def eid(self,r):
        return er.async_get(self.hass).async_get_entity_id('sensor',DOMAIN,'measure_'+r['id']) or 'sensor.danieta_'+r['id']

    def sync(self):
        if not self.add:return
        from .sensor import Measurement
        new=[]
        for r in self.doc['sensors']:
            if r['id'] in self.entities:self.entities[r['id']].update_row(r)
            else:
                self.entities[r['id']]=Measurement(self,r)
                new.append(self.entities[r['id']])
        if new:self.add(new)

    def recipients(self):
        return ['persistent']+[s.entity_id for s in self.hass.states.async_all('notify')]+[
            'service.'+n for n in self.hass.services.async_services().get('notify',{}) if n not in ('send_message','notify','persistent_notification')]

    def public(self):
        mapping=areas(self.hass)
        for r in self.doc['sensors']:mapping[self.eid(r)]=mapping.get(r['source'])
        return dict(**{k:deepcopy(v) for k,v in self.state.items() if k in ('revision','doc','history','alerts')},
                    active=list(self.home.active),vacation=self.home.vacation,energy=self.home.summary,holds=self.state.get("holds",{}),schema=SCHEMA,areas=mapping,recipients=self.recipients(),
                    sensors={r['id']:self.eid(r) for r in self.doc['sensors']},
                    programs={a['id']:a['name'] for a in self.manager.store.data['automations']} if self.manager else {})

    def check(self,doc):
        self.home.check(doc)
        old={r['id']:r for r in self.doc['sensors']}
        require(set(old)<={r['id'] for r in doc['sensors']},'Conserva sensores publicados para proteger referencias')
        reg=er.async_get(self.hass)
        mapping=areas(self.hass)
        for r in doc['sensors']:
            e=self.eid(r)
            src=reg.async_get(r['source'])
            require(not src or src.platform!=DOMAIN,'No encadenes calibraciones')
            if r['id'] not in old:require(not reg.async_get(e) and not self.hass.states.get(e),'ID ocupado '+e)
            s=self.hass.states.get(r['source'])
            if old.get(r['id'],{}).get('source')!=r['source']:
                require(s and s.attributes.get('state_class') not in ('total','total_increasing'),'Selecciona un sensor de medición')
                before=self.hass.states.get(e)
                if before:require(before.attributes.get('unit_of_measurement')==s.attributes.get('unit_of_measurement'),'Unidad incompatible')
            mapping[e]=mapping.get(r['source'])
        seen=set()
        for r in doc['roles']:
            area=mapping.get(r['entity'])
            require(area,'Asigna un área en HA a '+r['entity'])
            role=r['role']
            if role in ('Principal','Secundario','Temperatura','Humedad'):
                require(r['entity'].startswith('climate.' if role in ('Principal','Secundario') else 'sensor.'),'Tipo de entidad incompatible')
                require((area,role) not in seen,'Función única por área: '+role)
                seen.add((area,role))
        for r in doc['alerts']:
            if r['enabled'] and r not in self.doc['alerts']:
                require(set(r['recipients'])<=set(self.recipients()),'Destinatario desconocido')
                for e in filter(None,[r['entity'],r['other']]):
                    require(reg.async_get(e) or self.hass.states.get(e) or e in mapping,'Entidad ausente '+e)

    async def save(self,msg):
        async with self.lock:
            st=self.state
            require(msg.get('revision')==st['revision'],'Otra sesión ha guardado cambios. Actualiza antes de continuar')
            before=deepcopy(st)
            if msg['op']=='mute':
                i=msg.get('key')
                require(any(r['id']==i for r in self.doc['alerts']),'Aviso desconocido')
                minutes=msg.get('minutes',60)
                require(0<=minutes<=43200,'Duración inválida')
                st['alerts'].setdefault(i,{})['mute']=time.time()+60*minutes
                self.log(i,f'Silencio {minutes} min')
            else:
                doc=validate(msg.get('doc'))
                if msg['op']=='import':
                    required=set(SCHEMA) if msg['doc']['version']>=3 else {'roles','sensors','alerts'}
                    require(required<=set(msg['doc']),'Copia incompleta')
                    require(not st.get('active'),'Sal de los modos antes de importar')
                    for rows in doc.values():
                        if isinstance(rows,list):
                            for r in rows:
                                if 'enabled' in r:r['enabled']=False
                self.check(doc)
                st['previous']=self.doc
                st['alerts']={r['id']:st['alerts'][r['id']] for r in doc['alerts'] if r in self.doc['alerts'] and r['id'] in st['alerts']}
                st['doc']=doc
            st['revision']+=1
            try:await self.store.async_save(st)
            except Exception:
                self.state=before
                raise
            self.sync()
            self.hass.bus.async_fire('danieta_config_changed',{'advanced':st['revision']})

    async def notify(self,d,message):
        if d=='persistent':args=('persistent_notification','create',{'message':message,'title':'Danieta'})
        elif d.startswith('service.'):args=('notify',d.split('.')[1],{'message':message})
        else:args=('notify','send_message',{'entity_id':d,'message':message})
        await asyncio.wait_for(self.hass.services.async_call(*args,blocking=True),15)

    async def tick(self,when):
        if self.lock.locked() or time.time()<self.ready:return
        async with self.lock:
            before=deepcopy(self.state)
            now=time.time()
            clock=dt.now().strftime('%H:%M')
            try:await self.home.tick(now,clock)
            except Exception:
                LOGGER.exception('Error de gestión de vivienda')
            for r in self.doc['alerts']:
                if not r['enabled']:continue
                x=self.state['alerts'].setdefault(r['id'],{})
                bad=evaluate(r,self.hass.states.get)
                x['no_data']=bad is None
                event=transition(r,x,bad,now,clock,lambda e:self.log(r['name'],e))
                if not event or now<x.get('retry',0):continue
                title,dests=event
                for d in dests:
                    try:
                        await self.notify(d,f"{title} · {r['name']} ({r['entity']})")
                        if title=='Aviso':x['sent'].append(d)
                        else:x['recover'].remove(d)
                        self.log(r['name'],title+' · '+d)
                    except Exception as err:
                        x['retry']=now+300
                        self.log(r['name'],'Error de envío '+d+' '+type(err).__name__)
                if title=='Aviso' and set(x['sent'])==set(r['recipients']):x['last']=now
            if before!=self.state:await self.store.async_save(self.state)

async def setup(rt,config):
    h=rt.hass
    engine=rt.engine=Engine(rt)
    data=await engine.store.async_load()
    if data is not None:engine.state=data
    engine.state['doc']=validate(engine.doc)
    for x in engine.state['alerts'].values():
        if not x.get('active'):x.pop('since',None)
    ws.async_register_command(h,advanced)
    h.async_create_task(discovery.async_load_platform(h,'sensor',DOMAIN,{},config))
    async_track_time_interval(h,engine.tick,timedelta(seconds=30))

@ws.websocket_command({vol.Required('type'):DOMAIN+'/advanced',vol.Required('op'):str,
    vol.Optional('doc'):dict,vol.Optional('revision'):int,vol.Optional('key'):str,vol.Optional('minutes'):int})
@ws.require_admin
@ws.async_response
async def advanced(hass,connection,msg):
    e=hass.data[DOMAIN].engine
    try:
        op=msg['op']
        if op=='diagnose':result=await report(e)
        else:
            require(op in ('get','save','import','mute','previous','mode'),'Operación desconocida')
            if op=='previous':
                require('previous' in e.state,'No hay versión anterior')
                result=e.state['previous']
            else:
                if op=='mode':await e.home.toggle(msg.get('key'),msg.get('revision'))
                elif op!='get':await e.save(msg)
                result=e.public()
        connection.send_result(msg['id'],result)
    except Exception as err:
        LOGGER.warning('Operación avanzada %s: %s',msg['op'],err)
        connection.send_error(msg['id'],'danieta',str(err))

