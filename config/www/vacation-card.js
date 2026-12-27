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
   else if(card.data&&JSON.stringify(fresh.vacation.config)!==JSON.stringify(card.data.vacation.config)){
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
 connectedCallback(){networkStatus(this,this._hass);this.timer=setInterval(()=>{if(!this.dirty)this.load()},15000)}
 disconnectedCallback(){this.unwatch?.();clearInterval(this.timer)}
 async load(){if(!this._hass||this.loading||this.stale||offline(this._hass)||this.sending)return;const generation=this.generation;this.loading=true;try{const [d,i]=await Promise.all([this._hass.callWS({type:'programador/list'}),this._hass.callWS({type:'programador/inventory'})]);if(this.dirty||this.stale||generation!==this.generation||this.sending)return;this.lastRead=new Date().toLocaleTimeString('es-ES');this.changed=false;this.data=d;this.inv=i.entities;const c=d.vacation?.config||{};this.draft={name:'Vacaciones',start:new Date().toISOString(),end:new Date(Date.now()+86400000*7).toISOString(),lead:6,climate:true,lights_off:false,devices:[],suspended:[],categories:[],...structuredClone(c),...(d.vacation.climate_split?{climate_off:c.climate_off??c.climate??true,climate_on:c.climate_on??c.climate??true}:{}),roomba:{pause:false,regular:'',arrival:'',days:3,hour:'12:00',hours:3,...c.roomba}};this.error='';}catch(e){this.error=connectionProblem(e)}finally{this.loading=false;if(!this.dirty)this.render()}}
 get active(){return ['active','preparing','returning'].includes(this.data?.vacation?.phase)}
 get signedIn(){return Boolean(this._hass?.user)}
 render(){const v=this.data?.vacation,c=this.draft;this.shadowRoot.innerHTML=`<style>:host{display:block;color:var(--primary-text-color)}ha-card{padding:18px}h2,h3{margin:8px 0 14px}section{border-top:1px solid var(--divider-color);padding:16px 0}label{display:block;margin:8px 0}input,select,button{font:inherit;color:inherit;background:var(--card-background-color);border:1px solid var(--divider-color);padding:9px;border-radius:8px;max-width:100%;box-sizing:border-box}input:not([type=checkbox]),select{width:100%}button{cursor:pointer;margin:4px}button.primary{background:var(--primary-color);color:var(--text-primary-color,#fff)}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px}.row{border:1px solid var(--divider-color);border-radius:10px;padding:12px;margin:8px 0}.error{color:var(--error-color,#d32f2f)}small{color:var(--secondary-text-color)}a{color:var(--primary-color)}.checks{max-height:300px;overflow:auto}.status{font-weight:bold;font-size:1.15em;color:var(--primary-color)}</style><ha-card><h2><ha-icon icon="mdi:beach"></ha-icon> Modo Vacaciones</h2>${this.error?`<p class="error">${esc(this.error)}</p>`:''}${!v?'Cargando…':`<p class="status">${esc(phaseNames[v.phase]||v.phase)}</p>${v.phase!=='inactive'?`<p>Inicio: ${esc(new Date(v.config.start).toLocaleString('es-ES'))}<br>Regreso: ${esc(new Date(v.config.end).toLocaleString('es-ES'))}<br>Preparación: ${(v.config.climate_on??v.config.climate??true)?esc(new Date(Math.max(Date.parse(v.config.start),Date.parse(v.config.end)-v.config.lead*3600000)).toLocaleString('es-ES')):'Sin encendido'}<br>Incidencias: ${Object.keys(v.issues||{}).length}</p>`:''}${this.lightSummary(v)}${Object.entries(v.issues||{}).map(([k,m])=>`<p class="error">${esc(k)}: ${esc(m)}</p>`).join('')}${this.config.compact?`<a href="/vacaciones-yaml/inicio">Configurar vacaciones →</a>${this.active&&this.signedIn?'<button data-command="return">Regresar ahora</button>':''}`:this.form(c,v)}`}</ha-card>`;this.bind();showConnection(this)}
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
   ${this.feedback()}<button class="primary" data-command="save">${v.phase==='inactive'?'Programar vacaciones':'Guardar cambios'}</button>
   <small>Guarda todo el plan de vacaciones.</small></section>`;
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
   ${this.feedback()}<div><button class="primary" data-command="save">${this.data.vacation.phase==='inactive'?'Programar vacaciones':'Guardar cambios'}</button>
   <small>Guarda todo el plan de vacaciones.</small></div></section>`;
 }
 updateCleaningTime(){
   const out=this.shadowRoot.querySelector('#robot-preview');
   if(!out)return;
   const c=this.draft,t=Date.parse(c.end)-c.roomba.hours*3600000;
   out.textContent=t>=Date.parse(c.start)&&t<Date.parse(c.end)?'Inicio previsto · '+new Date(t).toLocaleString('es-ES',{dateStyle:'medium',timeStyle:'short',timeZone:this._hass.config.time_zone}):'Revisa las fechas y la antelación.';
 }

 feedback(){return this.error?`<p class="error" role="alert">${esc(this.error)}</p>`:this.notice?`<p role="status">${esc(this.notice)}</p>`:''}
 form(c,v){if(!this.signedIn)return '<p>Inicia sesión para gestionar las vacaciones.</p>';return `<section><h3>Planificación</h3><div class="grid"><label>Nombre<input data-field="name" value="${esc(c.name)}"></label><label>Salida<input type="datetime-local" data-field="start" value="${local(c.start)}" ${this.active?'disabled':''}></label><label>Regreso<input type="datetime-local" data-field="end" value="${local(c.end)}"></label></div><label><input type="checkbox" data-field="lights_off" ${c.lights_off?'checked':''} ${this.active?'disabled':''}> Apagar las luces al salir (excepto dispositivos configurados)</label></section>${this.climatePanel(c,v)}${this.robot(c)}<section><h3>Dispositivos</h3><small>El mantenimiento corrige desviaciones cada 10 segundos aproximadamente. La restauración recupera encendido y valor principal, no todos los atributos.</small>${c.devices.map((x,i)=>this.device(x,i)).join('')} ${this.active?'':`<select id="add-device"><option value="">Seleccionar dispositivo…</option>${this.inv.filter(e=>['light','switch','fan','cover'].includes(e.functional_type)&&!c.devices.some(x=>x.entity===e.entity_id)).map(e=>`<option value="${esc(e.entity_id)}">${esc(e.name+' · '+e.entity_id)}</option>`).join('')}</select><button id="add">Añadir dispositivo</button>`}</section>${this.vacationGroups(c)}<section>${this.feedback()}<button class="primary" data-command="save">${this.active||v.phase==='scheduled'?'Guardar cambios':'Programar vacaciones'}</button>${!this.active?'<button data-command="immediate">Activar ahora</button>':''}${v.phase==='scheduled'?'<button data-command="cancel">Cancelar programación</button>':''}${this.active?'<button data-command="return">Regresar ahora</button>':''}<button id="reload">Descartar cambios / actualizar</button></section><section><h3>Conflictos</h3>${this.conflicts(c)}<h3>Historial de vacaciones</h3>${this.data.history.filter(h=>h.source==='vacation').slice(0,25).map(h=>`<p>${esc(new Date(h.started_at).toLocaleString('es-ES'))} · ${esc(h.status)} · ${esc(h.message)}</p>`).join('')||'Sin eventos'}</section>`}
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
   <h3>Automatizaciones durante las vacaciones</h3>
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
 bind(){this.shadowRoot.oninput=()=>{this.dirty=true};const q=s=>this.shadowRoot.querySelector(s),all=s=>[...this.shadowRoot.querySelectorAll(s)];all('[data-robot]').forEach(e=>e.onchange=()=>{
   this.notice='';this.dirty=true;
   this.draft.roomba[e.dataset.robot]=e.type==='checkbox'?e.checked:e.type==='number'?Number(e.value):e.value;
   if(e.type==='select-one')this.render();
   else this.updateCleaningTime();
 });
 this.updateCleaningTime();
 all('[data-field]').forEach(e=>e.onchange=()=>{this.notice='';this.dirty=true;this.draft[e.dataset.field]=e.type==='checkbox'?e.checked:e.type==='number'?Number(e.value):e.type==='datetime-local'?(e.value?new Date(e.value).toISOString():''):e.value;this.updateCleaningTime();this.updateClimatePlan()});all('[data-i]').forEach(e=>e.onchange=()=>{this.notice='';this.dirty=true;this.draft.devices[+e.dataset.i][e.dataset.key]=/^\d+$/.test(e.value)?Number(e.value):e.value;if(e.dataset.key==='finish')this.render()});this.bindVacationGroups();this.bindClimate();all('[data-remove]').forEach(e=>e.onclick=()=>{this.notice='';this.dirty=true;this.draft.devices.splice(+e.dataset.remove,1);this.render()});if(q('#add'))q('#add').onclick=()=>{const e=this.inv.find(e=>e.entity_id===q('#add-device').value);if(!e)return;this.notice='';this.dirty=true;const value=e.functional_type==='cover'?(e.capabilities.includes('close')?'close':e.capabilities.includes('open')?'open':0):'off';this.draft.devices.push({entity:e.entity_id,kind:e.functional_type,value,mode:'once',finish:'restore',final:value});this.render()};if(q('#reload'))q('#reload').onclick=()=>{this.dirty=false;this.load()};all('[data-command]').forEach(e=>e.onclick=async()=>{if(!this.signedIn||this.stale||offline(this._hass)||this.sending)return;
 if(this.changed){alert('El plan ha cambiado. Revisa y actualiza antes de continuar.');return}
 let op=e.dataset.command;if(['return','cancel','immediate'].includes(op)&&!confirm('¿Confirmar '+e.textContent+'?'))return;const c=structuredClone(this.draft);if(op==='immediate'){c.start=new Date().toISOString();op='save'}e.disabled=true;this.sending=true;this.dirty=true;this.notice='';const generation=this.generation;
 try{await this._hass.callWS({type:'programador/vacation',operation:op,config:c});if(generation!==this.generation||this.stale)throw Error('Resultado pendiente de comprobar');
 this.sending=false;this.notice=op==='save'?'Cambios guardados':op==='cancel'?'Programación cancelada':'Regreso solicitado';this.error='';this.dirty=false;await this.load()}catch(err){this.sending=false;this.error=connectionProblem(err)+' · Comprueba el plan antes de intentarlo de nuevo.';this.render()}})}
}
customElements.define('vacation-card',VacationCard);
