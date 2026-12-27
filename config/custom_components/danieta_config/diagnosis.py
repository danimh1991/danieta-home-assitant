from pathlib import Path
import json,re
from homeassistant.helpers import entity_registry as er,area_registry as ar

PAT=re.compile(r'(?<![\w.])(?:sensor|binary_sensor|automation|light|switch|cover|climate|input_number|input_select|input_boolean|scene|script|fan|valve|weather|sun|notify|button|person|media_player)\.[a-z0-9_]+\b')
def files(root):
    root=Path(root)
    sources={}
    versions={}
    errors=[]
    for p in (root/'custom_components').glob('*/manifest.json'):
        try:
            j=json.loads(p.read_text('utf8'))
            versions[p.parent.name]=[j.get('version','?'),j.get('iot_class','indeterminado')]
        except Exception:errors.append(str(p.relative_to(root)))
    for folder in (root,root/'packages',root/'dashboards'):
        for p in folder.glob('*.yaml'):
            if p.name=='secrets.yaml' or p.is_symlink():continue
            try:
                for i,line in enumerate(p.read_text('utf8').splitlines(),1):
                    if line.lstrip().startswith('#'):continue
                    for e in PAT.findall(line):
                        sources.setdefault(e,[]).append(f'{p.relative_to(root)} · {i}')
            except Exception:errors.append(str(p.relative_to(root)))
    return sources,versions,errors

def areas(hass):
    names={a.id:a.name for a in ar.async_get(hass).async_list_areas()}
    return {e.entity_id:names.get(er.async_get_effective_area_id(hass,e)) for e in er.async_get(hass).entities.values() if not e.disabled_by}

async def report(engine):
    h=engine.hass
    deps,versions,errors=await h.async_add_executor_job(files,h.config.path())
    def index(label,obj):
        for e in set(PAT.findall(json.dumps(obj,default=str))):deps.setdefault(e,[]).append(label)
    for k,rows in engine.doc.items():
        if isinstance(rows,list):
            for r in rows:index(k+' · '+r['name'],r)
    log=getattr(h.data.get('system_log'),'records',None)
    if hasattr(log,'to_list'):
        for item in log.to_list():
            name=item.get('name','')
            if any(k in name for k in ('automation','programador','danieta_config','script.')):
                errors.append(f"{item.get('level')} · {name} × {item.get('count',1)} · ver Registro de HA")
    for group in engine.rt.public()['groups']:
        index('Grupo · '+group['name'],group['members'])
    m=engine.manager
    if m:
        data=m.store.data
        for a in data['automations']:
            index('Programador · '+a['name'],a)
            from custom_components.programador.parameters import resolve_action
            for action in a['actions']:
                try:
                    resolve_action(h,action)
                    if action.get('target',{}).get('mode')=='group':
                        index('Grupo en Programador · '+a['name'],m.inventory.resolve(action['type'],action['target'],runtime=True))
                except (ValueError,KeyError) as err:errors.append(a['name']+' · '+str(err))
        index('Vacaciones',data.get('vacation',{}).get('config'))
        for x in data.get('history',[])[:100]:
            if x.get('status') in ('error','partial','failed'):errors.append('Programador · '+str(x.get('automation_id'))+' '+str(x.get('status')))
    else:errors.append('Programador no cargado')
    for c in engine.rt.data['covers']:index('Calibración · '+c['name'],c)
    reg=er.async_get(h)
    origins={}
    names={}
    for e in reg.entities.values():
        if e.disabled_by:continue
        origin=versions.get(e.platform,[None,{'tuya':'cloud','tuya_local':'local','localtuya':'local'}.get(e.platform,'?')])[1]
        origins[e.entity_id]=f'{e.platform} · {origin}'
        if e.device_id:deps.setdefault(e.entity_id,[]).append('Dispositivo '+e.device_id)
    for s in h.states.async_all():
        name=s.attributes.get('friendly_name',s.entity_id).casefold()
        names.setdefault((s.domain,re.sub(r'[_ ]\d+$','',name)),[]).append(s.entity_id)
        if s.state in ('unknown','unavailable'):errors.append(s.entity_id+' · '+s.state)
        if s.attributes.get('out_of_range'):errors.append(s.entity_id+' fuera de rango')
        if s.domain=='input_number':
            try:
                if not float(s.attributes['min'])<=float(s.state)<=float(s.attributes['max']):raise ValueError()
            except (TypeError,KeyError,ValueError):errors.append(s.entity_id+' parámetro inválido')
    for ids in names.values():
        if len(ids)>1:errors.append('Posible duplicado · '+', '.join(ids))
    for e in deps:
        if not h.states.get(e) and not reg.async_get(e) and not h.services.has_service(*e.split('.',1)):errors.append('Referencia sin resolver · '+e)
    for r in engine.doc['sensors']:
        s=h.states.get(engine.eid(r))
        if not s or s.state in ('unknown','unavailable'):errors.append('Revisar calibración · '+r['name'])
    return dict(deps=deps,versions=versions,errors=errors,origins=origins)

