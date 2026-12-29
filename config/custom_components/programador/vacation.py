"""Persistent vacation controller; independent from automation enabled flags."""
from __future__ import annotations
import asyncio
import re
from homeassistant.util import dt as dt_util
from copy import deepcopy
from datetime import datetime, timezone, timedelta
from uuid import uuid4
import logging
from .validation import ValidationError
from .executor import _fingerprint, CLIMATE_SCRIPTS, CLIMATE_LEGACY_SCENES

_LOGGER = logging.getLogger(__name__)
def now(): return datetime.now(timezone.utc)
def parse(v):
    d = datetime.fromisoformat(v)
    if d.tzinfo is None: raise ValidationError('Fecha sin zona horaria')
    return d.astimezone(timezone.utc)

def departure(c):
    return c.get('climate_off', c.get('climate', True))

def arrival(c):
    return c.get('climate_on', c.get('climate', True))

def preparation(c):
    return max(parse(c['start']), parse(c['end']) - timedelta(hours=c['lead']))

class VacationController:
    def __init__(self, manager):
        self.m = manager; self.hass = manager.hass; self.lock = asyncio.Lock(); self.task = None
    @property
    def data(self):
        return self.m.store.data.setdefault('vacation', {'phase':'inactive','config':{},'snapshots':{},'done':{},'issues':{}})
    def public(self):
        d = deepcopy(self.data)
        d.pop("past_windows", None)
        d.update(roomba_supported=True, roomba_first_supported=True, climate_split=True,
                 periods_supported=True, revision=d.get("revision", "initial"),
                 period_id=d.get("period_id", "original"), upcoming=d.get("upcoming", []))
        return d

    def _plans(self):
        d = self.data
        plans = list(d.get("upcoming", []))
        if d["phase"] != "inactive":
            plans.insert(0, {"id": d.get("period_id", "original"), "config": d["config"]})
        return plans

    def _schedule(self, plans, preserve=False):
        """Install the next plan with a clean runtime only after restoration finishes."""
        d = self.data
        if preserve:
            d["upcoming"] = plans
            return
        past = list(d.get("past_windows", []))
        if d["phase"] == "inactive" and d.get("actual_end") and not d.get("cancelled"):
            c = d["config"]
            past.append({**{k:c.get(k, []) for k in ("categories","suspended")},
                         "start":c["start"], "end":d["actual_end"]})
        if plans:
            head, *rest = plans
            d.clear()
            d.update(phase="scheduled", period_id=head["id"], config=head["config"],
                     upcoming=rest, snapshots={}, done={}, issues={}, retry_after={},
                     actual_end=None, return_deadline=None, cancelled=False, past_windows=past[-64:])
        else:
            d.update(phase="inactive", upcoming=[], cancelled=True)
        d["revision"] = uuid4().hex

    async def _edit_period(self, op, c, modern=False):
        d = self.data
        if c.get("_revision") != d.get("revision", "initial"):
            raise ValidationError("Los viajes han cambiado. Actualiza la lista antes de continuar.")
        before = deepcopy(d)
        ident = c.get("_period")
        plans = self._plans()
        selected = next((p for p in plans if p["id"] == ident), None)
        create = ident == "new" and op == "save"
        if not selected and not create:
            raise ValidationError("Ese viaje ya no está disponible. Actualiza la lista.")
        running = self.active()
        current = bool(selected and selected is plans[0] and running)
        if op == "return":
            if not current or d["phase"] == "returning":
                raise ValidationError("Solo se puede terminar el viaje activo")
            d["phase"] = "returning"
            d["return_deadline"] = (now()+timedelta(minutes=15)).isoformat()
        elif op == "cancel":
            if current:
                raise ValidationError("Usa Regresar ahora para finalizar vacaciones activas")
            self._schedule([p for p in plans if p is not selected and not (running and p is plans[0])], running)
        elif op == "save":
            cfg = self.validate(c, current=current)
            start, end = parse(cfg["start"]), parse(cfg["end"])
            if not current and self.active() and start <= now():
                raise ValidationError("El nuevo viaje debe empezar después del regreso actual")
            for p in plans:
                other = p["config"]
                if p is not selected and start < parse(other["end"]) and parse(other["start"]) < end:
                    raise ValidationError("Las fechas se solapan con «" + other["name"] + "». Revisa la salida y el regreso.")
            if current:
                self._update_active(cfg)
            else:
                if create:
                    ident = uuid4().hex
                pending = [p for p in plans if p is not selected and not (running and p is plans[0])]
                pending.append({"id":ident, "config":cfg})
                pending.sort(key=lambda p:parse(p["config"]["start"]))
                self._schedule(pending, running)
        else:
            raise ValidationError("Operación desconocida")
        if modern:
            d["multi_enabled"] = True
        d["revision"] = uuid4().hex
        try:
            await self.m.store.async_save()
        except Exception as exc:
            d.clear()
            d.update(before)
            raise ValidationError("No se pudo guardar la programación. Comprueba el almacenamiento.") from exc
        self.publish()
        if op == "cancel":
            await self.log("Plan", "Programación cancelada · " + selected["config"]["name"])
        return dict(self.public(), selected_period=ident if op=="save" else None)

    async def tick(self):
        # A restart can leave an inactive head or several already expired trips.
        while True:
            d = self.data
            if d["phase"] != "inactive":
                await self._tick_current()
            if d["phase"] != "inactive" or not d.get("upcoming"):
                return
            self._schedule(d["upcoming"])
            d["multi_enabled"] = True
            await self.m.store.async_save()
            self.publish()


    def active(self):
        d=self.data
        if d['phase'] in ('active','preparing','returning'): return True
        if d['phase']=='scheduled': return parse(d['config']['start']) <= now() < parse(d['config']['end'])
        return False
    def block(self,a):
        a=self.m.store.automation(a['id']) or a
        active=self.active(); scope=a.get('scope','always'); c=self.data['config']
        if scope=='vacation' and not active: return 'Solo vacaciones'
        if active and (scope=='normal' or a['id'] in c.get('suspended',[]) or a.get('category','') in c.get('categories',[])): return 'Suspendida por vacaciones'
        return None
    def historical_block(self,a,scheduled_for):
        d = self.data
        periods = list(d.get("past_windows", []))
        if not d.get("cancelled") and d["config"].get("start"):
            c = d["config"]
            periods.append(dict(c, end=d.get("actual_end") or c["end"]))
        periods.extend(p["config"] for p in d.get("upcoming", []))
        t = parse(scheduled_for)
        for c in periods:
            if parse(c["start"]) <= t < parse(c["end"]) and (
                a.get("scope")=="normal" or a["id"] in c.get("suspended",[]) or
                a.get("category","") in c.get("categories",[])):
                return "Recuperación omitida: periodo de vacaciones"
        return None
    def target_block(self,a,e):
        reason=self.block(a)
        if reason: return reason
        if not self.active(): return None
        c=self.data['config']
        if any(x['entity']==e and x['mode']=='maintain' for x in self.managed(c)): return 'Estado obligatorio de vacaciones'
        if c.get('climate') and (e in CLIMATE_SCRIPTS or e in CLIMATE_LEGACY_SCENES or self.m.executor._is_floor_thermostat(e)): return 'Climatización reservada por vacaciones'
        return None
    def schedules(self):
        return sorted(s.entity_id for s in self.hass.states.async_all("switch")
                      if s.entity_id.startswith("switch.bicho_schedule_hh_"))

    def robot_config(self, c, start, end, seen, current):
        old = self.data["config"].get("roomba", {}) if current else {}
        if "roomba" not in c and any(old.get(k) for k in ("pause", "arrival", "regular")):
            raise ValidationError("Actualiza el panel antes de guardar los ajustes de Roomba")
        raw = c.get("roomba", {})
        if not isinstance(raw, dict):
            raise ValidationError("Roomba · configuración inválida")
        pause = raw.get("pause", False)
        if type(pause) is not bool:
            raise ValidationError("Roomba · pausa inválida")
        if current and pause != old.get("pause", False):
            raise ValidationError("Roomba · la pausa se fija antes de salir")
        ids = old.get("ids", []) if current else self.schedules() if pause else []
        if pause and not ids:
            raise ValidationError("Roomba · no se encuentran los horarios habituales")
        if seen.intersection(ids):
            raise ValidationError("Roomba · quita los horarios duplicados de Dispositivos")
        result = dict(pause=pause, ids=ids)
        sensor = self.hass.states.get("sensor.danieta_escenas_roomba")
        items = sensor.attributes.get("items", {}) if sensor else {}
        for key in ("regular", "arrival"):
            fav = raw.get(key, "")
            if not isinstance(fav, str) or (fav and (not current or fav != old.get(key)) and
                    not items.get(fav, {}).get("available")):
                raise ValidationError("Roomba · selecciona un favorito disponible")
            result[key] = fav
        if result["regular"]:
            days, hour = raw.get("days"), raw.get("hour")
            if type(days) is not int or not 1 <= days <= 365 or not isinstance(hour, str) or not re.fullmatch(r"(?:[01][0-9]|2[0-3]):[0-5][0-9]", hour):
                raise ValidationError("Roomba · indica entre 1 y 365 días y una hora válida")
            first = raw.get("first", old.get("first", "interval") if current else "interval")
            if first not in ("today", "tomorrow", "interval"):
                raise ValidationError("Roomba · selecciona cuándo hacer la primera limpieza")
            result.update(days=days, hour=hour, first=first)
            if first != "interval":
                # Only reuse a date computed by the server, never a client-supplied anchor.
                if current and first == old.get("first") and old.get("first_date"):
                    result["first_date"] = old["first_date"]
                else:
                    earliest = dt_util.as_local(max(start, now()))
                    day = earliest.date() + timedelta(days=int(first == "tomorrow"))
                    h, m = map(int, hour.split(":"))
                    due = earliest.replace(hour=h, minute=m, second=0, microsecond=0,
                                           fold=0) + timedelta(days=int(first == "tomorrow"))
                    if due.astimezone(timezone.utc) < earliest.astimezone(timezone.utc):
                        raise ValidationError("Roomba · la hora elegida ya pasó o es anterior a la salida. Elige otra hora o Mañana.")
                    if due.astimezone(timezone.utc) >= end:
                        raise ValidationError("Roomba · la primera limpieza debe ser anterior al regreso")
                    result["first_date"] = day.isoformat()
        if result["arrival"]:
            hours = raw.get("hours")
            if type(hours) not in (int, float) or not 0.25 <= hours <= 168 or hours*4 % 1:
                raise ValidationError("Roomba · antelación de 0,25 a 168 h en pasos de 15 minutos")
            if end - timedelta(hours=hours) < start:
                raise ValidationError("Roomba · reduce la antelación para limpiar dentro del viaje")
            result["hours"] = hours
        return result

    def managed(self, c):
        return c.get("devices", []) + [
            dict(entity=e, kind="switch", mode="maintain", finish="restore", value="off")
            for e in c.get("roomba", {}).get("ids", [])]

    async def robot_tick(self, start, end):
        d = self.data
        r = d["config"].get("roomba", {})
        t = now()
        if not start <= t < end or not (r.get("regular") or r.get("arrival")):
            return
        local = dt_util.as_local(t)
        arrival = end - timedelta(hours=r.get("hours", 0))
        if r.get("arrival") and t >= arrival:
            key, fav, due = "Roomba · regreso", r["arrival"], arrival
        elif r.get("regular"):
            if r.get("first_date"):
                first_day = datetime.fromisoformat(r["first_date"]).date()
            else:
                first_day = dt_util.as_local(start).date() + timedelta(days=r["days"])
            days = (local.date() - first_day).days
            if days < 0 or days % r["days"] or (r.get("arrival") and d["done"].get("Roomba · regreso")):
                return
            h, m = map(int, r["hour"].split(":"))
            due = local.replace(hour=h, minute=m, second=0, microsecond=0, fold=0).astimezone(timezone.utc)
            if r.get("arrival") and (local.date() == dt_util.as_local(arrival).date()
                                     or arrival - due < timedelta(hours=4)):
                return
            key, fav = "Roomba · " + local.date().isoformat(), r["regular"]
        else:
            return
        if d["done"].get(key) or t < due:
            return
        if t - due >= timedelta(minutes=30):
            # Do not backfill missed cleaning jobs.
            if t < arrival:
                return
            reason = "Ventana de inicio vencida"
        elif any(not self.matches({"entity": e, "kind": "switch"}, "off") for e in r["ids"]):
            reason = "No se confirmó la pausa de los horarios habituales"
        else:
            reason = None
        # Reserve before dispatch. A timeout does not mean the robot rejected the command.
        d["done"][key] = True
        await self.m.store.async_save()
        try:
            if reason:
                raise ValidationError(reason)
            await asyncio.wait_for(self.hass.services.async_call(
                "danieta_roomba", "control", {"orden": "favorito", "favorite_id": fav},
                blocking=True), timeout=45)
        except Exception as exc:
            msg = str(exc) or "Orden sin confirmar"
            d["issues"][key] = msg
            await self.m.store.async_save()
            await self.log(key, msg, True)
        else:
            sensor = self.hass.states.get("sensor.danieta_escenas_roomba")
            label = sensor.attributes.get("items", {}).get(fav, {}).get("name") if sensor else None
            await self.log(key, "Orden enviada · " + (label or "Favorito"))

    def validate(self,c, current=False):
        start,end=parse(c['start']),parse(c['end']); lead=float(c.get('lead',6))
        if not start<end or end<=now() or not 0<=lead<=168: raise ValidationError('Fechas o antelación inválidas (0–168 h)')
        devices=[]; seen=set(); inv={e['entity_id']:e for e in self.m.inventory.entities()}
        previous = self.data['config'] if current else {}
        split = 'climate_off' in c or 'climate_on' in c
        if not split and 'climate_on' in previous:
            raise ValidationError('Actualiza la tarjeta de Vacaciones antes de guardar')
        if split and any(type(c.get(k)) is not bool for k in ('climate_off','climate_on')):
            raise ValidationError('Revisa las opciones de climatización')
        off,on = departure(c),arrival(c)
        climate = 'Climatización' in c.get('categories',[]) if split else bool(c.get('climate',True))
        if off and on and end-timedelta(hours=lead)<=start and split:
            raise ValidationError('Reduce la antelación para que el encendido sea posterior a la salida')
        for x in c.get('devices',[]):
            e=x['entity']; item=inv.get(e); kind=item['functional_type'] if item else None
            if e in seen or kind not in ('light','switch','fan','cover'): raise ValidationError('Dispositivo duplicado o incompatible: '+e)
            seen.add(e); mode=x['mode']; finish=x['finish']; val=x['value']; final=x.get('final',val)
            if mode not in ('once','maintain') or finish not in ('restore','keep','specific'): raise ValidationError('Política inválida')
            def check(v):
                if v in ('on','off') and kind in ('light','switch','fan'): return v
                if v in ('open','close') and kind=='cover' and v in item['capabilities']: return v
                cap={'fan':'percentage','cover':'position','light':'brightness'}.get(kind)
                if cap in item['capabilities'] and type(v) in (int,float) and 0<=v<=100: return v
                raise ValidationError('Valor no compatible: '+e)
            devices.append({'entity':e,'kind':kind,'mode':mode,'finish':finish,'value':check(val),'final':check(final) if finish=='specific' else val})
        return {'roomba':self.robot_config(c,start,end,seen,current),'name':str(c.get('name','Vacaciones'))[:100],'start':start.isoformat(),'end':end.isoformat(),'lead':lead,'climate':climate,**({'climate_off':off,'climate_on':on} if split else {}),'lights_off':bool(c.get('lights_off',False)), 'devices':devices,'suspended':[str(x) for x in c.get('suspended',[])], 'categories':[str(x) for x in c.get('categories',[])]}
    async def command(self,op,c):
        async with self.lock:
            d=self.data
            if op=='scope':
                a=self.m.store.automation(c.get('id')); scope=c.get('scope')
                if a is None or scope not in ('always','normal','vacation'): raise ValidationError('Automatización o ámbito inválido')
                a['scope']=scope; await self.m.store.async_save(); self.m._notify('scope'); return self.public()
            if op in ('period_save','period_return','period_cancel'):
                return await self._edit_period(op[7:], c, modern=True)
            if d.get('upcoming') or d.get('multi_enabled'):
                raise ValidationError('Actualiza la tarjeta para gestionar varios viajes')
            # Allow the old card to keep managing its original single plan.
            legacy = dict(c, _period='new' if d['phase']=='inactive' else d.get('period_id','original'), _revision=d.get('revision','initial'), _legacy=True)
            result = await self._edit_period(op, legacy)
            return result

    def _update_active(self, cfg):
        d = self.data
        # No change of device policy during an active period: preserves original snapshots.
        if departure(cfg)!=departure(d['config']):
            raise ValidationError('El apagado de salida se fija antes de iniciar las vacaciones')
        if d['done'].get('climate_on') and not arrival(cfg):
            raise ValidationError('El encendido de regreso ya se ha realizado')
        for key in ('devices','lights_off','start'):
            if cfg[key]!=d['config'][key]: raise ValidationError('Durante vacaciones solo se pueden cambiar regreso, antelación y suspensión')
        if d['phase']=='returning': raise ValidationError('El regreso ya está en ejecución')
        d['config']=cfg
        if not arrival(cfg):
            d['issues'].pop('climate_on',None)
            d.setdefault('retry_after',{}).pop('climate_on',None)
        if d['phase']=='preparing' and (not arrival(cfg) or now()<preparation(cfg)) and not d['done'].get('climate_on'):
            d['phase']='active'

    def publish(self):
        d=self.data; c=d['config']; self.hass.states.async_set('sensor.programador_vacaciones',d['phase'],{'friendly_name':'Modo Vacaciones','icon':'mdi:beach','regreso':c.get('end'),'preparacion':preparation(c).isoformat() if c.get('end') and arrival(c) else None,'incidencias':len(d['issues'])})
    async def start(self):
        self.publish(); self.task=self.hass.async_create_background_task(self.loop(),'programador vacation',eager_start=True)
    async def stop(self):
        if self.task:
            self.task.cancel(); await asyncio.gather(self.task,return_exceptions=True)
        self.hass.states.async_remove('sensor.programador_vacaciones')
    async def loop(self):
        while True:
            try:
                async with self.lock: await self.tick()
            except Exception: _LOGGER.exception('Error modo vacaciones')
            await asyncio.sleep(10)
    async def log(self,key,msg,error=False):
        await self.m.store.async_add_history({'id':uuid4().hex,'automation_id':'vacation','automation_name':'Modo vacaciones','source':'vacation','status':'error' if error else 'completed','started_at':now().isoformat(),'message':self.data['config'].get('name','Vacaciones')+' · '+key+': '+msg})
    async def attempt(self,key,fn):
        d=self.data
        retry=d.setdefault('retry_after',{})
        if retry.get(key) and now()<parse(retry[key]): return False
        try:
            await fn()
            if key in d['issues'] or not d['done'].get(key): await self.log(key,'Confirmado')
            d['issues'].pop(key,None); retry.pop(key,None); d['done'][key]=True; await self.m.store.async_save(); return True
        except Exception as err:
            msg=str(err)
            if d['issues'].get(key)!=msg: await self.log(key,msg,True)
            d['issues'][key]=msg; retry[key]=(now()+timedelta(seconds=60)).isoformat(); await self.m.store.async_save(); return False
    async def service(self,domain,service,data):
        await asyncio.wait_for(self.hass.services.async_call(domain,service,data,blocking=True),timeout=120 if domain=='script' else 20)
    def matches(self,x,v):
        s=self.hass.states.get(x['entity']); k=x['kind']
        if not s or s.state in ('unknown','unavailable'): return False
        if v in ('on','off'): return s.state==v
        if v==0 and k in ('light','fan') and s.state=='off': return True
        if v in ('open','close'): return s.state==('open' if v=='open' else 'closed')
        attr={'light':'brightness','fan':'percentage','cover':'current_position'}[k]; actual=s.attributes.get(attr)
        if k=='light': actual=actual*100/255 if actual is not None and s.state=='on' else 0
        return actual is not None and abs(actual-v)<=1
    async def apply(self,x,v):
        e=x['entity']; k=x['kind']; domain=e.split('.')[0]; data={'entity_id':e}
        if self.matches(x,v): return
        if v==0 and k in ('light','fan'): v='off'
        if v in ('on','off'): service='turn_'+v
        elif v in ('open','close'): service=v+'_cover'
        elif k=='light': service='turn_on'; data['brightness_pct']=v
        elif k=='fan': service='set_percentage'; data['percentage']=v
        else: service='set_cover_position'; data['position']=v
        await self.service(domain,service,data)
        for _ in range(10):
            if self.matches(x,v): return
            await asyncio.sleep(1)
        raise ValidationError('Estado no confirmado: '+e)
    async def climate(self,on):
        season=self.m.executor._climate_state('input_select.modo_climatizacion')
        if season not in ('Invierno','Verano'): raise ValidationError('Estación no disponible')
        kind='calefaccion' if season=='Invierno' else 'refrigeracion'; suffix='on' if on else 'off'
        sensor=self.hass.states.get('sensor.suelo_control_general')
        ids=sensor.attributes.get('incluidos',[]) if sensor else []
        if not ids: raise ValidationError('No hay termostatos incluidos disponibles en configuración')
        target=float(self.hass.states.get('input_number.suelo_'+kind+'_'+suffix).state)
        await self.service('script',('encender_' if on else 'apagar_')+kind,{})
        for _ in range(15):
            if self.m.executor._climate_state('input_select.modo_climatizacion')!=season: raise ValidationError('Estación modificada')
            if all(self.m.executor._same_temperature(self.m.executor._temperature(e),target) and (not (on or season=='Verano') or self.m.executor._climate_state(e)=='heat_cool') for e in ids): return
            await asyncio.sleep(1)
        raise ValidationError('Consignas generales no confirmadas')
    async def restore(self,x):
        d=self.data; e=x['entity']; snap=d['snapshots'].get(e)
        if not snap: raise ValidationError('No existe captura original: '+e)
        if x['kind']=='cover': v=snap['attributes'].get('current_position'); v=v if v is not None else ('open' if snap['state']=='open' else 'close')
        elif snap['state']=='off': v='off'
        elif x['kind']=='fan': v=snap['attributes'].get('percentage') or 'on'
        elif x['kind']=='light' and e.startswith('light.') and snap['attributes'].get('brightness') is not None: v=round(snap['attributes']['brightness']*100/255)
        else: v='on'
        await self.apply(x,v)
    # Generated from packages/iluminacion.yaml. Never address a proxy twice.
    LIGHT_SOURCE = {
        "light.salon_lampara": "switch.salon_lampara_enchufe",
        "light.salon_lamparita": "switch.salon_lamparita_enchufe",
        "light.comedor": "switch.comedor_comedor_interruptor_1",
        "light.cocina_1": "switch.cocina_zona_cocina_interruptor_1",
        "light.cocina_2": "switch.cocina_zona_cocina_interruptor_2",
        "light.terraza": "switch.terraza_terraza_interruptor_1",
        "light.bano_pasillo_1": "switch.bano_pasillo_bano_pasillo_interruptor_1",
        "light.bano_pasillo_2": "switch.bano_pasillo_bano_pasillo_interruptor_2",
        "light.bano_habitacion_espejo": "switch.bano_habitacion_espejo_bano_interruptor_1"
    }

    async def departure_lights(self, config):
        d = self.data
        batch = d.get('light_batch')
        if batch is None:
            # An older controller may have already sent orders. Never replay a
            # departure when importing an incident from a running trip.
            if 'lights_off' in d['issues']:
                d['light_batch'] = {'legacy': d['issues'].pop('lights_off'),
                                    'at': now().isoformat()}
                d.setdefault('retry_after', {}).pop('lights_off', None)
                d['done']['lights_off'] = True
                await self.log('Luces', 'Incidencia anterior archivada. Sin repetir la salida. Revisar lectura actual.', True)
                await self.m.store.async_save()
                return
            sensor = self.hass.states.get('sensor.casa_luces_encendidas')
            rows = sensor.attributes.get('luces') if sensor else None
            if not isinstance(rows, list) or not rows:
                if not d['issues'].get('lighting_inventory'):
                    d['issues']['lighting_inventory'] = 'Esperando inventario de Iluminación'
                    await self.m.store.async_save()
                return
            d['issues'].pop('lighting_inventory', None)
            sources = self.LIGHT_SOURCE
            excluded = {sources.get(x['entity'], x['entity']) for x in config['devices']}
            if 'light.salon_lamparas' in excluded:
                excluded.update([sources['light.salon_lampara'], sources['light.salon_lamparita']])
            targets = {sources.get(x['entity_id'], x['entity_id']) for x in rows
                       if isinstance(x,dict) and str(x.get('entity_id','')).startswith(('switch.', 'light.'))}
            if not targets:
                return
            batch = {'at': now().isoformat(), 'items': {e: {'tries': 0} for e in sorted(targets - excluded)}}
            d['light_batch'] = batch
            await self.m.store.async_save()
        for e, item in batch['items'].items():
            if item.get('ok') or item['tries'] >= 3 or now() >= parse(config['end']):
                continue
            if item.get('next') and now() < parse(item['next']):
                continue
            key = 'Luz · ' + e
            item['tries'] += 1
            item['next'] = (now()+timedelta(seconds=60)).isoformat()
            d['issues'][key] = 'Pendiente de confirmación'
            await self.m.store.async_save()
            try:
                state = self.hass.states.get(e)
                if state is None or state.state not in ('on','off'):
                    raise ValidationError('Sin lectura disponible')
                await self.apply({'entity':e,'kind':'light'},'off')
            except Exception as exc:
                msg = str(exc) or 'Sin confirmación'
                if item['tries'] == 3:
                    msg += ' · revisar manualmente'
                d['issues'][key] = msg
                await self.log(key, msg, True)
            else:
                d['issues'].pop(key, None)
                item['ok'] = True
                await self.log(key, 'Apagado confirmado')
            item['at'] = now().isoformat()
            await self.m.store.async_save()
        if all(x.get('ok') or x['tries'] >= 3 for x in batch['items'].values()):
            d['done']['lights_off'] = True  # finished, failures remain in issues
            await self.m.store.async_save()

    async def _tick_current(self):
        d=self.data;c=d['config'];phase=d['phase']
        if phase=='inactive': return
        t=now(); start,end=parse(c['start']),parse(c['end']); prep=max(start,end-timedelta(hours=c['lead']))
        if phase=='scheduled':
            if t>=end: d['phase']='inactive'; await self.log('Plan','Periodo vencido sin activar',True); await self.m.store.async_save(); self.publish(); return
            if t<start: return
            d['phase']='active'; await self.m.store.async_save(); self.publish(); await self.log('Salida','Modo vacaciones activado')
        if d['phase']=='preparing' and not arrival(c):
            d['phase']='active'
        old=d['phase']
        if t>=end and old!='returning':
            d['phase']='returning'; d['return_deadline']=(now()+timedelta(minutes=15)).isoformat()
        elif old=='active' and arrival(c) and t>=prep: d['phase']='preparing'
        if old!=d['phase']:
            await self.m.store.async_save(); self.publish(); await self.log('Fase',d['phase'])
        if d['phase']=='returning':
            if d.get('return_deadline') and now()>=parse(d['return_deadline']):
                d['phase']='inactive'; d['actual_end']=now().isoformat(); await self.log('Regreso','Plazo de recuperación agotado; se liberan las automatizaciones. Revisar incidencias.',True); await self.m.store.async_save(); self.publish(); return
            ok=True
            if arrival(c) and d.get('last_season')!=self.m.executor._climate_state('input_select.modo_climatizacion'):
                d['last_season']=self.m.executor._climate_state('input_select.modo_climatizacion'); d['done'].pop('climate_on',None)
            if arrival(c) and not d['done'].get('climate_on'): ok=await self.attempt('climate_on',lambda:self.climate(True)) and ok
            for x in self.managed(c):
                key='return:'+x['entity']
                if x['finish']=='keep' or d['done'].get(key): continue
                if x['entity'] not in d['snapshots'] and x['finish']=='restore': continue
                ok=await self.attempt(key,lambda x=x:self.restore(x) if x['finish']=='restore' else self.apply(x,x['final'])) and ok
            if ok:
                d['phase']='inactive'; d['actual_end']=now().isoformat(); await self.log('Regreso','Funcionamiento normal recuperado'); await self.m.store.async_save(); self.publish()
            return
        if (arrival(c) if d['phase']=='preparing' else departure(c)):
            season=self.m.executor._climate_state('input_select.modo_climatizacion')
            if season in ('Invierno','Verano') and d.get('last_season')!=season:
                d['last_season']=season; d['done'].pop('climate_on',None); d['done'].pop('climate_off',None); await self.m.store.async_save()
            key='climate_on' if d['phase']=='preparing' else 'climate_off'
            if not d['done'].get(key): await self.attempt(key,lambda:self.climate(key=='climate_on'))
        if c['lights_off'] and not d['done'].get('lights_off'):
            await self.departure_lights(c)
        for x in self.managed(c):
            e=x['entity'];key='device:'+e
            if d['done'].get(key) and (x['mode']=='once' or self.matches(x,x['value'])): continue
            current = self.hass.states.get(e)
            if d['done'].get(key) and (not current or current.state in ('unavailable','unknown')):
                continue
            async def set_device(x=x,e=e):
                if e not in d['snapshots']:
                    s=self.hass.states.get(e)
                    if not s or s.state in ('unknown','unavailable'): raise ValidationError('No se puede capturar '+e)
                    d['snapshots'][e]=_fingerprint(s,x['kind']); await self.m.store.async_save()
                await self.apply(x,x['value'])
            await self.attempt(key,set_device)
        await self.robot_tick(start,end)
        self.publish()
