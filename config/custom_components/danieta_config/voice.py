"""Voz. One atomic document, with sequences in a reserved YAML comment."""
import asyncio
import hashlib
import json
import os
from pathlib import Path
import re
import tempfile
import time
import uuid
import yaml
from homeassistant.components import websocket_api as ws
from homeassistant.helpers import discovery, entity_registry as er
from homeassistant.exceptions import HomeAssistantError
from . import DOMAIN, vol

GOOGLE = "google_assistant"
MARK = "# danieta_voice_v1 "
POWER = {"light","fan","switch","input_boolean","climate","media_player","humidifier"}
ON = POWER | {"scene","script"}
PRESS = {"button","input_button"}

def check(ok, message="Datos no válidos"):
    if not ok:
        raise ValueError(message)

def parse(raw):
    head, sep, body = raw.decode().partition("\nentity_config:")
    check(sep and body.startswith(("\n","\r\n")), "Formato de Google distinto del previsto")
    commands = {}
    if MARK in body:
        body, tail = body.rsplit("\n"+MARK,1)
        commands = json.loads(tail)
    check(not re.search(r"(?m)^[^\s]|^\s*#",body), "Hay secciones o comentarios adicionales. Se conserva el original.")
    cfg = yaml.safe_load(body)
    check(isinstance(cfg,dict) and len(cfg)==len(re.findall(r"(?m)^  \w+\.\w+:",body)))
    for k,v in cfg.items():
        check(isinstance(v,dict) and set(v)<=set(("name","aliases","room","expose")))
    for k in commands:
        check(k in cfg and re.fullmatch(r"(button|switch)\.danieta_voz_[a-f0-9]{16}",k))
    return head+sep,cfg,commands

def encode(head,cfg,commands):
    body = yaml.safe_dump(cfg,allow_unicode=True,sort_keys=False,width=500)
    raw = (head+"\n"+"".join("  "+line for line in body.splitlines(True))+MARK+
           json.dumps(commands,separators=(",",":"))+"\n").encode()
    check(parse(raw)==(head,cfg,commands))
    return raw

def replace(path,old,new,backup=True):
    if backup:
        folder=path.parent/"backups"/"danieta_voz"
        folder.mkdir(parents=True,exist_ok=True)
        with (folder/f"{time.time_ns()}.yaml.bak").open("xb") as f:
            f.write(old)
            f.flush()
            os.fsync(f.fileno())
    with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as f:
        tmp=Path(f.name)
        f.write(new)
        f.flush()
        os.fsync(f.fileno())
    try:
        os.chmod(tmp,path.stat().st_mode & 0o777)
        check(path.read_bytes()==old,"El archivo ha cambiado. Actualiza la pestaña.")
        os.replace(tmp,path)
    finally:
        tmp.unlink(missing_ok=True)

def actions(hass,steps,group=False,off=False):
    check(isinstance(steps,list) and 1<=len(steps)<=40,"Selecciona de 1 a 40 acciones")
    calls=[]
    seen=set()
    for row in steps:
        key,op=row["id"],row["op"]
        state=hass.states.get(key)
        check(state and ".danieta_voz_" not in key,"Selecciona un destino existente")
        d=state.domain
        data={"entity_id":key}
        if group:
            check(d in POWER and key not in seen and op=="turn_on","Revisa los miembros del grupo")
            seen.add(key)
            if off:
                op="turn_off"
        if op in ("turn_on","turn_off","press"):
            check(d in {"turn_on":ON,"turn_off":POWER,"press":PRESS}[op])
        elif op=="percent":
            v=row["value"]
            check(type(v)==int and 0<=v<=100,"Porcentaje entre 0 y 100")
            op,attr={"light":("turn_on","brightness_pct"),"cover":("set_cover_position","position"),
                     "fan":("set_percentage","percentage")}[d]
            data[attr]=v
        else:
            check(op=="set_temperature" and d=="climate")
            v=row["value"]
            check(type(v) in (float,int) and state.attributes.get("min_temp",5)<=v<=state.attributes.get("max_temp",35),
                  "Temperatura fuera del intervalo del dispositivo")
            data["temperature"]=v
        check(hass.services.has_service(d,op),"Acción no disponible")
        calls.append((d,op,data))
    return calls

async def execute(hass,steps,group,off,context):
    for d,op,data in actions(hass,steps,group,off):
        await hass.services.async_call(d,op,data,blocking=True,context=context)

class Command:
    _attr_should_poll=False
    def __init__(self,manager,key):
        self.manager=manager
        self.entity_id=key
        self._attr_name=manager.cfg[key]["name"]

    async def perform(self,off=False):
        m=self.manager
        if m.changing or self.entity_id not in m.commands:
            raise HomeAssistantError("Comando en actualización")
        await execute(self.hass,m.commands[self.entity_id],self.entity_id.startswith("switch."),off,self._context)

class Manager:
    def __init__(self,hass):
        self.hass=hass
        self.path=Path(hass.config.path("google_assistant.yaml"))
        self.lock=asyncio.Lock()
        self.platforms={}
        self.entities={}
        self.changing=False

    def add(self):
        for k in self.commands:
            d=k.split(".")[0]
            if k not in self.entities and d in self.platforms:
                factory,add=self.platforms[d]
                obj=factory(self,k)
                self.entities[k]=obj
                add([obj])

    async def reconcile(self,cfg,commands):
        self.cfg,self.commands=cfg,commands
        for k,obj in list(self.entities.items()):
            if k not in commands:
                await obj.async_remove()
                del self.entities[k]
            else:
                obj._attr_name=cfg[k]["name"]
                if hasattr(obj,'watch'): obj.watch()
                obj.async_write_ha_state()
        self.add()
        for _ in range(50):
            if all(self.hass.states.get(k) and self.entities[k].entity_id==k for k in commands):
                return
            await asyncio.sleep(.1)
        raise ValueError("No se pudo registrar el comando")

    def google(self):
        return next(e.runtime_data for e in self.hass.config_entries.async_entries(GOOGLE)
                    if getattr(e,"runtime_data",None))

    async def handle(self,msg,context):
        from homeassistant.components.google_assistant.helpers import async_get_entities
        from homeassistant.components.google_assistant import ENTITY_SCHEMA
        h=self.hass
        raw=await h.async_add_executor_job(self.path.read_bytes)
        head,cfg,commands=parse(raw)
        rev=hashlib.sha256(raw).hexdigest()
        g=self.google()
        op=msg["op"]
        p=msg.get("payload",{})
        if op=="sync":
            await h.services.async_call(GOOGLE,"request_sync",{},blocking=True,context=context)
            return
        check(commands==self.commands,"Secuencias modificadas externamente. Reinicia Home Assistant.")
        reg=er.async_get(h)
        supported={e.entity_id for e in async_get_entities(h,g)}
        if op=="get":
            aux=[k for k in supported if (r:=reg.async_get(k)) and (r.entity_category or r.hidden_by)]
            return dict(rev=rev,cfg=cfg,commands=commands,aux=aux,
                        supported={k:bool(g.should_expose(k)) for k in supported},
                        local=getattr(g,"is_local_connected",None),sdk=getattr(g,"is_local_sdk_active",None))
        check(p["rev"]==rev,"Cambios en otra sesión. Actualiza antes de guardar.")
        k=p["id"]
        if op=="test":
            check(p["confirm"] is True)
            await execute(h,p["steps"],p["group"],p["off"],context)
            return
        if op=="delete":
            check(k in commands and p["confirm"] is True)
            del commands[k],cfg[k]
        else:
            check(op=="save")
            fresh=not k
            if fresh:
                k=("switch" if p["group"] else "button")+".danieta_voz_"+uuid.uuid4().hex[:16]
                check(not h.states.get(k) and not reg.async_get(k) and k not in cfg)
            else:
                check(k in supported or k in commands)
            v=p["config"]
            check(set(v)<= {"name","aliases","room","expose"})
            if v:
                check(type(v["expose"])==bool)
                aliases=v.get("aliases",[])
                check(isinstance(aliases,list) and len(aliases)<=15)
                for s in [v.get("name","-"),v.get("room","-"),*aliases]:
                    check(isinstance(s,str) and s.strip() and s.isprintable() and len(s)<=100)
                ENTITY_SCHEMA(v)
                cfg[k]=v
            else:
                cfg.pop(k,None)
            if fresh or k in commands:
                check(v.get("name"),"Indica un nombre")
                group=k.startswith("switch.")
                steps=p["steps"]
                actions(h,steps,group)
                if group:
                    actions(h,steps,True,True)
                    members={a["id"] for a in steps}
                    for st in h.states.async_all():
                        ids=st.attributes.get("entity_id")
                        check(not isinstance(ids,(tuple,list)) or set(ids)!=members,"Ya existe ese grupo en Home Assistant")
                    check(not any(j!=k and j.startswith("switch.") and {a["id"] for a in seq}==members for j,seq in commands.items()),"Grupo duplicado")
                for j in supported-{k}:
                    if g.should_expose(j):
                        check(v["name"].casefold()!=cfg.get(j,{}).get("name",h.states.get(j).name).casefold(),"Ya existe ese nombre en Google Home")
                commands[k]=steps
        new=encode(head,cfg,commands)
        oldcfg,oldcommands=self.cfg,self.commands
        self.changing=True
        async def reload_google(expected):
            await h.services.async_call(GOOGLE,"reload",{},blocking=True,context=context)
            check(self.google().entity_config=={i:ENTITY_SCHEMA(x) for i,x in expected.items()},"Google no aplicó la configuración")
        try:
            await h.async_add_executor_job(replace,self.path,raw,new)
            try:
                await self.reconcile(cfg,commands)
                await reload_google(cfg)
            except BaseException:
                await h.async_add_executor_job(replace,self.path,new,raw,False)
                await self.reconcile(parse(raw)[1],oldcommands)
                await reload_google(parse(raw)[1])
                raise ValueError("Falló la aplicación. Se restauró la versión anterior.")
        finally:
            self.changing=False

@ws.websocket_command({vol.Required("type"):DOMAIN+"/voice",vol.Required("op"):str,vol.Optional("payload"):dict})
@ws.require_admin
@ws.async_response
async def api(hass,connection,msg):
    m=hass.data[DOMAIN].voice
    try:
        async with m.lock:
            result=await m.handle(msg,connection.context(msg))
        connection.send_result(msg["id"],result)
    except Exception as exc:
        reason=str(exc) if type(exc)==ValueError and exc.__traceback__ and exc.__traceback__.tb_next and str(exc).startswith(("Selecciona","Datos","No se","Ya existe","Grupo","Cambios","Falló","Indica","Temperatura","Porcentaje","Revisa","Acción","Secuencias","El archivo")) else type(exc).__name__+" · Revisa Google Home y actualiza la pestaña."
        connection.send_error(msg["id"],"voice_error",reason)

async def setup(rt,config):
    h=rt.hass
    m=rt.voice=Manager(h)
    _,m.cfg,m.commands=parse(await h.async_add_executor_job(m.path.read_bytes))
    ws.async_register_command(h,api)
    for d in ("button","switch"):
        h.async_create_task(discovery.async_load_platform(h,d,DOMAIN,{},config))

