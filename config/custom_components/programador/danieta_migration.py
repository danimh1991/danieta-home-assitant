"""Conservative, idempotent migration of the known extractor automation."""
from datetime import datetime, timezone

RAW='cover.bano_pasillo_extractor_bano_cortina'
VIRTUAL='cover.extractor_bano'
AUTOMATION='d190f6990bbb484aad0e92377191d1f2'
KEY='danieta_config_extractor_v1'

def migrate(data):
    if data.get(KEY): return False
    if any(x.get('automation_id')==AUTOMATION for x in data.get('executions',[])):
        return False  # never reinterpret a persisted, already running command
    for a in data.get('automations',[]):
        if a.get('id')!=AUTOMATION: continue
        actions=a.get('actions',[])
        if len(actions)!=3 or actions[1].get('type')!='wait': continue
        first,last=actions[0],actions[2]
        if not all(x.get('type')=='cover' and x.get('operation')=='set_position' and x.get('target')=={'mode':'entities','entity_ids':[RAW]} and not x.get('save_before') for x in (first,last)):
            continue
        if (first.get('params',{}).get('value'),last.get('params',{}).get('value')) not in ((52,25),(48,75)): continue
        if any(set(x.get('params',{})) != {'value'} for x in (first,last)): continue
        for x,value in ((first,100),(last,0)):
            x['target']['entity_ids']=[VIRTUAL]; x['params']={'value':value}
        # Preserve any independently edited duration; link the original 10 min only.
        if actions[1].get('seconds')==600 and 'seconds_entity' not in actions[1]:
            actions[1].pop('seconds'); actions[1]['seconds_entity']='input_number.danieta_ventilacion_segundos'
        if a.get('description') in (None,'','Ventilación cada dos horas. Apertura al 52% durante 10 minutos y retorno al 25%.'): a['description']='Ventilación periódica calibrada.'
        a['updated_at']=datetime.now(timezone.utc).isoformat()
        a['next_run']=None  # no catch-up command immediately on installation
        # Only update the exact old descriptions, not user-defined descriptions or any temperature value.
        descriptions={
            'a5253d52f08143dfb50cb54d575c1afc':('Enciende los termostatos del suelo radiante y establece 22 °C','Enciende los termostatos incluidos y usa la consigna de encendido configurada.'),
            'b83caddc66df4774aa6b6ac235a2644f':('Reduce la temperatura objetivo del suelo radiante a 8 °C','Usa la consigna de apagado configurada para los termostatos incluidos.')}
        for other in data.get('automations',[]):
            spec=descriptions.get(other.get('id'))
            if spec and other.get('description')==spec[0]: other['description']=spec[1]
        data[KEY]=True
        return True
    return False
