// Los identificadores de servicio no se migran. Se agrupan únicamente pares verificados.
const usoDanieta=(()=>{
  const lights={"light.salon_lampara": "switch.salon_lampara_enchufe", "light.salon_lamparita": "switch.salon_lamparita_enchufe", "light.comedor": "switch.comedor_comedor_interruptor_1", "light.cocina_1": "switch.cocina_zona_cocina_interruptor_1", "light.cocina_2": "switch.cocina_zona_cocina_interruptor_2", "light.terraza": "switch.terraza_terraza_interruptor_1", "light.bano_pasillo_1": "switch.bano_pasillo_bano_pasillo_interruptor_1", "light.bano_pasillo_2": "switch.bano_pasillo_bano_pasillo_interruptor_2", "light.bano_habitacion_espejo": "switch.bano_habitacion_espejo_bano_interruptor_1"}, names={"switch.salon_lampara_enchufe": "L\u00e1mpara", "switch.salon_lamparita_enchufe": "Lamparita", "switch.comedor_comedor_interruptor_1": "Comedor", "switch.cocina_zona_cocina_interruptor_1": "Cocina 1", "switch.cocina_zona_cocina_interruptor_2": "Cocina 2", "switch.terraza_terraza_interruptor_1": "Terraza", "switch.bano_pasillo_bano_pasillo_interruptor_1": "Ba\u00f1o pasillo 1", "switch.bano_pasillo_bano_pasillo_interruptor_2": "Ba\u00f1o pasillo 2", "switch.bano_habitacion_espejo_bano_interruptor_1": "Espejo"};
  const old=new Set(['light.salon_lampara_enchufe','light.salon_lampara_enchufe_2',
    'switch.salon_lampara_enchufe_cloud','switch.salon_lamparita_enchufe_cloud']);
  const paired={...lights,'switch.comedor_comedor':lights['light.comedor'],
    'cover.bano_pasillo_extractor_bano_cortina':'cover.extractor_bano'};
  for(const name of ['lampara','lamparita']){
    for(const key of ['potencia','tension','intensidad_de_corriente']){
      const base='sensor.salon_'+name+'_'+key;
      paired[base+'_2']=base;
    }
  }
  const key=id=>paired[id]||id;
  const lamp=id=>names[key(id)];
  const group='light.salon_lamparas';
  function display(ids,states,excluded=[],automatic=false){
    const omit=new Set(excluded.map(key)), result=new Map();
    for(const id of ids){
      if(typeof id!=='string'||old.has(id)||omit.has(key(id)))continue;
      if(automatic&&(id===group||/^switch\.bicho_|^scene\.bano_pasillo_extractor(?:_10|_30|_cerrar)?$|_(bloqueo_infantil|proteccion_contra_las_heladas)$/.test(id)))continue;
      const k=key(id);
      if(id==='cover.bano_pasillo_extractor_bano_cortina'&&!states[k])continue;
      const native=states[k];
      const chosen=native?k:id;
      if(!result.has(k)||id===k)result.set(k,chosen);
    }
    return [...result.values()];
  }
  function choices(rows,selected=[],excludeSelected=false){
    const fixed=new Set(selected), taken=new Set(selected.map(key)), ids=new Set(rows.map(r=>r.entity_id));
    return rows.filter(({entity_id:id})=>{
      if(fixed.has(id))return !excludeSelected;
      if(old.has(id)||taken.has(key(id))||id===group)return false;
      return id===key(id)||!ids.has(key(id));
    }).map(r=>lamp(r.entity_id)?{...r,name:lamp(r.entity_id)}:r);
  }
  return {key,lamp,display,choices};
})();

const connectionProblem=e=>{
 const m=typeof e==='string'?e:e?.message??e?.error?.message;
 return typeof m==='string' && m && !m.includes('[object Object]') ? m : 'No se recibió una respuesta válida de Home Assistant. Comprueba la conexión.';
};
const offline=h=>!h||h.connected===false||h.connection?.connected===false||navigator.onLine===false;
function networkStatus(card,h){
 const conn=h?.connection;
 if(card.watch!==conn){
  card.unwatch?.();
  card.watch=conn;
  const lost=()=>setOffline(card,true), ready=()=>setOffline(card,offline(card._hass));
  conn?.addEventListener?.('disconnected',lost);
  conn?.addEventListener?.('ready',ready);
  window.addEventListener('offline',lost);
  window.addEventListener('online',ready);
  card.unwatch=()=>{
   conn?.removeEventListener?.('disconnected',lost);conn?.removeEventListener?.('ready',ready);
   window.removeEventListener('offline',lost);window.removeEventListener('online',ready);
   card.watch=null;
  };
 }
 if(h)setOffline(card,offline(h));
}
function setOffline(card,down){
 if(Boolean(card.down)===down)return;
 card.down=down;
 if(down){card.stale=true;card.generation=(card.generation||0)+1;card.lostAt=new Date().toLocaleTimeString('es-ES')}
 showConnection(card);
 if(!down)refreshConnection(card);
}
function showConnection(card){
 let bar=card.shadowRoot.querySelector('#connection-alert');
 if(!bar){
  bar=document.createElement('div');bar.id='connection-alert';bar.setAttribute('role','status');
  bar.style.cssText='padding:12px;background:#fff0cd;color:#523605;border-radius:10px;margin-bottom:8px';
  card.shadowRoot.prepend(bar);
 }
 bar.hidden=!card.stale;
 bar.textContent=card.down?'Sin conexión desde '+card.lostAt+' · Datos anteriores. Órdenes bloqueadas.':'Comprobando el estado de Home Assistant…';
 if(card.lastRead&&card.stale)bar.textContent+=' Última lectura '+card.lastRead+'.';
 if(card.stale&&!card.down&&!card.checking){
  bar.textContent='No se pudo confirmar la lectura. Se conserva el borrador. ';
  const b=document.createElement('button');b.textContent='Reintentar lectura';b.onclick=()=>refreshConnection(card);bar.append(b);
 }
 for(const element of card.shadowRoot.children)if(element!==bar&&element.tagName!=='STYLE')element.inert=Boolean(card.stale);
}
async function refreshConnection(card){
 if(card.down||!card.stale||card.checking||!card.isConnected)return;
 const generation=card.generation;
 card.checking=true;showConnection(card);
 try{
  const fresh=await card._hass.callWS({type:card.readType});
  if(card.down||generation!==card.generation)return;
  card.stale=false;card.lastRead=new Date().toLocaleTimeString('es-ES');
  if(card.readType==='programador/list'){
   if(!card.dirty&&!card.sending)await card.load();
   else if(card.data&&(fresh.vacation.periods_supported?fresh.vacation.revision!==card.head?.revision:JSON.stringify(fresh.vacation.config)!==JSON.stringify(card.data.vacation.config))){
    card.changed=true;
    card.error='El plan ha cambiado. Revisa los datos antes de descartar el borrador y actualizar.';
    const note=document.createElement('p');note.textContent=card.error;
    card.shadowRoot.querySelector('ha-card')?.prepend(note);
   }
  }else if(!card.data&&!card.loading)await card.load();
  else if(card.data){card.updateLive();card.notice='Conexión recuperada. Revisa los cambios pendientes.';card.setStatus()}
 }catch(e){card.stale=true}
 finally{card.checking=false;showConnection(card);if(generation!==card.generation&&!card.down)refreshConnection(card)}
}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const local=v=>{if(!v)return '';const d=new Date(v);return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)};
const phaseNames={inactive:'Inactivo',scheduled:'Programado',active:'Vacaciones activas',preparing:'Preparando regreso',returning:'Recuperando funcionamiento normal'};
const options=(items,value)=>items.map(([v,l])=>`<option value="${esc(v)}" ${String(v)===String(value)?'selected':''}>${esc(l)}</option>`).join('');
class VacationCard extends HTMLElement{
 constructor(){super();this.attachShadow({mode:'open'});this.dirty=false;this.error='';}
 setConfig(c){this.config=c;}
 set hass(h){this._hass=h;this.readType='programador/list';networkStatus(this,h);if(!this.data&&!this.loading)this.load();}
 getCardSize(){return this.config?.compact?3:10;}
 connectedCallback(){networkStatus(this,this._hass);watchVisible(this,()=>{if(!this.dirty)this.load()})}
 disconnectedCallback(){this.unwatch?.();this.stopWatch?.()}
 async load(){if(!this._hass||this.loading||this.stale||offline(this._hass)||this.sending)return;const generation=this.generation;this.loading=true;try{const [d,i]=await Promise.all([this._hass.callWS({type:'programador/list'}),this.config?.compact?{entities:[]}:this._hass.callWS({type:'programador/inventory'})]);if(this.dirty||this.stale||generation!==this.generation||this.sending)return;this.lastRead=new Date().toLocaleTimeString('es-ES');this.changed=false;this.data=d;this.inv=i.entities;if(d.vacation.periods_supported){this.selectPeriod(d.vacation,this.config.compact?null:this.period)}else{const c=d.vacation?.config||{};this.draft={name:'Vacaciones',start:new Date().toISOString(),end:new Date(Date.now()+86400000*7).toISOString(),lead:6,climate:true,lights_off:false,devices:[],suspended:[],categories:[],...structuredClone(c),...(d.vacation.climate_split?{climate_off:c.climate_off??c.climate??true,climate_on:c.climate_on??c.climate??true}:{}),roomba:{pause:false,regular:'',arrival:'',days:3,hour:'12:00',hours:3,...c.roomba}};}this.error='';}catch(e){this.error=connectionProblem(e)}finally{this.loading=false;if(!this.dirty)this.render()}}
 selectPeriod(head, id, draft){
   this.head=head;
   const plans=head.phase==='inactive'?[]:[{id:head.period_id,config:head.config,phase:head.phase}];
   this.plans=plans.concat((head.upcoming||[]).map(p=>({...p,phase:'scheduled'})));
   const selected=this.plans.find(p=>p.id===id)||this.plans[0];
   this.period=draft||!selected?'new':selected.id;
   const c=draft||selected?.config||{};
   this.data.vacation=this.period===head.period_id?head:{
     periods_supported:true,revision:head.revision,roomba_supported:head.roomba_supported,
     roomba_first_supported:head.roomba_first_supported,climate_split:head.climate_split,
     config:c,phase:this.period==='new'?'inactive':'scheduled',issues:{},done:{}
   };
   const d=this.data;
   this.draft={name:'Vacaciones',start:new Date().toISOString(),end:new Date(Date.now()+86400000*7).toISOString(),lead:6,climate:true,lights_off:false,devices:[],suspended:[],categories:[],...structuredClone(c),...(d.vacation.climate_split?{climate_off:c.climate_off??c.climate??true,climate_on:c.climate_on??c.climate??true}:{}),roomba:{pause:false,regular:'',arrival:'',days:3,hour:'12:00',hours:3,...c.roomba}};
 }
 periodList(){
   const stamp=t=>new Date(t).toLocaleString('es-ES',{dateStyle:'medium',timeStyle:'short',timeZone:this._hass.config.time_zone});
   return `<div class="trips">
    <div class="trip-top"><b>Mis viajes · ${this.plans.length}</b>
    <button class="primary" data-trip-action="new">+ Añadir viaje</button></div>
    ${this.plans.map(p=>`<div class="trip-line">
     <button data-trip="${esc(p.id)}" aria-pressed="${this.period===p.id}">
       <span>${esc(phaseNames[p.phase])} · ${esc(p.config.name||'Vacaciones')}</span>
       <small>${esc(stamp(p.config.start))} → ${esc(stamp(p.config.end))}</small></button>
     <button data-copy="${esc(p.id)}" aria-label="Duplicar ${esc(p.config.name)}">Duplicar</button>
    </div>`).join('')}
    <small>Hora de casa · Selecciona un viaje para editarlo. Duplicar copia los ajustes y propone otras fechas.</small>
   </div>`;
 }
 bindPeriods(){
   const root=this.shadowRoot;
   for(const btn of root.querySelectorAll('[data-trip],[data-copy],[data-trip-action]')){
     btn.onclick=()=>{
       if(this.sending||this.stale||this.changed||offline(this._hass)||btn.dataset.trip===this.period)return;
       if(this.dirty&&!confirm('¿Descartar los cambios sin guardar de este viaje?'))return;
       const source=this.plans.find(p=>p.id===btn.dataset.copy)?.config;
       this.dirty=!btn.dataset.trip;this.page=0;this.notice='';this.error='';
       if(this.dirty){
         const c=source?structuredClone(source):{};
         const last=this.plans.at(-1)?.config;
         const start=new Date(Math.max(Date.now(),last?Date.parse(last.end):0)+86400000);
         start.setSeconds(0,0);
         const duration=source?Date.parse(source.end)-Date.parse(source.start):7*86400000;
         Object.assign(c,{name:source?('Copia de '+source.name).slice(0,100):'Vacaciones',start:start.toISOString(),end:new Date(+start+duration).toISOString()});
         if(c.roomba){delete c.roomba.first_date;delete c.roomba.ids}
         this.selectPeriod(this.head,null,c);
       }else this.selectPeriod(this.head,btn.dataset.trip);
       this.render();
       root.querySelector('header')?.scrollIntoView({block:'nearest'});
     };
   }
 }

 get active(){return ['active','preparing','returning'].includes(this.data?.vacation?.phase)}
 get signedIn(){return Boolean(this._hass?.user)}
 render(){
   const v=this.data?.vacation,c=this.draft,mini=this.config.compact;
   const root=this.shadowRoot;
   root.innerHTML=`<style>:host{display:block;color:var(--primary-text-color);--paper:var(--ha-card-background,var(--card-background-color,#fff));--ink:var(--primary-text-color,#162d39);--line:var(--divider-color,#dce5eb);--wash:color-mix(in srgb,var(--ink) 4%,var(--paper));--sea:color-mix(in srgb,#139995 58%,var(--ink));--tint:color-mix(in srgb,#17aba0 12%,var(--paper));--mdc-icon-size:20px;line-height:1.48}
*{box-sizing:border-box;min-width:0}
[hidden]{display:none!important}
ha-card{display:block;margin:auto;max-width:1160px;overflow-wrap:anywhere;container-type:inline-size}
.full{padding:clamp(10px,2vw,26px);background:transparent;border:0;box-shadow:none}
header,.content,nav,.mini{background:var(--paper);border:1px solid var(--line);border-radius:20px}
header{overflow:hidden}
.sky{position:relative;background:linear-gradient(112deg,#103345,#136067 60%,#499a9b);color:white;isolation:isolate}
.sky svg{height:100%;width:60%;position:absolute;right:0;bottom:0;z-index:-1;mask-image:linear-gradient(90deg,transparent,black 30%)}
.copy{position:relative;padding:26px 30px;width:62%;font-size:14px;color:#dcf7f4}
.phase{font-size:13px;font-weight:600;display:inline-flex;align-items:center;gap:8px;color:white;background:#09304475;border:1px solid #ffffff4a;border-radius:22px;padding:4px 12px}
h2{font-size:clamp(25px,4cqw,38px);letter-spacing:-.03em;line-height:1.16;margin:12px 0 6px;color:white}
.dates{display:grid;grid-template-columns:repeat(3,1fr);padding:20px 10px}
.dates div,.readings,.readings b,nav button{display:flex;align-items:center;gap:10px}
.dates div{padding:0 18px;font-size:13px;color:var(--secondary-text-color)}
.dates div+div{border-left:1px solid var(--line)}
.dates ha-icon,nav ha-icon{color:var(--sea);flex:none}
.dates strong{display:block;color:var(--ink);font-size:16px;font-weight:600;font-variant-numeric:tabular-nums}
.readings{background:var(--wash);padding:12px 26px;justify-content:space-between;flex-wrap:wrap;border-top:1px solid var(--line);font-size:14px}
.readings p{margin:0}.readings br{display:none}.readings b{color:var(--sea);margin-right:12px;display:inline-flex;gap:5px}
.layout{display:grid;grid-template-columns:202px minmax(0,1fr);gap:18px;margin-top:18px;align-items:start}
nav{display:grid;padding:9px;gap:4px}
button,input,select{font:inherit;color:inherit;background:var(--paper);border:1px solid var(--line);border-radius:12px;max-width:100%;min-height:44px;padding:9px 13px}
button,summary{cursor:pointer;font-weight:550}
button:hover,summary:hover{background:var(--wash)}
nav button{border:1px solid transparent;text-align:left}
nav button[aria-pressed=true]{color:var(--sea);background:var(--tint);border-color:color-mix(in srgb,var(--sea) 32%,transparent);font-weight:700}
.content{padding:clamp(14px,2.4cqw,26px)}
h3{margin:0 0 15px;font-size:20px;letter-spacing:-.02em}
h3:not(:first-child){margin-top:16px}
.grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr))}
label{display:block;margin:10px 0;font-weight:500;line-height:1.5}
input:not([type=checkbox]),select{display:block;width:100%;margin-top:6px;min-height:46px;font-weight:400;font-size:16px}
input[type=checkbox]{min-height:0;width:19px;height:19px;margin:0 7px 0 0;vertical-align:middle;accent-color:#08756e;flex:none}
:disabled{background:var(--wash);opacity:1;color:var(--secondary-text-color);cursor:default}
small{display:block;color:var(--secondary-text-color);font-size:13px;line-height:1.55}
.row{border:1px solid var(--line);border-radius:15px;margin:12px 0;padding:16px}
.row p{margin:7px 0}#climate-plan{background:var(--tint);border-color:transparent}
.actions{border-top:1px solid var(--line);margin-top:20px;padding-top:16px;display:flex;gap:9px;flex-wrap:wrap}
.pending{flex-basis:100%;font-weight:600;color:var(--sea)}
.primary{background:#096b67;color:white;border-color:transparent}.primary:hover{background:#064f4c}
[data-command=return],[data-command=cancel],[data-remove],.readings .warn,.error{color:color-mix(in srgb,#e24d35 64%,var(--ink))}
.error,[role=status]{padding:14px;background:var(--wash);border-left:4px solid currentColor;border-radius:10px}
a{color:var(--sea)}:focus-visible{outline:3px solid var(--sea);outline-offset:2px}
.mini{padding:12px}.mini header{margin-bottom:10px}
@container(max-width:850px){
.layout{grid-template-columns:1fr;gap:12px;margin-top:12px}nav{grid-template-columns:repeat(3,minmax(0,1fr))}nav button{justify-content:center}.dates div{padding:0 10px}.dates strong{font-size:14px}}
@container(max-width:620px){
.copy{padding:18px;width:80%;background:linear-gradient(90deg,#10334577,transparent)}
.sky svg{width:75%;mask-image:linear-gradient(90deg,transparent 15%,black 75%)}
.dates{grid-template-columns:1fr;padding:10px 15px;gap:8px}.dates div{padding:0;gap:7px}.dates div+div{border:none}.dates span{flex:1;display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap}.readings{padding:10px 16px;font-size:13px;gap:4px}.readings br{display:block}
nav{padding:5px;gap:3px}nav button{font-size:13px;padding:7px 1px;flex-direction:column;gap:3px}.actions button{flex:1 1 100%}.row{padding:12px}.grid{gap:0}.grid .row{margin:5px 0}
}
.mini .sky svg{display:none}.mini .copy{width:100%;padding:13px 16px}.mini h2{font-size:20px;margin:6px 0}.mini .dates{padding:10px 12px}.mini .readings{padding:8px 12px}.mini a{display:inline-block;padding:10px 8px;font-weight:600}.mini button{font-size:14px}
@container(max-width:620px){.copy{width:68%;padding:16px 8px 16px 16px;background:linear-gradient(90deg,#10334588,#10334570 90%,transparent)}.sky svg{mask-image:linear-gradient(90deg,transparent 28%,#0005 56%,black 79%)}}
.content .vac-counts div{border-radius:13px;background:var(--wash);border-top-width:1px}
.content .vac-counts .paused{color:color-mix(in srgb,#be7411 60%,var(--ink))}
.content .vac-counts .ready{color:var(--sea)}
.trips{background:var(--paper);border:1px solid var(--line);border-radius:18px;padding:14px;margin-bottom:14px}
.trip-top,.trip-line{display:flex;align-items:center;gap:8px;justify-content:space-between;margin-bottom:7px}
.trip-line [data-trip]{text-align:left;flex:1;display:grid;gap:4px;overflow-wrap:anywhere;white-space:normal}
.trip-line [aria-pressed=true]{border-color:var(--sea);background:var(--tint);box-shadow:inset 4px 0 var(--sea)}
.trip-line span{font-weight:650}.trip-top{flex-wrap:wrap}
@container(max-width:480px){.trips{padding:10px}.trip-line button{padding:8px;font-size:13px}.trip-line small{font-size:12px}}
</style><ha-card class="${mini?'mini':'full'}">
    ${!mini&&v?.periods_supported?this.periodList():''}
    ${this.feedback()}
    ${!v?'Cargando…':this.portada(v)+Object.entries(v.issues||{}).map(([k,m])=>`<p class="error" role="alert">${esc(k)} · ${esc(m)}</p>`).join('')+
      (mini?`<a href="/vacaciones-yaml/inicio">Ver vacaciones →</a>${this.active&&this.signedIn?'<button data-command="return">Regresar ahora</button>':''}`:this.form(c,v))}
    </ha-card>`;
   if(v&&!mini&&this.signedIn)this.organizar();
   this.bind();this.bindPeriods();showConnection(this);
   root.addEventListener('input',this.indicar??=()=>{const el=root.querySelector('.pending');if(el)el.hidden=false;root.querySelector('[role=status]:not(#connection-alert)')?.remove()});
 }
 portada(v){
   const cfg=v.config||{},planned=v.phase!=='inactive',n=Object.keys(v.issues||{}).length;
   const stamp=t=>Number.isFinite(+new Date(t))?new Date(t).toLocaleString('es-ES',{dateStyle:'medium',timeStyle:'short',timeZone:this._hass.config.time_zone}):'Sin fecha';
   const prep=Math.max(Date.parse(cfg.start),Date.parse(cfg.end)-cfg.lead*3600000);
   const item=(icon,title,value)=>`<div><ha-icon icon="mdi:${icon}"></ha-icon><span>${title}<strong>${esc(value)}</strong></span></div>`;
   return `<header>
    <div class="sky"><svg viewBox="0 0 640 180" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
<defs><linearGradient id="dawn" x2="0" y2="1"><stop stop-color="#37848f"/><stop offset="1" stop-color="#ffe3a2"/></linearGradient></defs>
<path fill="url(#dawn)" d="M0 0h640v180H0z"/>
<circle cx="464" cy="82" r="44" fill="#ffdd99"/>
<path fill="#629da0" d="M0 78Q120 9 250 78T480 102L640 60V180H0"/>
<path fill="#317882" d="M0 84Q110 35 230 94L329 118H0M469 114Q541 86 578 88L640 70V130Z"/>
<path fill="#28858a" d="M0 112H640V180H0Z"/>
<path stroke="#bce6ce" stroke-width="2" stroke-linecap="round" d="M391 119h98m-67 7h86m-79 9h43m-97 13h63m-88-18h40m-59 32h92m30-21h41"/>
<path fill="#114f5d" d="M640 86L590 106 544 110 490 142 449 152 387 180H640Z"/>
<path fill="#ffefd1" d="M552 112L558 57H573L578 107Z"/>
<path fill="#d96d48" d="M556 76H575L576 87H555Z"/>
<path fill="#103b4c" d="M552 54H579V60H552ZM555 53V38H576V54ZM551 38L565 28L580 38ZM562 108V96H569V108Z"/>
<path fill="#ffcd79" d="M559 42H572V51H559Z"/>
<path stroke="#134553" fill="none" stroke-width="2.5" stroke-linecap="round" d="M365 52q8-1 13 6 3-9 12-10m-63 25q6 0 9 4 3-6 10-7m45-44q5 1 7 5 4-6 10-6"/>
<path fill="#0c3645" d="M640 100L600 119 557 127 528 150 459 180H640Z"/></svg>
<div class="copy">
      <span class="phase">${esc(this.dirty&&this.period==='new'?'Nuevo viaje · sin guardar':phaseNames[v.phase]||v.phase)}</span>
      <h2>${esc(planned&&cfg.name||'Vacaciones')}</h2>
      <div>${planned?'Plan guardado · Hora de casa':'Elige las fechas y cómo se cuidará la casa.'}</div>
    </div></div>
    ${planned?`<div class="dates">${item('airplane-takeoff','Salida',stamp(cfg.start))}${item('thermostat','Preparación del clima',(cfg.climate_on??cfg.climate??true)?stamp(prep):'Sin encendido')}${item('home-import-outline','Regreso',stamp(cfg.end))}</div>`:''}
    <div class="readings"><div>${this.lightSummary(v)}</div><b class="${n?'warn':''}"><ha-icon icon="mdi:${n?'alert-outline':'check-circle-outline'}"></ha-icon> ${n?n+(n===1?' incidencia':' incidencias'):'Sin incidencias'}</b></div></header>`;
 }
 organizar(){
   const root=this.shadowRoot,card=root.querySelector('ha-card');
   const panels=[...card.querySelectorAll(':scope > section')];
   const bar=panels.splice(5,1)[0];
   if(!bar||panels.length!==6)return;
   const groups=[['Viaje','calendar-month-outline'],['Clima','thermostat'],['Roomba','robot-vacuum'],['Dispositivos','lightbulb-outline'],['Rutinas','calendar-sync'],['Historial','history']];
   const nav=document.createElement('nav'),layout=document.createElement('div'),body=document.createElement('div');
   nav.setAttribute('aria-label','Ajustes de vacaciones');layout.className='layout';body.className='content';
   card.append(layout);layout.append(nav,body);body.append(...panels,bar);bar.className='actions';
   const conflicts=panels[5].querySelector('.error');
   if(conflicts)card.insertBefore(conflicts.cloneNode(true),layout);
   bar.insertAdjacentHTML('afterbegin','<small class="pending" role="note">Cambios sin guardar · Se guarda el plan completo</small>');
   bar.querySelector('.pending').hidden=!this.dirty;
   const choose=i=>{
     this.page=i;
     panels.forEach((s,j)=>{s.hidden=i!==j;nav.children[j].setAttribute('aria-pressed',String(i===j))});
   };
   groups.forEach(([name,icon],i)=>{
     const btn=document.createElement('button');btn.type='button';
     btn.innerHTML=`<ha-icon icon="mdi:${icon}"></ha-icon>${name}`;
     btn.onclick=()=>choose(i);
     nav.append(btn);
   });
   choose(this.page??0);
 }
 lightSummary(v){
   const state=this._hass?.states?.['sensor.casa_luces_encendidas'];
   const ids=state?.attributes?.luces, u=Number(state?.attributes?.sin_confirmar), n=Number(state?.state);
   const detail=ids?.length&&Number.isInteger(u)&&u>=0&&Number.isInteger(n)&&n>=0&&n+u<=ids.length
    ?(ids.length-u-n)+' apagadas · '+u+' sin confirmar · '+n+' encendidas':'Sin datos completos';
   const old=v.light_batch?.legacy;
   return '<p><b>Luces · lectura actual</b><br>'+esc(detail)+'</p>'+
    (old?'<details><summary>Salida anterior sin confirmar · sin repetir órdenes</summary>'+esc(old)+'</details>':'');
 }
 climatePanel(c,v){
   if(!v.climate_split)return '<section><h3>Climatización</h3><p>Reinicia Home Assistant para separar el apagado y el encendido. Se conservan los ajustes anteriores.</p></section>';
   const locked=v.done?.climate_on && this.active;
   const check=(key,title,value,disabled=false)=>`<label><input type="checkbox" data-hvac="${key}" ${value?'checked':''} ${disabled?'disabled':''}> ${title}</label>`;
   return `<section><h3><ha-icon icon="mdi:thermostat"></ha-icon> Climatización</h3>
   <div class="grid">
   <div class="row"><b>Al salir</b>
   ${check('climate_off','Apagar al iniciar las vacaciones',c.climate_off,this.active)}
   ${check('pause','Suspender automatizaciones de climatización',c.categories.includes('Climatización'))}
   <small>Comparte la selección con la categoría Climatización. También reserva los termostatos y las órdenes generales frente al Programador.</small></div>
   <div class="row"><b>Antes de volver</b>
   ${check('climate_on','Encender para el regreso',c.climate_on,locked)}
   <label>Horas de antelación<input type="number" min="0" max="168" step="0.5" data-field="lead" value="${esc(c.lead)}" ${!c.climate_on||locked?'disabled':''}></label>
   <small>${locked?'El encendido ya se ha realizado.':'Con 0 horas se enciende al regresar. «Regresar ahora» adelanta el encendido si está marcado.'}</small></div></div>
   <div class="row" id="climate-plan" aria-live="polite"></div>
</section>`;
 }
 updateClimatePlan(){
   const out=this.shadowRoot.querySelector('#climate-plan');
   if(!out)return;
   const c=this.draft,states=this._hass.states,v=this.data.vacation;
   const season=states['input_select.modo_climatizacion']?.state;
   const kind=season==='Invierno'?'calefaccion':season==='Verano'?'refrigeracion':'';
   const name=kind==='calefaccion'?'calefacción':kind?'refrigeración':'climatización';
   const stamp=t=>new Date(t).toLocaleString('es-ES',{dateStyle:'medium',timeStyle:'short',timeZone:this._hass.config.time_zone});
   const target=on=>{
     const x=states['input_number.suelo_'+kind+(on?'_on':'_off')]?.state;
     return kind&&x&&Number.isFinite(+x)?' · '+Number(x).toLocaleString('es-ES')+' °C':'';
   };
   const start=Date.parse(c.start),end=Date.parse(c.end),prep=end-c.lead*3600000;
   const pause=c.categories.includes('Climatización');
   const lines=[];
   const row=(t,msg)=>lines.push(`<p><b>${esc(stamp(t))}</b> · ${esc(msg)}</p>`);
   if(!(end>start))lines.push('<p class="error">Revisa la salida y el regreso.</p>');
   else{
     const exit=[];
     if(c.climate_off)exit.push(this.active&&v.done?.climate_off?'Apagado realizado':'Apagar '+name+target(false));
     if(pause)exit.push('Suspender la categoría Climatización');
     row(start,exit.join(' · ')||'Sin acciones de climatización al salir');
     if(!c.climate_on)lines.push('<p>Sin encendido automático al regresar.</p>');
     else if(this.active&&v.done?.climate_on)lines.push('<p>Encendido de regreso realizado.</p>');
     else if(!(c.lead>=0&&c.lead<=168)||c.climate_off&&prep<=start)lines.push('<p class="error">Revisa la antelación. El encendido debe ser posterior al apagado.</p>');
     else row(Math.max(start,prep),'Encender '+name+target(true));
     row(end,pause?'Retirar la suspensión de la categoría y volver al funcionamiento habitual':'Fin del modo Vacaciones');
   }
   out.innerHTML=`<b>Resumen previsto</b><p>Modo automático según estación · ${kind?esc(season)+' · '+name:'Estación no disponible'}</p>
   ${lines.join('')}<small>Hora de casa. Las órdenes aplican las consignas de Danieta según la estación en ese momento. Los programas «Solo normal» se reanudan al volver.</small>`;
 }
 bindClimate(){
   this.updateClimatePlan();
   for(const el of this.shadowRoot.querySelectorAll('[data-hvac]')){
     el.onchange=()=>{
       this.notice='';this.error='';this.dirty=true;
       const key=el.dataset.hvac;
       if(key==='pause'){
         const selected=new Set(this.draft.categories);
         el.checked?selected.add('Climatización'):selected.delete('Climatización');
         this.draft.categories=[...selected];
       }else this.draft[key]=el.checked;
       this.render();
       this.shadowRoot.querySelector('[data-hvac="'+key+'"]')?.focus({preventScroll:true});
     };
   }
 }

 robot(c){
   if(!this.data.vacation.roomba_supported)return '<section><h3>Roomba</h3>Reinicia Home Assistant para habilitar las limpiezas de vacaciones.</section>';
   const r=c.roomba,states=this._hass.states;
   const items=states['sensor.danieta_escenas_roomba']?.attributes.items||{};
   const ids=this.active?r.ids||[]:Object.keys(states).filter(k=>k.startsWith('switch.bicho_schedule_hh_'));
   const select=key=>{
     const list=[['','Sin limpieza'],...Object.entries(items).map(([k,f])=>[k,f.name+(f.available?'':' · No disponible')])];
     if(r[key]&&!items[r[key]])list.push([r[key],'Favorito no disponible']);
     return `<label>Escena<select data-robot="${key}">${options(list,r[key])}</select></label>`;
   };
   return `<section><h3><ha-icon icon="mdi:robot-vacuum"></ha-icon> Roomba</h3>
   <small>Home Assistant controla los horarios y envía la orden al favorito elegido.</small>
   <div class="row"><label><input type="checkbox" data-robot="pause" ${r.pause?'checked':''} ${this.active?'disabled':''}> Pausar horarios habituales</label>
   ${ids.map(id=>`<p style="overflow-wrap:anywhere">${esc(states[id]?.attributes.friendly_name||id)} · ${({on:'Activo',off:'Pausado'})[states[id]?.state]||'Sin conexión'}</p>`).join('')||'<p>Sin horarios asociados</p>'}
   <small>Al volver, cada horario recuperará su estado anterior.</small></div>
   <div class="grid"><div class="row"><b>Durante las vacaciones</b>${select('regular')}
   ${r.regular?`<label>Cada cuántos días<input type="number" min="1" max="365" data-robot="days" value="${esc(r.days)}"></label>
   <label>Hora de casa (${esc(this._hass.config.time_zone)})<input type="time" data-robot="hour" value="${esc(r.hour)}"></label>
   ${this.data.vacation.roomba_first_supported?`<label>Primera limpieza<select data-robot="first">${options([['today','Hoy'],['tomorrow','Mañana'],['interval','A partir de los días seleccionados']],r.first||'interval')}</select></label>
   <small>${!r.first||r.first==='interval'?'El intervalo se cuenta desde la fecha de salida.':this.active&&r.first_date&&r.first===this.data.vacation.config.roomba?.first?'Primera fecha fijada · '+esc(r.first_date.split('-').reverse().join('/'))+' · Se repite desde esa fecha.':this.active?'Se cuenta desde hoy, a la hora de casa.':'Si el viaje aún no ha empezado, «Hoy» es el día de salida y «Mañana» el siguiente.'}</small><br>`:'<small>El intervalo se cuenta desde la fecha de salida.</small><br>'}
   <small>Se omite el día de la limpieza de regreso y se dejan al menos 4 h entre órdenes.</small>`:''}</div>
   <div class="row"><b>Antes de volver</b>${select('arrival')}
   ${r.arrival?`<label>Horas antes del regreso<input type="number" min="0.25" max="168" step="0.25" data-robot="hours" value="${esc(r.hours)}"></label>
   <small id="robot-preview"></small>`:''}</div></div>
   <small>Si el robot está ocupado o no responde, se registra la incidencia sin repetir la orden. «Regresar ahora» omite las limpiezas pendientes.</small>
</section>`;
 }
 updateCleaningTime(){
   const out=this.shadowRoot.querySelector('#robot-preview');
   if(!out)return;
   const c=this.draft,t=Date.parse(c.end)-c.roomba.hours*3600000;
   out.textContent=t>=Date.parse(c.start)&&t<Date.parse(c.end)?'Inicio previsto · '+new Date(t).toLocaleString('es-ES',{dateStyle:'medium',timeStyle:'short',timeZone:this._hass.config.time_zone}):'Revisa las fechas y la antelación.';
 }

 feedback(){return this.error?`<p class="error" role="alert">${esc(this.error)}</p>`:this.notice?`<p role="status">${esc(this.notice)}</p>`:''}
 form(c,v){if(!this.signedIn)return '<p>Inicia sesión para gestionar las vacaciones.</p>';return `<section><h3>Fechas del viaje</h3><small>Horas de este dispositivo · ${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}</small><div class="grid"><label>Nombre<input data-field="name" value="${esc(c.name)}"></label><label>Salida<input type="datetime-local" data-field="start" value="${local(c.start)}" ${this.active?'disabled':''}></label><label>Regreso<input type="datetime-local" data-field="end" value="${local(c.end)}"></label></div><label><input type="checkbox" data-field="lights_off" ${c.lights_off?'checked':''} ${this.active?'disabled':''}> Apagar las luces al salir, salvo las configuradas en Dispositivos</label></section>${this.climatePanel(c,v)}${this.robot(c)}<section><h3>Dispositivos</h3><small>«Mantener estado» corrige los cambios cada 10 segundos aproximadamente. «Restaurar anterior» recupera el encendido y el valor principal.</small>${!c.devices.length?'<p>Sin dispositivos con ajustes especiales.</p>':''}${c.devices.map((x,i)=>this.device(x,i)).join('')} ${this.active?'':`<select aria-label="Seleccionar dispositivo" id="add-device"><option value="">Seleccionar dispositivo…</option>${usoDanieta.choices(this.inv,c.devices.map(x=>x.entity),true).filter(e=>['light','switch','fan','cover'].includes(e.functional_type)).map(e=>`<option value="${esc(e.entity_id)}">${esc(e.name+' · '+e.entity_id)}</option>`).join('')}</select><button id="add">Añadir dispositivo</button>`}</section>${this.vacationGroups(c)}<section><button class="primary" data-command="save">${this.active||v.phase==='scheduled'?'Guardar cambios':'Programar vacaciones'}</button>${!this.active&&(!v.periods_supported||!['active','preparing','returning'].includes(this.head.phase))?'<button data-command="immediate">Activar ahora</button>':''}${v.phase==='scheduled'?'<button data-command="cancel">Cancelar este viaje</button>':''}${this.active?'<button data-command="return">Regresar ahora</button>':''}<button id="reload">${this.dirty?'Descartar cambios':'Actualizar'}</button></section><section><h3>Conflictos</h3>${this.conflicts(c)}<h3>Historial de todos los viajes</h3>${this.data.history.filter(h=>h.source==='vacation').slice(0,25).map(h=>`<p>${esc(new Date(h.started_at).toLocaleString('es-ES'))} · ${esc(h.status)} · ${esc(h.message)}</p>`).join('')||'Sin eventos'}</section>`}
 vacationGroups(c){
   const groups=new Map(), ready=[];
   let paused=0,off=0;
   for(const a of this.data.automations){
     const key=a.category??'';
     if(!groups.has(key))groups.set(key,[]);
     const group=c.categories.includes(key), single=c.suspended.includes(a.id);
     const normal=a.scope==='normal', disabled=!a.enabled;
     const state=disabled?'off':normal||group||single?'paused':'ready';
     if(disabled)off++;else if(state==='paused')paused++;else ready.push(a.name);
     const reason=[disabled?'Desactivada en el Programador':normal?'Suspendida · Solo normal':state==='ready'?(a.scope==='vacation'?'Permitida · Solo vacaciones':'Permitida · Siempre'):'Suspendida',
       group?'por categoría':'',single?'por selección individual':''].filter(Boolean).join(' · ');
     groups.get(key).push({a,state,reason,normal,disabled,single,group});
   }
   for(const key of c.categories)if(!groups.has(key))groups.set(key,[]);
   const metric=(n,label,state)=>`<div class="${state}"><b>${n}</b>${label}</div>`;
   const names=ready.map(esc).join(' · ');
   const entries=[...groups].sort(([a],[b])=>a&&b?a.localeCompare(b,'es'):a?-1:1);
   return `<section class="vac-groups">
   <style>
    .vac-groups{overflow-wrap:anywhere}
    .vac-counts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:12px 0}
    .vac-counts div{border:1px solid var(--divider-color,#aaa);border-top:3px solid currentColor;border-radius:8px;padding:9px 2px;text-align:center;font-size:clamp(11px,3vw,14px)}
    .vac-counts b{display:block;font-size:24px;margin-bottom:4px}
    .vac-groups .ready{color:var(--success-color,#168348)}
    .vac-groups .paused{color:var(--warning-color,#a76000)}
    .vac-groups .off,.vac-groups .muted{color:var(--secondary-text-color,#777)}
    .vac-groups summary{cursor:pointer;padding:6px 0;font-weight:600}
    .vac-groups summary small{display:block;margin:5px 0 0 17px;font-weight:400}
    .vac-groups label{display:flex;align-items:flex-start;gap:8px;margin:0;padding:10px 0;border-top:1px solid var(--divider-color,#ddd)}
    .vac-groups input{flex:none;margin:3px 0;accent-color:var(--primary-color)}
    .vac-groups label small{display:block;margin-top:3px}
   </style>
   <h3>Rutinas durante el viaje</h3>
   <div aria-live="polite"><div class="vac-counts">${metric(ready.length,'Permitidas','ready')}${metric(paused,'Suspendidas','paused')}${metric(off,'Desactivadas','off')}</div>
   <p>${ready.length?`<b>Podrán ejecutarse según su horario y condiciones</b><br>${names}`:'Ninguna automatización del Programador se ejecutará durante las vacaciones.'}</p></div>
   <p><small>La climatización y la Roomba configuradas en Vacaciones se gestionan por separado.</small></p>
   <small>Marca para suspender y guarda los cambios. El ámbito se modifica en el Programador. «Solo normal» se suspende automáticamente.</small>
   ${entries.map(([key,rows])=>{
     const title=key||'Sin clasificar', checked=c.categories.includes(key);
     const count=state=>rows.filter(r=>r.state===state).length;
     const info=[['ready','permitidas'],['paused','suspendidas'],['off','desactivadas']].filter(([s])=>count(s)).map(([s,l])=>count(s)+' '+l).join(' · ').replace(/\b1 (permitida|suspendida|desactivada)s\b/g,'1 $1');
     return `<details class="row" data-group="${esc(key)}" ${this.closedGroups?.has(key)?'':'open'}>
       <summary>${esc(title)} (${rows.length})<small>${info||'Sin automatizaciones'}${checked?' · Categoría suspendida':''}</small></summary>
       <label><input type="checkbox" data-category="${esc(key)}" ${checked?'checked':''}><span>Suspender toda la categoría</span></label>
       ${rows.map(({a,state,reason,normal,disabled,single,group})=>`<label class="${disabled||normal||group?'muted':''}">
         <input type="checkbox" data-suspend="${esc(a.id)}" ${normal||group||single?'checked':''} ${normal||group||disabled?'disabled':''}>
         <span>${esc(a.name)}<small class="${normal?'muted':state}">${reason}</small></span></label>`).join('')}
     </details>`;
   }).join('')}
   </section>`;
 }
 bindVacationGroups(){
   this.closedGroups??=new Set();
   for(const el of this.shadowRoot.querySelectorAll('[data-group]')){
     el.ontoggle=()=>{if(el.isConnected)this.closedGroups[el.open?'delete':'add'](el.dataset.group)};
   }
   for(const [attr,key] of [['category','categories'],['suspend','suspended']]){
     for(const el of this.shadowRoot.querySelectorAll('[data-'+attr+']')){
       el.onchange=()=>{
         this.notice='';this.dirty=true;
         const values=new Set(this.draft[key]);
         el.checked?values.add(el.dataset[attr]):values.delete(el.dataset[attr]);
         this.draft[key]=[...values];
         const before=el.getBoundingClientRect().top;
         this.render();
         const next=[...this.shadowRoot.querySelectorAll('[data-'+attr+']')].find(x=>x.dataset[attr]===el.dataset[attr]);
         if(next){next.focus({preventScroll:true});window.scrollBy(0,next.getBoundingClientRect().top-before)}
       };
     }
   }
 }

 conflicts(c){const fixed=new Set(c.devices.filter(x=>x.mode==='maintain').map(x=>x.entity));const hits=this.data.automations.filter(a=>a.enabled&&a.scope!=='normal'&&!c.suspended.includes(a.id)&&!c.categories.includes(a.category??"" )&&a.actions.some(x=>x.target?.mode==='entities'&&x.target.entity_ids?.some(e=>fixed.has(e))));return hits.length?`<p class="error">Acciones que podrían competir con estados obligatorios: ${esc(hits.map(a=>a.name).join(', '))}. El motor bloqueará las órdenes directas.</p>`:'<small>Sin conflictos directos identificados. Los scripts, escenas y selecciones dinámicas pueden afectar a otros dispositivos.</small>'}
 device(x,i){const e=this.inv.find(e=>e.entity_id===x.entity),k=x.kind,cap={light:'brightness',fan:'percentage',cover:'position'}[k],numeric=e?.capabilities?.includes(cap);let vals=k==='cover'?[['open','Abrir'],['close','Cerrar']].filter(([v])=>e?.capabilities?.includes(v)):[['on','Encender'],['off','Apagar']];if(numeric){for(let j=0;j<=100;j++)vals.push([j,j+' %'])}const dis=this.active?'disabled':'';return `<div class="row"><b>${esc(e?.name||x.entity)}</b><small> · ${esc(x.entity)} · Estado actual: ${esc(this._hass?.states?.[x.entity]?.state||'desconocido')} ${esc(this._hass?.states?.[x.entity]?.attributes?.current_position??this._hass?.states?.[x.entity]?.attributes?.percentage??'')}</small><div class="grid"><label>Durante vacaciones<select data-i="${i}" data-key="value" ${dis}>${options(vals,x.value)}</select></label><label>Aplicación<select data-i="${i}" data-key="mode" ${dis}>${options([['once','Solo al inicio'],['maintain','Mantener estado']],x.mode)}</select></label><label>Al regresar<select data-i="${i}" data-key="finish" ${dis}>${options([['restore','Restaurar anterior'],['keep','Mantener'],['specific','Estado específico']],x.finish)}</select></label>${x.finish==='specific'?`<label>Estado final<select data-i="${i}" data-key="final" ${dis}>${options(vals,x.final)}</select></label>`:''}</div>${this.active?'':`<button data-remove="${i}">Eliminar</button>`}</div>`}
 bind(){this.shadowRoot.oninput=()=>{this.dirty=true;const btn=this.shadowRoot.querySelector('#reload');if(btn)btn.textContent='Descartar cambios'};const q=s=>this.shadowRoot.querySelector(s),all=s=>[...this.shadowRoot.querySelectorAll(s)];all('[data-robot]').forEach(e=>e.onchange=()=>{
   this.notice='';this.dirty=true;
   this.draft.roomba[e.dataset.robot]=e.type==='checkbox'?e.checked:e.type==='number'?Number(e.value):e.value;
   if(e.type==='select-one')this.render();
   else this.updateCleaningTime();
 });
 this.updateCleaningTime();
 all('[data-field]').forEach(e=>e.onchange=()=>{this.notice='';this.dirty=true;this.draft[e.dataset.field]=e.type==='checkbox'?e.checked:e.type==='number'?Number(e.value):e.type==='datetime-local'?(e.value?new Date(e.value).toISOString():''):e.value;this.updateCleaningTime();this.updateClimatePlan()});all('[data-i]').forEach(e=>e.onchange=()=>{this.notice='';this.dirty=true;this.draft.devices[+e.dataset.i][e.dataset.key]=/^\d+$/.test(e.value)?Number(e.value):e.value;if(e.dataset.key==='finish')this.render()});this.bindVacationGroups();this.bindClimate();all('[data-remove]').forEach(e=>e.onclick=()=>{this.notice='';this.dirty=true;this.draft.devices.splice(+e.dataset.remove,1);this.render()});if(q('#add'))q('#add').onclick=()=>{const e=this.inv.find(e=>e.entity_id===q('#add-device').value);if(!e)return;this.notice='';this.dirty=true;const value=e.functional_type==='cover'?(e.capabilities.includes('close')?'close':e.capabilities.includes('open')?'open':0):'off';this.draft.devices.push({entity:e.entity_id,kind:e.functional_type,value,mode:'once',finish:'restore',final:value});this.render()};if(q('#reload'))q('#reload').onclick=()=>{if(this.dirty&&!confirm('¿Descartar los cambios sin guardar y volver a cargar el plan?'))return;this.dirty=false;this.notice='';this.load()};all('[data-command]').forEach(e=>e.onclick=async()=>{if(!this.signedIn||this.stale||offline(this._hass)||this.sending)return;
 if(this.changed){alert('El plan ha cambiado. Revisa y actualiza antes de continuar.');return}
 let op=e.dataset.command;if(['return','cancel','immediate'].includes(op)&&!confirm('¿Confirmar «'+e.textContent+'» para '+(this.data.vacation.config.name||this.draft.name)+'?'))return;const c=structuredClone(this.draft);if(op==='immediate'){c.start=new Date().toISOString();op='save'}e.disabled=true;this.sending=true;this.dirty=true;this.notice='';const generation=this.generation;
 try{
   const multi=this.data.vacation.periods_supported;
   if(multi){c._period=this.period;c._revision=this.head.revision}
   const result=await this._hass.callWS({type:'programador/vacation',operation:multi?'period_'+op:op,config:c});
   if(multi)this.period=result?.selected_period||null;
   if(generation!==this.generation||this.stale)throw Error('Resultado pendiente de comprobar');
 this.sending=false;this.notice=op==='save'?'Cambios guardados':op==='cancel'?'Programación cancelada':'Regreso solicitado';this.error='';this.dirty=false;await this.load()}catch(err){this.sending=false;this.error=connectionProblem(err)+' · Comprueba el plan antes de intentarlo de nuevo.';this.render();this.shadowRoot.querySelector('[role=alert]')?.scrollIntoView({block:'nearest'})}})}
}
customElements.define('vacation-card',VacationCard);

function watchVisible(card,read){
 card.stopWatch?.()
 let timer
 const tick=()=>{if(card.isConnected&&!document.hidden)read()}
 const reset=()=>{
   clearInterval(timer)
   if(!document.hidden)timer=setInterval(tick,15000)
 }
 const changed=()=>{reset();tick()}
 document.addEventListener('visibilitychange',changed)
 reset()
 card.stopWatch=()=>{clearInterval(timer);document.removeEventListener('visibilitychange',changed)}
}
