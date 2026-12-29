const danietaVisual7="ha-card{--ha-card-border-radius:18px;--ha-card-box-shadow:none}ha-card h2{font-weight:650;letter-spacing:-.02em;line-height:1.25}ha-card h3{line-height:1.35;font-weight:600}ha-card :where(input:not([type=checkbox],[type=radio],[type=range],[type=color]),select,textarea){border-radius:11px;max-width:100%;box-sizing:border-box}ha-card :where(button.primary,button[type=submit]){border-radius:12px;min-height:42px;font-weight:600}:is(button,a[href],input,select,textarea,summary,[tabindex]):focus-visible{outline:3px solid var(--primary-color,#008980);outline-offset:2px}.summary section{border:1px solid var(--divider-color);border-radius:15px;padding:12px;box-sizing:border-box;font-variant-numeric:tabular-nums}#rooms summary{padding:11px 0}:host{--d-sea:color-mix(in srgb,#139995 58%,var(--primary-text-color,#162d39));--d-paper:var(--card-background-color,#fff);--d-edge:var(--divider-color,#dce5eb);--d-tint:color-mix(in srgb,#17aba0 12%,var(--d-paper));--primary-color:var(--d-sea);--ha-card-border-radius:18px;--ha-card-box-shadow:none;--ha-card-border-color:var(--d-edge);}ha-card{border-radius:18px}ha-card h2,ha-card h3{letter-spacing:-.02em}ha-card h2{font-size:20px}ha-card :is(button.primary,button[type=submit]):not(:disabled){background:#096b67;color:white;border:1px solid transparent}ha-card :is(button.primary,button[type=submit]):not(:disabled):hover{background:#064f4c}ha-card input[type=checkbox]{accent-color:#08756e}ha-card :is(.panel,.row.card,article.card){border-radius:16px}ha-card :is(summary,.muted,small){line-height:1.45}.chips button:not([aria-pressed=true]),select{background:var(--d-paper)}.chips button[aria-pressed=true]{background:var(--d-tint);color:var(--d-sea);border-color:var(--d-sea)}.summary section{background:var(--d-tint);border-color:transparent}.scene{border-radius:13px}";

function watchDanietaRobotLink(card, link) {
  if(card.link===link)return;
  if(card.link && card.linkChanged){
    for(const ev of ['disconnected','ready'])card.link.removeEventListener?.(ev,card.linkChanged);
  }
  card.link=link;
  if(!link)return;
  card.linkChanged=()=>{if(card.isConnected && card.link===link)card.linkUpdate()};
  for(const ev of ['disconnected','ready'])link.addEventListener?.(ev,card.linkChanged)
}

async function limitedRead(request,ms=25000){
  let timer;
  try{return await Promise.race([request,new Promise((_,reject)=>{
    timer=setTimeout(()=>reject(new Error('timeout')),ms)
  })])}finally{clearTimeout(timer)}
}
const safe=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const labels={unable_to_start_or_resume:'No puede arrancar o reanudar',unable_to_complete_operation:'Limpieza incompleta',command_invalid_in_state:'Orden incompatible',failed_to_find_charging_dock:'No encuentra la base',stuck:'Atascada',dust_bin_missing:'Falta el depósito',dust_bin_full:'Depósito lleno',water_tank_empty:'Sin agua',water_tank_missing:'Falta el tanque',water_tank_lid_open:'Tapa abierta',mop_cleaning_pad_missing:'Falta la mopa',low_battery:'Batería baja',cannot_reach_target_area:'Estancia inaccesible',dirty_water_tank_full:'Agua sucia llena',dirty_water_tank_missing:'Falta depósito de agua sucia',wheels_jammed:'Ruedas bloqueadas',brush_jammed:'Cepillo bloqueado',navigation_sensor_obscured:'Sensor cubierto',cleaning:'Limpiando',paused:'En pausa',returning:'Volviendo',idle:'En espera',docked:'En la base',error:'Error',unknown:'Desconocido',unavailable:'Sin conexión',charging:'Cargando',full_charge:'Carga completa',not_charging:'Sin cargar'};
const icon=i=>`<ha-icon icon="mdi:${i}"></ha-icon>`;
const starts=new WeakMap();
class DanietaRoomba extends HTMLElement{
 constructor(){
   super();this.attachShadow({mode:'open'});this.cfg={};this.rooms=[];this.whole=false;
   this.shadowRoot.addEventListener("click",e=>{const link=e.target.closest('a[href="/mi-casa-yaml/limpieza"]')
   if(link&&!e.button&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey){
     e.preventDefault()
     if(link.pathname!==location.pathname){
       history.pushState({danietaFrom:location.pathname},'',link.pathname)
       window.dispatchEvent(new CustomEvent('location-changed'))
     }
     return
   }
   const b=e.target.closest('button');if(b)this.act(b.dataset.op,b.dataset.room)});
   this.shadowRoot.addEventListener("change",e=>{
     if(this.h?.connection?.connected===false){this.draw();return}
     if(e.target.dataset.pref)return this.pref({op:e.target.dataset.pref,value:e.target.checked});
     const n=Number(e.target.dataset.n),value=e.target.value;
     if(this.cfg.settings&&this.h.user?.is_admin)this.h.callService('input_select','select_option',{entity_id:this.a.defaults[n],option:value}).catch(err=>{this.msg=err.message;this.draw()});
     else this[n]=value;
   });
 }
 connectedCallback(){if(this.h){watchDanietaRobotLink(this,this.h.connection);this.linkUpdate()}}
 disconnectedCallback(){watchDanietaRobotLink(this,null)}
 linkUpdate(){if(this.h)this.hass=this.h}
 setConfig(c){this.cfg=c;this.rooms=c.area?[c.area]:[];this.whole=false;this.draw()}
 ready(){
   return this.h?.connection?.connected!==false&&['idle','docked'].includes(this.state)&&this.a.error_operativo==='no_error'&&['charging','docked','stopped'].includes(this.a.estado_operativo)
 }
 async send(data){
   const key=this.h.connection||this.h;
   const start=['iniciar','favorito'].includes(data.orden);
   if(this.h.connection?.connected===false)throw Error('Sin conexión con Home Assistant');
   if(start){
     if(!this.ready())throw Error('Comprueba el estado del robot');
     if(starts.has(key))throw Error('Ya hay una solicitud de limpieza en curso');
     starts.set(key,true)
   }
   try{await this.h.callService('danieta_roomba','control',data)}
   finally{if(start)setTimeout(()=>starts.delete(key),2000)}
 }
 set hass(h){
   this.h=h;if(this.isConnected)watchDanietaRobotLink(this,h.connection);const s=h.states['sensor.danieta_roomba'];this.a=s?.attributes||{};this.state=s?.state||'unavailable';
   const scenes=h.states['sensor.danieta_escenas_roomba'];
   this.cat=scenes?.attributes||{};
   const sig=JSON.stringify([h.user?.is_admin,h.connection?.connected,this.cfg.area?null:scenes?.last_updated,
     this.state,this.a.error_operativo,this.a.estado_operativo,this.a.areas,
     this.cfg.area?null:[this.a.bateria,this.a.modo,this.a.estado_de_carga_de_la_bateria],
     this.a.defaults?.map(id=>[id,h.states[id]?.state,h.states[id]?.attributes.options])]);
   if(sig!==this.sig){this.sig=sig;this.draw()}
 }
 toggle(id){
   if(this.busy||!Object.hasOwn(this.a.areas||{},id))return;
   this.whole=false;this.rooms=this.rooms.includes(id)?this.rooms.filter(r=>r!==id):[...this.rooms,id];this.draw()
 }
 async act(op,id){
   if(this.busy)return;
   this.msg='';
   if(id&&op)return this.scene(op,id);
   if(id)return this.toggle(id);
   if(op==='cancel')return this.dispatchEvent(new Event('cancel'));
   if(['all','none','whole'].includes(op)){
     this.rooms=op==='all'?Object.keys(this.a.areas||{}):[];this.whole=op==='whole';return this.draw()
   }
   const data={orden:op};
   if(op==='iniciar')Object.assign(data,{areas:[...this.rooms],vivienda:!!this.cfg.quick||this.whole,intensidad:this[0]||'',tipo:this[1]||''});
   this.busy=true;this.draw();
   try{
     await this.send(data);
     this.msg='Orden enviada';
     if(this.cfg.map&&op==='iniciar')this.dispatchEvent(new Event('cancel'));
   }catch(e){this.msg=e?.message||'Orden sin confirmar. Comprueba el estado antes de repetir.'}
   finally{this.busy=false;this.draw()}
 }
 scenes(ready){
   const {quick,map,settings,area}=this.cfg,cat=this.cat;
   if(area)return '';
   const items=cat.items||{},keys=Object.keys(items),pinned=cat.stars||[];
   const order=[...new Set([...(cat.order||[]),...keys])].filter(k=>items[k]);
   const ids=quick?(cat.order||[]).concat(pinned.filter(k=>!cat.order?.includes(k))).filter(k=>pinned.includes(k)):order;
   if(quick&&!ids.length)return '';
   const admin=this.h.user?.is_admin;
   const control=(op,id,glyph,hint,disabled=false)=>`<button data-op="${op}" data-room="${safe(id)}" aria-label="${hint}" title="${hint}" ${disabled||this.busy?'disabled':''}>${icon(glyph)}</button>`;
   const rows=ids.map((id,i)=>{
     const item=items[id],name=safe(item?.name||'Favorito no disponible');
     const run=`<button class="scene" data-op="favorito" data-room="${safe(id)}" ${!item?.available||!ready||this.busy?'disabled':''}>${icon(safe(item?.icon||'star-outline').replace(/^mdi:/,''))}<span>${name}${item?.available?'':' · No disponible'}</span>${icon('play')}</button>`;
     if(quick)return run;
     return `<div class="chips">${settings?`<b style="flex:1">${name}</b>`:run}
       ${item.button?control('info',id,'information-outline','Ver detalle'):''}
       ${admin&&!map?control('star',id,pinned.includes(id)?'star':'star-outline',pinned.includes(id)?'Quitar de Inicio':'Destacar en Inicio')+control('up',id,'chevron-up','Subir',i===0)+control('down',id,'chevron-down','Bajar',i===ids.length-1):''}</div>`
   }).join('');
   if(quick)return `<div class="chips">${rows}</div>`;
   const prefs=settings&&admin?['confirm','alerts'].map((key,i)=>`<label class="chips"><input type="checkbox" data-pref="${key}" ${cat[key]?'checked':''}>${i?'Avisos de mantenimiento en Danieta':'Confirmar favoritos en paneles y plano'}</label>`).join(''):'';
   const content=`<div class="scenes">${prefs}${rows||'<small>Sin escenas disponibles. Comprueba Roomba+ o espera su sincronización.</small>'}</div>`;
   if(map)return `<details id="scenes" ${this.expanded?'open':''}><summary>★ Escenas de limpieza · ${ids.length}</summary>${content}</details>`;
   return `<div><b>Escenas de limpieza</b>${admin?'<p><small>La estrella muestra la escena en Inicio. Las flechas cambian el orden.</small></p>':''}${content}</div>`
 }
 async pref(data){
   if(!this.h.user?.is_admin||this.h.connection?.connected===false)return;
   try{await this.h.callService('danieta_roomba','preferencias',data)}
   catch(e){this.msg=e.message;this.draw()}
 }
 async scene(op,id){
   const item=this.cat.items?.[id];
   if(op==='info'&&item?.button)return this.dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:item.button},bubbles:true,composed:true}));
   if(op!=='favorito')return this.pref({op,id});
   if(!item?.available||this.busy)return;
   if(this.cat.confirm!==false&&!window.confirm('¿Iniciar «'+item.name+'» con los ajustes de Roomba Home?'))return;
   this.busy=true;this.draw();
   try{
     await this.send({orden:'favorito',favorite_id:id});
     this.msg='Favorito enviado';
     if(this.cfg.map)this.dispatchEvent(new Event('cancel'));
   }catch(e){this.msg=e?.message||'Favorito sin confirmar. Comprueba el estado antes de repetir.'}
   finally{this.busy=false;this.draw()}
 }

 draw(){
   if(!this.h)return;
   const {quick,map,area,settings}=this.cfg,a=this.a,s=this.state,areas=a.areas||{},count=this.rooms.length;
   const ready=this.ready();
   const btn=(op,i,t='',active=false,disabled=false,desc=t)=>`<button data-op="${op}" title="${desc}" aria-label="${desc}" class="${active?'active':''}" ${disabled||this.busy?'disabled':''}>${icon(i)}${t}</button>`;
   const modes=(a.defaults||[]).map((id,n)=>{
     const helper=this.h.states[id];
     return `<label>${safe(helper?.attributes.friendly_name)}<select data-n="${n}">${(helper?.attributes.options||[]).map(v=>`<option ${v===(this[n]||helper.state)?'selected':''}>${safe(v)}</option>`).join('')}</select></label>`
   }).join('');
   const battery=Number.isFinite(Number(a.bateria))?a.bateria+' %':'—';
   const fault=a.error_operativo&&a.error_operativo!=='no_error';
   const head=`<div class="row"><a href="/mi-casa-yaml/limpieza" style="color:${fault||s==='unavailable'?'#ed887c':s==='cleaning'?'#45cfa7':'var(--d-sea)'}">${icon('robot-vacuum')} Roomba</a><span>${labels[s]||safe(s)} · ${battery}</span></div>`;
   const commands=(s==='cleaning'?btn('pausar','pause','Pausa'):s==='paused'?btn('reanudar','play','Reanudar'):quick?btn('iniciar','play','Toda la casa',true,!ready,'Iniciar en toda la vivienda'):'')+
     (!quick&&['paused','returning','cleaning'].includes(s)?btn('detener','stop','Detener'):'')+btn('base','home-import-outline','Base',false,!['paused','cleaning','idle'].includes(s));
   const chips=Object.entries(areas).map(([id,name])=>`<button data-room="${safe(id)}" aria-pressed="${this.rooms.includes(id)}">${this.rooms.includes(id)?icon('check'):''}${safe(name)}</button>`).join('');
   this.shadowRoot.innerHTML=`<style>
   :host{display:block;color:var(--primary-text-color);font-size:14px}
   ha-card{display:grid;min-width:0;gap:${map?8:12}px;padding:${quick||area?'12':'16'}px;border-radius:18px}
   .row,.chips{display:flex;align-items:center;gap:7px;flex-wrap:wrap}.row{justify-content:space-between}
   a,button{display:inline-flex;align-items:center;justify-content:center;gap:5px;text-decoration:none;font-weight:650}
   ha-icon{--mdc-icon-size:19px}button,select{font:inherit;color:inherit;background:var(--secondary-background-color);border:1px solid var(--divider-color);border-radius:12px;padding:7px 9px;min-height:${map?36:40}px;cursor:pointer}
   button:hover{border-color:var(--d-sea)}button:disabled{opacity:.45;cursor:default}
   [aria-pressed=true]{background:#184e48;color:#e5fff8;border-color:#51d9b7}
   .active{background:#096b67;color:white;font-weight:700;flex:1}
   label{min-width:0;flex:1 1 115px;font-size:12px}select{box-sizing:border-box;display:block;width:100%;margin-top:5px;font-size:14px}
   small{font-size:13px;color:var(--secondary-text-color)}strong{color:var(--error-color)}
   .scene{flex:1;min-width:120px;justify-content:space-between}.scene span{overflow-wrap:anywhere;flex:1;text-align:left}.scene ha-icon:first-child,summary{color:var(--primary-color)}.scenes{display:grid;gap:10px;margin-top:8px}summary{cursor:pointer;padding:9px 0;font-weight:650}
   #scenes{background:var(--secondary-background-color);border-radius:13px;padding:2px 10px}
   #scenes summary{color:var(--primary-text-color)}
   #scenes .scenes{padding-bottom:10px}#scenes button{background:var(--card-background-color)}
   #rooms summary{font-weight:500;line-height:1.4;padding:3px 0}
   ${map?'label{flex:1 1 124px}select{font-size:13px;padding:6px}button{padding:6px;font-size:13px}.chips{gap:4px}':''}input[type=checkbox]{width:19px;height:19px;accent-color:var(--primary-color)}
   ${danietaVisual7}</style><ha-card>${settings?'<b>Roomba · Valores predeterminados</b>':area?'<b>Limpiar esta estancia</b>':head}
   ${settings||area||map&&ready?'':`<div class="chips">${commands}${quick?'<a href="/mi-casa-yaml/limpieza" aria-label="Abrir Roomba">'+icon('chevron-right')+'</a>':''}</div>`}
   ${settings||quick||area?'':`<small>${labels[a.estado_de_carga_de_la_bateria]||'Carga desconocida'} · ${safe(a.modo)}</small>`}
   ${fault&&!settings?`<strong>${safe(labels[a.error_operativo]||a.error_operativo.replaceAll('_',' '))}</strong>`:''}
   ${settings||quick||area?'':`<div class="row"><b>${this.whole?'Toda la vivienda':count+' de '+Object.keys(areas).length+' estancias'}</b>${map?btn('cancel','close','Cancelar'):''}</div>
   ${map?this.scenes(ready):''}
   <div class="chips">${btn('whole','home','Vivienda',this.whole)}${btn('all','check-all','Todas las vinculadas')}${btn('none','close','Ninguna')}</div>
   ${map?`<details id="rooms" ${this.openRooms?'open':''}><summary>${this.whole?'Toda la vivienda':count?this.rooms.map(id=>safe(areas[id])).join(' · '):'Elegir en el plano o ver lista'}</summary><div class="chips">${chips}</div></details>`:`<div class="chips">${chips||'Sin áreas vinculadas'}</div>`}`}
   ${quick?'':`<div class="row">${modes}</div>`}
   ${settings||quick?'':btn('iniciar','play',this.whole?'Limpiar toda la vivienda':'Iniciar limpieza',true,!ready||(!count&&!this.whole)||this.rooms.some(r=>!areas[r]))}
   ${map?'':this.scenes(ready)}
   ${this.msg?`<span role="status">${safe(this.msg)}</span>`:''}</ha-card>`;
   const scenes=this.shadowRoot.querySelector('#scenes');
   const roomList=this.shadowRoot.querySelector('#rooms');
   if(roomList)roomList.ontoggle=()=>this.openRooms=roomList.open;
   if(scenes)scenes.ontoggle=()=>this.expanded=scenes.open;
   if(this.busy)for(const el of this.shadowRoot.querySelectorAll('button,select,input'))el.disabled=true;
   if(this.h.connection?.connected===false){
     for(const el of this.shadowRoot.querySelectorAll('button[data-op]:not([data-op="cancel"]),select,input'))el.disabled=true;
     this.shadowRoot.querySelector('ha-card').insertAdjacentHTML('beforeend','<strong role="status">Sin conexión con Home Assistant</strong>')
   }
   if(map){
     const key=JSON.stringify([this.whole,this.rooms,this.a.areas]);
     if(key!==this.lastSelection){this.lastSelection=key;this.dispatchEvent(new Event('selection'))}
   }
 }
}
if(!customElements.get('danieta-roomba'))customElements.define('danieta-roomba',DanietaRoomba);
const resultName=k=>({completed:'Completada',cancelled:'Cancelada',canceled:'Cancelada',stuck:'Atascada',failed:'Fallida',aborted:'Interrumpida'}[k]||k);
class RoombaInfo extends HTMLElement{
 constructor(){
   super();this.attachShadow({mode:'open'});
   this.shadowRoot.addEventListener('click',e=>{
     const b=e.target.closest('button');
     if(!b)return;
     if(b.dataset.part)return this.maintain(b.dataset.part);
     if(b.dataset.dismiss){this.clearMap();this.draw();return}
     if(b.dataset.record)return this.lastMap(this.records?.[Number(b.dataset.record)]);
     if(b.dataset.id)this.dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:b.dataset.id},bubbles:true,composed:true}));
     else if(b.dataset.load)this.load();
   })
 }
 setConfig(c){this.kind=c.kind}
 resetButton(s){
   const part=s?.attributes.part_id;
   if(!this.h.user?.is_admin||!/^[0-9]+$/.test(String(part)))return;
   const id=s.entity_id.replace(/sensor\.(.+)_prime_part_\d+$/, 'button.$1_part_done_'+part);
   const button=this.h.states[id];
   if(id.startsWith('button.')&&button&&button.state!=='unavailable')return id
 }
 async maintain(id){
   const s=this.h.states[id],target=this.resetButton(s);
   if(this.pending||!target||this.h.connection?.connected===false||!window.confirm(`¿Has completado el mantenimiento de «${s.attributes.friendly_name}»? Se reiniciará su contador en iRobot. Confirma solo si ya has realizado la tarea.`))return;
   this.pending=true;this.draw();
   try{
     await this.h.callService('button','press',{entity_id:target});
     this.note='Mantenimiento comunicado. Esperando sincronización de iRobot.';
   }catch(e){this.note=e.message||'No se pudo confirmar el mantenimiento'}
   finally{this.pending=false;this.draw()}
 }
 setConfig(c){
   if(this.kind===c.kind)return;
   this.release();this.kind=c.kind;
   this.records=null;this.updated='';this.loaded=false;this.error='';this.note='';this.lastMission=null;
   if(this.isConnected&&this.h)this.refresh()
 }
 connectedCallback(){
   watchDanietaRobotLink(this,this.h?.connection);
   this.wake=()=>{
     clearTimeout(this.timer);this.timer=null;
     if(!document.hidden){this.nextMap=0;this.logKey=null;this.sig=null;this.refresh()}
   };
   document.addEventListener('visibilitychange',this.wake);
   this.wake()
 }
 disconnectedCallback(){
   watchDanietaRobotLink(this,null);
   document.removeEventListener('visibilitychange',this.wake);
   this.release()
 }
 release(){
   this.seq=(this.seq||0)+1;
   clearTimeout(this.timer);this.timer=null;clearTimeout(this.rollover);
   if(this.loading)this.loaded=false;
   this.loading=false;this.sig=null;this.logKey=null;
   this.clearMap();
   this.shadowRoot.replaceChildren()
 }
 clearMap(){
   this.mapSeq=(this.mapSeq||0)+1;
   this.controller?.abort();this.controller=null;
   if(this.lastURL)URL.revokeObjectURL(this.lastURL);
   clearTimeout(this.expiry);this.mapTitle='';this.fetching=false;this.lastURL=null;this.mapNote=''
 }
 recent(r){
   const age=Date.now()-Date.parse(r?.ended_at);
   return age>=0&&age<604800000&&r.id!=null&&String(r.id).length>0&&!['.','..','latest'].includes(String(r.id))
 }
 async lastMap(r){
   if(this.h.connection?.connected===false||this.fetching||!this.cat.plus||!this.isConnected||this.kind!=='history'||!this.recent(r))return;
   this.clearMap();
   const token=this.mapSeq,ctrl=this.controller=new AbortController();
   this.mapTitle='Cobertura · '+new Date(r.ended_at).toLocaleString('es-ES');
   this.expiry=setTimeout(()=>{this.clearMap();this.logKey=null;this.draw()},Math.max(1,Date.parse(r.ended_at)+604800000-Date.now()));
   const deadline=setTimeout(()=>ctrl.abort(),25000);
   this.fetching=true;this.mapNote='Cargando cobertura…';this.draw();
   this.shadowRoot.querySelector('#archive').scrollIntoView({block:'nearest'});
   try{
     const entry=await limitedRead(this.h.callWS({type:'config/entity_registry/get',entity_id:this.cat.plus}));
     if(token!==this.mapSeq)return;
     if(!entry.config_entry_id)throw Error();
     const res=await this.h.fetchWithAuth('/api/roomba_plus/'+encodeURIComponent(entry.config_entry_id)+'/missions/'+encodeURIComponent(String(r.id))+'/map.png',{signal:ctrl.signal});
     if(token!==this.mapSeq)return;
     if(res.status===404){this.mapNote='Roomba+ no ofrece cobertura para esta misión. Puedes consultar los mapas en vivo.';return}
     if(res.status===409){this.mapNote='El mapa recibido no coincide con esta misión.';return}
     if(!res.ok||!res.headers.get('Content-Type')?.startsWith('image/png'))throw Error();
     const blob=await res.blob();
     if(token===this.mapSeq&&this.isConnected&&this.recent(r)){this.mapNote='';this.lastURL=URL.createObjectURL(blob)}
   }catch{if(token===this.mapSeq)this.mapNote='No se pudo consultar la cobertura de la misión.'}
   finally{clearTimeout(deadline);if(token===this.mapSeq){this.fetching=false;this.draw()}}
 }
 set hass(h){
   if(this.h&&(this.h.connection!==h.connection||this.h.user?.id!==h.user?.id)){
     this.release();this.loaded=false;this.records=null;this.updated='';this.error='';this.lastMission=null
   }
   this.h=h;if(this.isConnected)watchDanietaRobotLink(this,h.connection);this.refresh()
 }
 linkUpdate(){this.refresh()}
 refresh(){
   const h=this.h;
   if(h && this.isConnected){
     const offline=h.connection?.connected===false;
     if(offline!==this.offline){
       this.offline=offline;this.sig=null;this.logKey=null;this.nextMap=0;
       clearTimeout(this.timer);this.timer=null;
       if(offline){
         if(this.loading){this.seq++;this.loading=false;this.loaded=false}
         if(this.fetching)this.clearMap()
       } else if(this.error){this.loaded=false}
     }
   }
   if(!h||!this.kind||!this.isConnected||document.hidden)return;
   this.cat=h.states['sensor.danieta_escenas_roomba']?.attributes||{};
   const care=this.kind==='care',maps=this.kind==='maps';
   const ids=care?[...(this.cat.care||[]),'sensor.danieta_roomba']:maps?this.cat.maps:this.cat.stats;
   let rows=(ids||[]).map(id=>h.states[id]).filter(Boolean);
   if(maps){
     this.layers=rows;
     if(!rows.some(s=>s.entity_id===this.layer)){
       this.layer=(rows.find(s=>!['unavailable','unknown'].includes(s.state)&&s.attributes.entity_picture)||rows[0])?.entity_id;
     }
     rows=rows.filter(s=>s.entity_id===this.layer);
   }
   const mission=h.states['sensor.bicho_last_mission']?.state;
   if(mission&&!['unknown','unavailable'].includes(mission)&&mission!==this.lastMission){
     if(this.lastMission!=null){
       this.clearMap();
       if(this.kind==='history'){this.loaded=false;this.seq++;this.loading=false}
     }
     this.lastMission=mission
   }
   const sig=JSON.stringify([h.user?.is_admin,this.cat.plus,this.lastMission,h.locale?.language,maps?this.layers.map(x=>[x.entity_id,x.attributes.friendly_name]):null,rows.map(s=>[
     s.entity_id,s.state,s.attributes.friendly_name,s.attributes.unit_of_measurement,
     maps?s.attributes.entity_picture:null,care?this.resetButton(s):null,
     s.entity_id==='sensor.danieta_roomba'?s.attributes.error_operativo:null
   ])]);
   if(sig!==this.sig){
     if(maps&&!this.offline&&rows.length&&this.rows?.[0]?.entity_id===rows[0].entity_id&&this.hadMap&&this.nextMap>performance.now()&&this.sig!=null&&rows.every(s=>!['unavailable','unknown'].includes(s.state))){
       if(!this.timer)this.timer=setTimeout(()=>{this.timer=null;this.refresh()},Math.ceil(this.nextMap-performance.now()));
       return
     }
     this.sig=sig;this.rows=rows;
     if(maps){this.hadMap=!!rows[0]?.attributes.entity_picture&&!["unknown","unavailable"].includes(rows[0]?.state);this.nextMap=performance.now()+20000;}
     this.draw()
   }
   if(this.kind==='history'&&this.cat.plus&&!this.loaded)this.load()
 }
 async load(){
   if(this.h.connection?.connected===false||this.loading||!this.cat.plus||!this.isConnected||document.hidden)return;
   const seq=++this.seq;
   this.loaded=this.loading=true;this.error='';this.draw();
   try{
     const response=await limitedRead(this.h.callWS({type:'call_service',domain:'roomba_plus',service:'get_missions',service_data:{entity_id:this.cat.plus,limit:200,days:30},return_response:true}));
     if(seq!==this.seq)return;
     if(!Array.isArray(response?.response?.missions))throw Error();
     this.clearMap();this.records=response.response.missions;
     this.updated=new Date().toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})
   }catch(e){if(seq===this.seq)this.error='Historial sin actualizar. Comprueba Roomba+.'}
   finally{if(seq===this.seq){this.loading=false;this.draw()}}
 }

 stats(days){
   const rows=this.records.filter(r=>Date.parse(r.ended_at)>=Date.now()-days*86400000);
   const sum=(k,f,u)=>{
     const values=rows.map(r=>r[k]).filter(Number.isFinite);
     return values.length?`${Math.round(values.reduce((a,b)=>a+b,0)*f)} ${u}${values.length<rows.length?'*':''}`:'—'
   };
   const rooms=new Map(),results=new Map();
   for(const r of rows){
     for(const name of new Set(r.cleaned_rooms||[]))rooms.set(name,(rooms.get(name)||0)+1);
     if(r.result)results.set(resultName(r.result),(results.get(resultName(r.result))||0)+1)
   }
   const list=m=>[...m].map(([k,v])=>safe(k)+' × '+v).join(' · ');
   return `<section><b>${days} días · ${rows.length} ${rows.length===1?"misión":"misiones"}</b><p>${sum('area_sqft',.09290304,'m²')} · ${sum('duration_min',1,'min')}</p><small>${list(results)}<br>${list(rooms)}</small></section>`
 }
 history(){
   const list=this.records||[];
   return `<div class="row"><b>Misiones</b><button data-load="1" ${this.loading?'disabled':''}>${this.loading?'Consultando…':'Actualizar'}</button></div>
   <small role="status">${this.error?safe(this.error)+' ':''}${this.updated?'Última lectura · '+this.updated:''}</small>
   ${!list.length?(this.loading?'Consultando misiones…':this.error?'':'Sin misiones registradas en 30 días'):`
    <div class="summary">${this.stats(7)}${this.stats(30)}</div>
    <small>* Suma parcial cuando faltan mediciones. Máximo 200 misiones. Puedes consultar la cobertura de los últimos 7 días si iRobot la facilita.</small>
    <div class="log">${list.map((r,i)=>`<article><b>${new Date(r.ended_at).toLocaleString('es-ES',{dateStyle:'medium',timeStyle:'short'})} · ${safe(resultName(r.result)||'Sin resultado')}</b>
      <p>${Number.isFinite(r.duration_min)?r.duration_min+' min':'—'} · ${Number.isFinite(r.area_sqft)?(r.area_sqft*.09290304).toFixed(1)+' m²':'—'}</p>
      <small>${safe(r.cleaned_rooms?.join(' · '))}</small>${this.recent(r)?`<div><button data-record="${i}">Consultar cobertura</button></div>`:''}</article>`).join('')}</div>`}`
 }
 draw(){
   if(!this.isConnected||!this.rows||document.hidden){this.sig=null;return}
   const root=this.shadowRoot,care=this.kind==='care',maps=this.kind==='maps';
   if(!root.querySelector('ha-card')){
     root.innerHTML=`<style>
     :host{display:block;min-width:0}ha-card{display:grid;gap:12px;padding:16px;border-radius:18px;min-width:0}
     button,section,select{box-sizing:border-box;min-height:44px;padding:11px;border:0;border-radius:12px;background:var(--secondary-background-color);font:inherit;color:inherit;text-align:left;overflow-wrap:anywhere;min-width:0}
     button,select{cursor:pointer}button:disabled{opacity:.55;cursor:default}
     .row,.summary{display:flex;gap:9px;justify-content:space-between;align-items:center;flex-wrap:wrap}.summary section{flex:1 1 125px}
     small{color:var(--secondary-text-color);line-height:1.55}.log{max-height:420px;overflow:auto;overscroll-behavior:contain}
     article{padding:12px 0;border-bottom:1px solid var(--divider-color)}p{margin:5px 0}
     img{display:block;width:100%;max-height:360px;object-fit:contain}
     .warn{color:var(--error-color);outline:1px solid}
     #live,#archive,#missions{display:grid;gap:8px;min-width:0}
     #live>div{display:grid;gap:6px;min-width:0}#live button{width:100%}
     [hidden],#archive:empty,#missions:empty{display:none!important}
     select{width:100%}button:focus-visible,select:focus-visible{outline:2px solid var(--primary-color)}
     ${danietaVisual7}</style><ha-card><div id="missions"></div><div id="archive"></div><b>${care?'Mantenimiento y estación':maps?'Mapas en vivo':'Actividad y acumulados'}</b>
     ${care?'<small>Los contadores indican los usos o las horas restantes que comunica iRobot.</small><small id="note" role="status"></small>':''}
     ${maps?'<select id="layer" aria-label="Mapa que quieres ver"></select>':''}<div id="live"></div></ha-card>`
   }
   if(care)root.querySelector('#note').textContent=this.note||'';
   const live=root.querySelector('#live');
   let info=root.querySelector('#network');
   if(!info){info=document.createElement('small');info.id='network';info.setAttribute('role','status');root.querySelector('ha-card').prepend(info)}
   info.hidden=!this.offline;
   info.textContent=this.offline?'Sin conexión · Datos sin actualizar':'';
   if(maps)root.querySelector('#layer').disabled=this.offline;
   if(maps){
     const layer=root.querySelector('#layer');
     const options=this.layers.map(s=>'<option value="'+safe(s.entity_id)+'">'+safe((s.attributes.friendly_name||s.entity_id).replace(/^Bicho /i,''))+'</option>').join('');
     if(layer.key!==options){layer.innerHTML=options;layer.key=options}
     layer.hidden=this.layers.length<2;
     layer.value=this.layer||'';
     layer.onchange=()=>{this.layer=layer.value;this.sig=null;this.nextMap=0;this.logKey=null;this.sig=null;this.refresh()}
   }
   const existing=new Map([...live.children].map(node=>[node.dataset.key,node]));
   let i=0;
   for(const s of this.rows){
     const a=s.attributes,id=s.entity_id;
     const name=(a.friendly_name||id).replace(/^Bicho /i,'').replace(/^Mantenimiento – /,'').trim();
     const robot=id==='sensor.danieta_roomba';
     const missing=['unknown','unavailable'].includes(s.state);
     const flagged=a.part_id!=null&&s.state==='0'?true:robot?a.error_operativo!=='no_error':this.cat.care?.slice(0,2).includes(id)&&s.state==='on';
     const formatted=missing?labels[s.state]:robot?(flagged?labels[a.error_operativo]||a.error_operativo||'Sin datos':'Sin errores'):this.h.formatEntityState?.(s)||s.state;
     const value=String(formatted).replace(/pad washes?$/,'lavados').replace(/evacuations?$/,'vaciados').replace(/routines?$/,'rutinas');
     let slot=existing.get(id);
     if(!slot){
       slot=document.createElement('div');slot.dataset.key=id;
       slot.innerHTML='<button><div class="row"><span></span><b></b></div></button>';
       slot.firstElementChild.dataset.id=id
     }
     existing.delete(id);
     if(live.children[i]!==slot)live.insertBefore(slot,live.children[i]||null);
     i++;
     const btn=slot.firstElementChild;
     btn.classList.toggle('warn',!!flagged);
     const put=(q,t)=>{const el=btn.querySelector(q);if(el.textContent!==t)el.textContent=t};
     put('span',robot?'Estado operativo · Matter':name);put('b',value);
     let img=btn.querySelector('img');
     if(maps&&a.entity_picture&&!missing&&!this.offline){
       const url=this.h.hassUrl(a.entity_picture);
       if(!img){img=document.createElement('img');img.loading='lazy';img.decoding='async';btn.prepend(img)}
       img.alt=name;
       if(img.getAttribute('src')!==url){
         img.onerror=()=>{if(img.isConnected&&img.getAttribute('src')===url&&!this.offline){
           info.textContent='Mapa sin actualizar. Se mostrará la siguiente imagen disponible.';info.hidden=false
         }};
         img.onload=()=>{if(img.isConnected&&!this.offline)info.hidden=true};
         img.src=url
       }
     }else img?.remove();
     let action=slot.querySelector('[data-part]');
     if(care&&this.resetButton(s)){
       if(!action){
         action=document.createElement('button');action.dataset.part=id;action.textContent='Registrar mantenimiento…';
         action.style.color='var(--primary-color)';slot.append(action)
       }
       action.disabled=!!this.pending||missing||this.offline
     }else action?.remove()
   }
   existing.forEach(node=>node.remove());
   if(!i){live.innerHTML='<small>Sin información de Roomba+</small>'}
   if(this.kind==='history'){
     const key=[this.records,this.loading,this.error,this.updated];
     if(!this.logKey||key.some((v,i)=>this.logKey[i]!==v)){
       const node=root.querySelector('#missions'),scroll=node.querySelector('.log')?.scrollTop||0;
       node.innerHTML=this.history();
       clearTimeout(this.rollover);
       const left=(this.records||[]).filter(r=>this.recent(r)).map(r=>Date.parse(r.ended_at)+604800000-Date.now());
       if(left.length)this.rollover=setTimeout(()=>{this.logKey=null;this.draw()},Math.max(1,Math.min(...left)+20));
       const log=node.querySelector('.log');if(log)log.scrollTop=scroll;
       node.querySelectorAll('[data-load],[data-record]').forEach(b=>b.disabled=!!this.offline||!!(b.dataset.load&&this.loading));
       this.logKey=key
     }
   }
   if(this.kind==='history'){
     const archive=root.querySelector('#archive');
     const key=[this.lastURL,this.mapNote,this.mapTitle,this.fetching].join('|');
     if(archive.key!==key){
       archive.key=key;
       archive.innerHTML=this.mapTitle?`<div class="row"><b>${safe(this.mapTitle)}</b><button data-dismiss="1">Cerrar</button></div><small role="status">${safe(this.mapNote)}</small>${this.lastURL?`<img alt="Cobertura de la misión" src="${safe(this.lastURL)}">`:''}`:'';
     }
   }
 }

}
if(!customElements.get('danieta-roomba-info'))customElements.define('danieta-roomba-info',RoombaInfo);





