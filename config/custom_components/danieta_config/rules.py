"""Reglas sin dependencias de Home Assistant. El esquema también genera los formularios."""
import re
import math
from copy import deepcopy

VERSION=3
SCHEMA={}
def section(key,title,fields):
    rows=[]
    for line in fields.strip().splitlines():
        name,label,kind,*default=line.split('|')
        val=default[0] if default else None
        if kind.startswith('#') and val is not None: val=float(val)
        if kind=='bool': val=False
        if kind.startswith('+'): val=[]
        rows.append(dict(key=name,label=label,type=kind,default=val))
    SCHEMA[key]=dict(title=title,fields=rows)

section('sensors','Calibrar sensor',"""
source|Sensor original|@sensor
factor|Multiplicador|#0.001:100|1
offset|Corrección aditiva|#-10000:10000|0
low|Mínimo válido corregido|#-1000000:1000000
high|Máximo válido corregido|#-1000000:1000000
""")
section('roles','Asignar función',"""
entity|Entidad del área nativa|@*
role|Función|=Principal,Secundario,Temperatura,Humedad,Válvula,Iluminación,Toldo,Persiana,Ventilación
""")
section('alerts','Crear aviso',"""
kind|Plantilla|=Desviación,Temperatura,Humedad,Batería,No disponible,Fuera de rango,Consumo,Válvula,Personalizada
entity|Dispositivo · entidad|@*
attr|Atributo (vacío usa estado)|attr
other|Comparar con|@*?
other_attr|Atributo de comparación|attr
low|Avisar por debajo de|#-1000000000:1000000000
high|Avisar por encima de|#-1000000000:1000000000
minutes|Persistencia en min|#0:43200|5
recipients|Destinatarios|+notify
enabled|Activar aviso|bool
advanced|Horario y recuperación|details
start|Desde|time|00:00
end|Hasta (igual indica todo el día)|time|00:00
repeat|Repetir tras min (0 solo una vez)|#0:43200|0
recovery|Notificar recuperación|bool
""")
def require(ok,msg):
    if not ok: raise ValueError(msg)

def numeric(value):
    try:
        n=float(value)
        return n if math.isfinite(n) else None
    except (TypeError,ValueError,OverflowError): return None

def inside(a,b,t):
    return a<=t<b if a<b else t>=a or t<b

def check_field(kind,v,label):
    error='Revisa '+label
    if kind=='details':return
    if kind=='bool':require(type(v) is bool,error)
    elif kind.startswith('#'):
        if v is None and label.startswith(('Mínimo','Máximo','Avisar')): return
        a,b=map(float,kind[1:].split(':'))
        require(type(v) in (float,int) and numeric(v)!=None and a<=v<=b,error)
    elif kind.startswith('='):require(v in kind[1:].split(','),error)
    elif kind.startswith('+'):
        require(isinstance(v,list) and len(v)<=150 and all(isinstance(s,str) for s in v) and len(set(v))==len(v),error)
        for s in v:
            if kind=='+notify':require(re.fullmatch(r'(?:persistent|notify\.[a-z0-9_]+|service\.[a-z0-9_]+)',s),error)
            elif kind in ('+program','+mode'):require(re.fullmatch('[a-zA-Z0-9_-]{1,80}',s),error)
            else:check_field('@'+kind[1:],s,label)
    elif kind.startswith('@'):
        if not v and kind.endswith('?') and v in (None,''):return
        domains=kind[1:].rstrip('?').split(',')
        require(isinstance(v,str) and re.fullmatch(r'[a-z_]+\.[a-z0-9_]+',v) and ('*' in domains or v.split('.')[0] in domains),error)
    elif kind=='time':require(isinstance(v,str) and re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d',v),error)
    elif kind=='attr':require(v is None or isinstance(v,str) and re.fullmatch('[a-zA-Z0-9_-]{0,80}',v),error)
    else: raise ValueError(error)

def validate(doc):
    doc=upgrade(doc)
    require(isinstance(doc,dict) and type(doc.get('version')) is int and doc.get('version') in range(2,VERSION+1),'Versión incompatible')
    require(set(doc)<=set(SCHEMA)|{'version'},'Sección desconocida')
    out={'version':VERSION}
    ids=set()
    for key,spec in SCHEMA.items():
        rows=doc.get(key,[])
        require(isinstance(rows,list) and len(rows)<=150,'Máximo 150 entradas por sección')
        out[key]=[]
        for raw in rows:
            require(isinstance(raw,dict) and set(raw)<={'id','name'}|{f['key'] for f in spec['fields']},'Campos desconocidos')
            r=deepcopy(raw)
            i=r.get('id')
            require(isinstance(i,str) and re.fullmatch('[a-z][a-z0-9_]{0,49}',i) and not i.endswith('_') and '__' not in i and i not in ids,'ID inválido o repetido')
            ids.add(i)
            require(isinstance(r.get('name'),str) and 0<len(r['name'].strip())<=80,'Nombre obligatorio')
            for f in spec['fields']:
                if f['type']=='details':continue
                check_field(f['type'],r.setdefault(f['key'],deepcopy(f['default'])),f['label'])
            if key in ('alerts','sensors'):
                a,b=r['low'],r['high']
                require(a is None or b is None or a<b,'El mínimo debe ser inferior al máximo')
            if key=='alerts':
                require(r['recipients'] or not r['enabled'],'Faltan destinatarios')
                if r['kind']=='Desviación':require(r['other'] and b is not None and b>=0 and a is None,'Selecciona referencia y solo máximo de desviación absoluta')
                if r['kind'] not in ('No disponible','Fuera de rango','Válvula'):require(a!=None or b!=None,'Falta umbral')
                else:require(not r['other'] and not r['attr'] and a is None and b is None,'La plantilla usa directamente el estado o fuera de rango')
                require(not r['other_attr'] or r['other'],'Falta segunda entidad')
            out[key].append(r)
    virtual={'sensor.danieta_'+r['id'] for r in out['sensors']}
    require(not any(r['source'] in virtual for r in out['sensors']),'No encadenes calibraciones')
    roles=[(r['entity'],r['role']) for r in out['roles']]
    require(len(roles)==len(set(roles)),'Función duplicada')
    if VERSION>=3:validate_home(out)
    return out

def calibrated(r,x):
    n=numeric(x)
    if n is None:return None
    return numeric(round(n*r['factor']+r['offset'],6))

def outside(r,n):
    return (r['low'] is not None and n<r['low']) or (r['high'] is not None and n>r['high'])

def evaluate(r,get):
    s=get(r['entity'])
    missing=lambda x: not x or x.state in ('unknown','unavailable')
    if r['kind']=='No disponible':return missing(s)
    if missing(s):return None
    if r['kind']=='Fuera de rango':
        flag=s.attributes.get('out_of_range')
        return flag if type(flag) is bool else None
    if r['kind']=='Válvula':
        if s.state in ('open','opening','on'):return True
        if s.state in ('closed','closing','off'):return False
        return None
    def read(s,k):return numeric(s.attributes.get(k) if k else s.state)
    n=read(s,r['attr'])
    if n is None:return None
    if r['other']:
        t=get(r['other'])
        if missing(t):return None
        if not r['attr'] and not r['other_attr'] and s.attributes.get('unit_of_measurement')!=t.attributes.get('unit_of_measurement'):return None
        m=read(t,r['other_attr'])
        if m is None:return None
        n-=m
        if r['kind']=='Desviación':n=abs(n)
    return outside(r,n)

def transition(r,x,bad,now,clock,log):
    """Emitir solo tras persistencia. El llamante confirma cada entrega."""
    if bad is None:
        if not x.get('active'): x.pop('since',None)
        return
    if bad:
        x.pop('recover',None)
        if now-x.setdefault('since',now)<r['minutes']*60:return
        if not x.get('active'):
            log('Incidencia')
            x.update(active=True,sent=[])
    else:
        x.pop('since',None)
        if x.pop('active',False):
            log('Recuperación')
            if x.get('sent') and r['recovery']:x['recover']=x['sent']
            x.pop('last',None)
            x['sent']=[]
    if now<x.get('mute',0) or not inside(r['start'],r['end'],clock):return
    if x.get('recover'):return 'Normalidad',x['recover'][:]
    if not bad:return
    if 'last' in x:
        if not r['repeat'] or now-x['last']<60*r['repeat']:return
        x.pop('last')
        x['sent']=[]
    return 'Aviso',[d for d in r['recipients'] if d not in x['sent']]


section('policy','Prioridad y pausa manual',"""
entity|Dispositivo|@*
minutes|Pausa manual en minutos|#1:10080|60
programs|Programaciones que ceden al control manual|+program
enabled|Aplicar prioridad|bool
advanced|Excepciones y prioridades|details
comfort|Programaciones de confort|+program
protect|Programaciones de protección (prioridad máxima)|+program
""")
section('solar','Protección solar',"""
target|Toldo o persiana|@cover
inside|Temperatura interior °C|@sensor
outside|Temperatura exterior °C|@sensor
indoor|Interior mínimo °C|#0:50|25
outdoor|Exterior mínimo °C|#0:60|23
bearing|Fachada en grados (oeste 270)|#0:359|270
position|Posición objetivo en % de apertura|#0:100|30
enabled|Activar movimientos automáticos|bool
advanced|Sol, temporada y meteo|details
arc|Semiancho de exposición °|#1:180|60
altitude|Elevación mínima °|#0:90|15
season|Temporada|=Verano,Invierno,Todo el año|Verano
start|Desde|time|14:00
end|Hasta|time|21:00
weather|Meteorología opcional (solo soleado o parcialmente nuboso)|@weather?
block|Bloqueo adicional (solo permite en off)|@binary_sensor?
cooldown|Minutos entre intentos|#5:1440|60
""")
section('modes','Modos de vivienda',"""
allow|Permitir solo estos programas (vacío permite todos)|+program
deny|Suspender programas|+program
excepted|Dispositivos exceptuados|+*
scenes|Escenas al entrar|+scene
restore|Restaurar valores al salir si siguen sin cambios|bool
advanced|Compatibilidad|details
compatible|Permitir junto a (acuerdo mutuo)|+mode
""")
section('actions','Estados en cada modo',"""
modes|Aplicar en los modos|+mode
target|Dispositivo|@climate,light,switch,fan,cover
operation|Orden|=Encender,Apagar,Consigna,Posición
value|Temperatura °C o apertura %|#0:100|21
""")
section('contract','Presupuesto y potencia',"""
fixed|Costes fijos mensuales €|#0:100000|0
power|Potencia contratada kW|#0.01:1000|4.6
budget|Presupuesto mensual €|#0.01:1000000|80
limit|Límite mensual kWh|#0.01:1000000|300
meter|Potencia instantánea opcional en W o kW|@sensor?
""")
section('rates','Franjas eléctricas',"""
start|Desde|time|00:00
end|Hasta|time|08:00
days|Días|=Todos,Lunes a viernes,Sábado y domingo|Todos
price|Precio €/kWh|#0:100|0.12
enabled|Aplicar franja|bool
""")
def upgrade(doc):
    if isinstance(doc,dict) and doc.get('version')==2:
        doc=deepcopy(doc)
        doc.setdefault('modes',[dict(id=i,name=n) for i,n in [('noche','Noche'),('ausencia','Ausencia'),('invitados','Invitados'),('mantenimiento','Mantenimiento')]])
    return doc

def rate_matches(r,clock,weekday):
    day=r['days']
    return r['enabled'] and (day=='Todos' or (day=='Lunes a viernes')==(weekday<5)) and inside(r['start'],r['end'],clock)

def validate_home(doc):
    require(len(doc['contract'])<=1,'Edita el contrato existente')
    modes={r['id'] for r in doc['modes']}
    require(not any(m['name'].strip().casefold() in ('vacaciones','normal') for m in doc['modes']),'Modo reservado')
    for key,field in [('policy','entity'),('solar','target')]:
        ids=[r[field] for r in doc[key]]
        require(len(set(ids))==len(ids),'Edita la regla existente del dispositivo')
    for p in doc['policy']:
        require(not set(p['protect']) & set(p['programs']+p['comfort']),'Una protección no puede ceder al confort')
    for r in doc['solar']:
        require(r['position'].is_integer() if isinstance(r['position'],float) else True,'Posición entera')
        if r['enabled']:require(any(p['enabled'] and p['entity']==r['target'] for p in doc['policy']),'Configura antes la pausa manual del toldo')
    for m in doc['modes']:
        require(not set(m['allow'])&set(m['deny']) and set(m['compatible'])<=modes and m['id'] not in m['compatible'],'Revisa programas y compatibilidad')
    assigned=set()
    for r in doc['actions']:
        require(r['modes'] and set(r['modes'])<=modes,'Selecciona un modo existente')
        domain=r['target'].split('.')[0]
        op=r['operation']
        require((domain=='climate' and op=='Consigna' and 5<=r['value']<=40) or (domain=='cover' and op=='Posición' and int(r['value'])==r['value']) or (domain in ('fan','light','switch') and op in ('Encender','Apagar')),'Orden incompatible')
        for i in r['modes']:
            require((i,r['target']) not in assigned,'Dos estados para un dispositivo en el mismo modo')
            assigned.add((i,r['target']))
    rates=[r for r in doc['rates'] if r['enabled']]
    for day in (0,6):
        for clock in {r['start'] for r in rates}|{'00:00'}:
            require(sum(rate_matches(r,clock,day) for r in rates)<=1,'Franjas superpuestas')

def solar_ok(r,get,clock):
    def read(e,attr=None):
        s=get(e)
        if not s or s.state in ('unknown','unavailable'):return None
        return s.attributes.get(attr) if attr else s.state
    if not r['enabled'] or not inside(r['start'],r['end'],clock):return False
    if r['season']!='Todo el año' and read('input_select.modo_climatizacion')!=r['season']:return False
    if r['weather'] and read(r['weather']) not in ('sunny','partlycloudy'):return False
    if r['block'] and read(r['block'])!='off':return False
    for k,t in [('inside','indoor'),('outside','outdoor')]:
        n=numeric(read(r[k]))
        if n is None or n<r[t] or read(r[k],'unit_of_measurement')!='°C':return False
    az=numeric(read('sun.sun','azimuth'))
    el=numeric(read('sun.sun','elevation'))
    return az is not None and el is not None and el>=r['altitude'] and abs((az-r['bearing']+180)%360-180)<=r['arc']

def account(book,month,kwh,price):
    if book.get('month')!=month:
        book.clear()
        book.update(month=month,variable=0,partial=kwh!=0)
    if kwh is None or price is None or kwh<0:
        book['partial']=True
        return
    if 'last' in book:
        delta=kwh-book['last']
        if delta<0:book['partial']=True
        else:book['variable']+=delta*price
    book['last']=kwh
    book['price']=price
    return book['variable']

