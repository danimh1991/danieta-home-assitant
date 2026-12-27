"""Numeric references to native Home Assistant helpers; never use stale fallback values."""
import math
import re
from copy import deepcopy

LIMITS={'brightness':(0,100,'%'),'set_percentage':(0,100,'%'),'set_position':(0,100,'%'),
        'set_temperature':(5,40,'°C'),'color_temp':(1000,12000,'K'),'wait':(1,86400,'s')}

def reference(value):
    if not isinstance(value,str) or not re.fullmatch(r'input_number\.[a-z0-9_]+',value):
        raise ValueError('Selecciona un parámetro numérico (input_number)')
    return value

def resolve_action(hass,action):
    a=deepcopy(action)
    is_wait=a['type']=='wait'
    params=a if is_wait else a.get('params',{})
    key='seconds_entity' if is_wait else 'value_entity'
    if key not in params:return a
    kind='wait' if is_wait else a['operation']
    if kind not in LIMITS: raise ValueError('Operación no compatible con parámetros')
    lo,hi,unit=LIMITS[kind]
    eid=reference(params[key]); state=hass.states.get(eid)
    if state is None or state.attributes.get('unit_of_measurement')!=unit:
        raise ValueError(f'{eid}: unidad requerida {unit}')
    try: value=float(state.state)
    except (ValueError,TypeError): raise ValueError(f'{eid}: parámetro no disponible') from None
    if not math.isfinite(value) or not lo<=value<=hi: raise ValueError(f'{eid}: valor fuera de {lo}–{hi} {unit}')
    if kind in ('set_position','set_percentage','brightness'): value=int(math.floor(value+0.5))
    params.pop(key); params['seconds' if is_wait else 'value']=value
    return a
