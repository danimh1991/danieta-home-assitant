"""Solo controla reglas voluntarias de Danieta. Vacaciones sigue en Programador."""
import asyncio
import time
from homeassistant.core import callback
from homeassistant.util import dt
from .rules import require,numeric,solar_ok,account,rate_matches

class Home:
    def __init__(self,engine):
        self.e=engine
        self.h=engine.hass
        self.busy=set()
        self.summary={}
        self.h.bus.async_listen('call_service',self.called)

    @property
    def st(self):return self.e.state
    @property
    def doc(self):return self.e.doc
    @property
    def active(self):return self.st.setdefault('active',{})
    @property
    def vacation(self):return bool(self.e.manager and self.e.manager.vacation.active())

    def check(self,doc):
        if self.active:
            for k in ('modes','actions','policy'):
                require(doc[k]==self.doc[k],'Sal de los modos activos antes de modificar sus reglas')
        for r in doc['actions']+doc['solar']+doc['policy']:
            entity=r.get('target',r.get('entity'))
            require(entity not in self.e.rt.sources(),'Selecciona el dispositivo calibrado')
        programs={a['id'] for a in self.e.manager.store.data['automations']} if self.e.manager else set()
        for k in ('modes','policy'):
            for r in doc[k]:
                if r in self.doc[k] or not r.get('enabled',True):continue
                for field in ('allow','deny','protect','programs','comfort'):
                    require(set(r.get(field,[]))<=programs,'Programa inexistente o Programador no disponible')
        for r in doc['modes']:
            require(len(r['scenes'])==0 or not r['excepted'],'Una escena opaca no admite exclusiones individuales')
        for r in doc['policy']:
            require(not (set(r['protect']) & set(r['comfort'])),'Prioridad contradictoria')

    def policy(self,e):
        return next((p for p in self.doc['policy'] if p['enabled'] and p['entity']==e),None)

    @callback
    def called(self,event):
        # Una cuenta autenticada puede ser una API. Nunca inferir autor humano.
        if not event.context.user_id or event.context.parent_id:return
        data=event.data
        if data.get('domain') not in ('cover','light','switch','fan','climate','valve','scene'):return
        ids=data.get('service_data',{}).get('entity_id',[])
        for eid in ([ids] if isinstance(ids,str) else ids or []):
            e=self.e.rt.sources().get(eid,eid)
            p=self.policy(e)
            if p:
                self.st.setdefault('holds',{})[e]=time.time()+60*p['minutes']
                self.e.log(e,'Pausa por orden directa autenticada')
                self.e.hass.async_create_task(self.flush())

    async def flush(self):
        async with self.e.lock:await self.e.store.async_save(self.st)

    def held(self,e):
        return bool(self.policy(e) and self.st.get('holds',{}).get(e,0)>time.time())

    def modes(self):
        return [r for r in self.doc['modes'] if r['id'] in self.active]

    def targets(self,m):
        return [r for r in self.doc['actions'] if m['id'] in r['modes'] and r['target'] not in m['excepted']]

    def reserved(self,e):
        return any(e in m['scenes'] or any(r['target']==e for r in self.targets(m)) for m in self.modes())

    def guard(self,run,e):
        i=run['automation_id']
        p=self.policy(e)
        if p and i in p['protect']:return None
        if run.get('source')=='manual':return None
        if p and self.held(e) and i in p['programs']+p['comfort']:return 'Pausa por orden directa'
        for m in self.modes():
            if e in m['excepted']:continue
            if (i in m['deny'] or m['allow'] and i not in m['allow'] or e in m['scenes']
                or any(r['target']==e for r in self.targets(m))):return 'Modo '+m['name']
        if e in self.busy:return 'Orden de Danieta en curso'
        if p and i in p['comfort'] and self.st.get('scheduled',{}).get(e,0)>time.time():return 'Prioridad programada'
        return None

    def scheduled(self,run,e):
        p=self.policy(e)
        if p and run['source'] in ('schedule','recovery') and run['automation_id'] not in p['comfort']:
            self.st.setdefault('scheduled',{})[e]=time.time()+60*p['minutes']
            self.h.async_create_task(self.flush())

    def read(self,e):
        s=self.h.states.get(e)
        require(s and s.state not in ('unknown','unavailable'),e+' no disponible')
        domain=e.split('.')[0]
        if domain in ('cover','climate'):
            n=numeric(s.attributes.get('current_position' if domain=='cover' else 'temperature'))
            require(n is not None,'Sin valor verificable '+e)
            return n
        if domain!='scene':require(s.state in ('on','off'),'Estado no restaurable '+e)
        return s.state

    async def send(self,e,value):
        require(self.e.manager and not self.vacation,'Programador ausente o Vacaciones activas')
        require(not self.held(e) and e not in self.busy,'Dispositivo en pausa')
        require(e not in self.e.manager.executor.entity_locks,'Programación en curso')
        require(e not in self.e.rt.sources(),'Fuente física reservada')
        d=e.split('.')[0]
        s=self.h.states.get(e)
        self.read(e)
        args={'entity_id':e}
        if d=='cover':
            require(s.state in ('open','closed') and int(s.attributes.get('supported_features',0))&4 and 0<=value<=100 and int(value)==value,'Posición no admitida')
            service='set_cover_position'
            args['position']=int(value)
        elif d=='climate':
            reason=self.e.manager.executor._direct_floor_block_reason(e,d)
            require(not reason,reason)
            require(s.attributes.get('min_temp',5)<=value<=s.attributes.get('max_temp',40),'Consigna no admitida')
            service='set_temperature'
            args['temperature']=value
        else:
            require(d in ('light','switch','fan','scene') and value in ('on','off'),'Acción no permitida')
            service='turn_'+value
        self.busy.add(e)
        try:await asyncio.wait_for(self.h.services.async_call(d,service,args,blocking=True),20)
        finally:self.busy.discard(e)

    async def toggle(self,key,revision):
        async with self.e.lock:
            require(revision==self.st['revision'],'Actualiza los modos')
            m=next((m for m in self.doc['modes'] if m['id']==key),None)
            require(m and self.e.manager and not self.vacation,'Modo no disponible durante Vacaciones o sin Programador')
            leaving=key in self.active
            jobs={}
            if leaving:
                if m['restore']:
                    for e,(before,written) in self.active[key].items():
                        try:
                            if self.read(e)==written:jobs[e]=before
                            else:self.e.log(e,'Sin restaurar por cambio posterior')
                        except ValueError as err:self.e.log(e,str(err))
            else:
                for other in self.modes():
                    require(key in other['compatible'] and other['id'] in m['compatible'],'Incompatible con '+other['name'])
                for r in self.targets(m):
                    jobs[r['target']]={'Encender':'on','Apagar':'off'}.get(r['operation'],r['value'])
                jobs.update({e:'on' for e in m['scenes']})
                require(not any(self.reserved(e) for e in jobs),'Conflicto de dispositivos con otro modo')
                for e in jobs:
                    self.read(e)
                    require(not self.held(e) and e not in self.e.manager.executor.entity_locks,'Pausa o ejecución en curso en '+e)
                self.active[key]={}
            self.st['revision']+=1
            self.e.log(m['name'],'Salida' if leaving else 'Entrada')
            await self.e.store.async_save(self.st)
            for e,v in jobs.items():
                try:
                    old=self.read(e)
                    if old==v and not e.startswith('scene.'):continue
                    await self.send(e,v)
                    if not leaving and m['restore'] and not e.startswith('scene.'):
                        self.active[key][e]=[old,v]
                        await self.e.store.async_save(self.st)
                except Exception as err:self.e.log(e,'Omitido · '+str(err))
            if leaving:self.active.pop(key,None)
            await self.e.store.async_save(self.st)

    def energy(self,clock):
        now=dt.now()
        def value(e):
            s=self.h.states.get(e)
            return numeric(s.state) if s else None
        price=next((r['price'] for r in self.doc['rates'] if rate_matches(r,clock,now.weekday())),value('input_number.precio_electricidad'))
        kwh=value('sensor.casa_consumo_mensual')
        book=self.st.setdefault('book',{})
        cost=account(book,now.strftime('%Y-%m'),kwh,price)
        c=next(iter(self.doc['contract']),{})
        total=round(cost+c.get('fixed',0),4) if cost is not None else None
        meter=self.h.states.get(c['meter']) if c.get('meter') else None
        power=None
        if meter and numeric(meter.state) is not None:
            unit=meter.attributes.get('unit_of_measurement')
            if unit in ('W','kW'):power=float(meter.state)/(1000 if unit=='W' else 1)
        self.summary=dict(price=price,kwh=kwh,cost=total,partial=book['partial'],
            presupuesto=int(total>c['budget']) if c and total is not None else None,
            consumo=int(kwh>c['limit']) if c and kwh is not None else None,
            potencia=int(power>c['power']) if c and power is not None else None)
        if getattr(self,'publish',None):self.publish()

    async def tick(self,now,clock):
        self.energy(clock)
        for r in self.doc['solar']:
            e=r['target']
            if not r['enabled'] or not self.policy(e) or self.vacation or self.held(e) or self.reserved(e):continue
            if self.st.get('scheduled',{}).get(e,0)>now or self.st.get('solar',{}).get(e,0)>now:continue
            if not solar_ok(r,self.h.states.get,clock):continue
            today=dt.now().date().isoformat()
            if self.st.get('sun_day',{}).get(e)==today:continue
            try:
                if abs(self.read(e)-r['position'])<1:continue
                self.st.setdefault('solar',{})[e]=now+60*r['cooldown']
                self.st.setdefault('sun_day',{})[e]=today
                await self.e.store.async_save(self.st)
                await self.send(e,r['position'])
                self.e.log(r['name'],'Posición solicitada')
            except Exception as err:
                self.st.setdefault('solar',{})[e]=now+60*r['cooldown']
                self.e.log(r['name'],str(err))

