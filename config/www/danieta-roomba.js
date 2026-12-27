const safe=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const labels={unable_to_start_or_resume:'No puede arrancar o reanudar',unable_to_complete_operation:'Limpieza incompleta',command_invalid_in_state:'Orden incompatible',failed_to_find_charging_dock:'No encuentra la base',stuck:'Atascada',dust_bin_missing:'Falta el depósito',dust_bin_full:'Depósito lleno',water_tank_empty:'Sin agua',water_tank_missing:'Falta el tanque',water_tank_lid_open:'Tapa abierta',mop_cleaning_pad_missing:'Falta la mopa',low_battery:'Batería baja',cannot_reach_target_area:'Estancia inaccesible',dirty_water_tank_full:'Agua sucia llena',dirty_water_tank_missing:'Falta depósito de agua sucia',wheels_jammed:'Ruedas bloqueadas',brush_jammed:'Cepillo bloqueado',navigation_sensor_obscured:'Sensor cubierto',cleaning:'Limpiando',paused:'En pausa',returning:'Volviendo',idle:'En espera',docked:'En la base',error:'Error',unknown:'Desconocido',unavailable:'Sin conexión',charging:'Cargando',full_charge:'Carga completa',not_charging:'Sin cargar'};
const icon=i=>`<ha-icon icon="mdi:${i}"></ha-icon>`;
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
     if(e.target.dataset.pref)return this.pref({op:e.target.dataset.pref,value:e.target.checked});
     const n=Number(e.target.dataset.n),value=e.target.value;
     if(this.cfg.settings)this.h.callService('input_select','select_option',{entity_id:this.a.defaults[n],option:value}).catch(err=>{this.msg=err.message;this.draw()});
     else this[n]=value;
   });
 }
 setConfig(c){this.cfg=c;if(c.area)this.rooms=[c.area];this.draw()}
 set hass(h){
   this.h=h;const s=h.states['sensor.danieta_roomba'];this.a=s?.attributes||{};this.state=s?.state||'unavailable';
   const scenes=h.states['sensor.danieta_escenas_roomba'];
   this.cat=scenes?.attributes||{};
   const sig=JSON.stringify([scenes?.last_updated,s?.last_updated,this.a.defaults?.map(id=>h.states[id]?.state)]);
   if(sig!==this.sig){this.sig=sig;this.draw()}
 }
 toggle(id){
   if(!Object.hasOwn(this.a.areas||{},id))return;
   this.whole=false;this.rooms=this.rooms.includes(id)?this.rooms.filter(r=>r!==id):[...this.rooms,id];this.draw()
 }
 async act(op,id){
   if(this.busy)return;
   this.msg='';
   if(id&&op)return this.scene(op,id);
   if(id)return this.toggle(id);
   if(op==='cancel')return this.dispatchEvent(new Event('cancel'));
   if(['all','none','whole'].includes(op)){
     this.rooms=op==='all'?Object.keys(this.a.areas):[];this.whole=op==='whole';return this.draw()
   }
   const data={orden:op};
   if(op==='iniciar')Object.assign(data,{areas:this.rooms,vivienda:!!this.cfg.quick||this.whole,intensidad:this[0]||'',tipo:this[1]||''});
   this.busy=true;this.draw();
   try{
     await this.h.callService('danieta_roomba','control',data);
     this.msg='Orden enviada';
     if(this.cfg.map&&op==='iniciar')this.dispatchEvent(new Event('cancel'));
   }catch(e){this.msg=e.message||'No se pudo enviar la orden'}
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
     await this.h.callService('danieta_roomba','control',{orden:'favorito',favorite_id:id});
     this.msg='Favorito enviado';
     if(this.cfg.map)this.dispatchEvent(new Event('cancel'));
   }catch(e){this.msg=e.message||'No se pudo enviar la escena'}
   finally{this.busy=false;this.draw()}
 }

 draw(){
   if(!this.h)return;
   const {quick,map,area,settings}=this.cfg,a=this.a,s=this.state,areas=a.areas||{},count=this.rooms.length;
   const ready=['idle','docked'].includes(s)&&a.error_operativo==='no_error'&&['charging','docked','stopped'].includes(a.estado_operativo);
   const btn=(op,i,t='',active=false,disabled=false,desc=t)=>`<button data-op="${op}" title="${desc}" aria-label="${desc}" class="${active?'active':''}" ${disabled||this.busy?'disabled':''}>${icon(i)}${t}</button>`;
   const modes=(a.defaults||[]).map((id,n)=>{
     const helper=this.h.states[id];
     return `<label>${safe(helper?.attributes.friendly_name)}<select data-n="${n}">${(helper?.attributes.options||[]).map(v=>`<option ${v===(this[n]||helper.state)?'selected':''}>${safe(v)}</option>`).join('')}</select></label>`
   }).join('');
   const battery=Number.isFinite(Number(a.bateria))?a.bateria+' %':'—';
   const fault=a.error_operativo&&a.error_operativo!=='no_error';
   const head=`<div class="row"><a href="/mi-casa-yaml/limpieza" style="color:${fault||s==='unavailable'?'#ed887c':s==='cleaning'?'#45cfa7':'#dea636'}">${icon('robot-vacuum')} Roomba</a><span>${labels[s]||safe(s)} · ${battery}</span></div>`;
   const commands=(s==='cleaning'?btn('pausar','pause','Pausa'):s==='paused'?btn('reanudar','play','Reanudar'):quick?btn('iniciar','play','Iniciar',true,!ready,'Iniciar en toda la vivienda'):'')+
     (!quick&&['paused','returning','cleaning'].includes(s)?btn('detener','stop','Detener'):'')+btn('base','home-import-outline','Base',false,!['paused','cleaning','idle'].includes(s));
   const chips=Object.entries(areas).map(([id,name])=>`<button data-room="${safe(id)}" aria-pressed="${this.rooms.includes(id)}">${this.rooms.includes(id)?icon('check'):''}${safe(name)}</button>`).join('');
   this.shadowRoot.innerHTML=`<style>
   :host{display:block;color:var(--primary-text-color);font-size:14px}
   ha-card{display:grid;min-width:0;gap:${map?8:12}px;padding:${quick||area?'12':'16'}px;border-radius:18px}
   .row,.chips{display:flex;align-items:center;gap:7px;flex-wrap:wrap}.row{justify-content:space-between}
   a,button{display:inline-flex;align-items:center;justify-content:center;gap:5px;text-decoration:none;font-weight:650}
   ha-icon{--mdc-icon-size:19px}button,select{font:inherit;color:inherit;background:var(--secondary-background-color);border:1px solid var(--divider-color);border-radius:12px;padding:7px 9px;min-height:${map?36:40}px;cursor:pointer}
   button:hover{border-color:#d7a338}button:disabled{opacity:.45;cursor:default}
   [aria-pressed=true]{background:#184e48;color:#e5fff8;border-color:#51d9b7}
   .active{background:#ffd36a;color:#202633;font-weight:700;flex:1}
   label{min-width:0;flex:1 1 115px;font-size:12px}select{box-sizing:border-box;display:block;width:100%;margin-top:5px;font-size:14px}
   small{font-size:13px;color:var(--secondary-text-color)}strong{color:var(--error-color)}
   .scene{flex:1;min-width:120px;justify-content:space-between}.scene span{overflow-wrap:anywhere;flex:1;text-align:left}.scene ha-icon:first-child,summary{color:var(--primary-color)}.scenes{display:grid;gap:10px;margin-top:8px}summary{cursor:pointer;padding:9px 0;font-weight:650}
   #scenes{background:var(--secondary-background-color);border-radius:13px;padding:2px 10px}
   #scenes summary{color:var(--primary-text-color)}
   #scenes .scenes{padding-bottom:10px}#scenes button{background:var(--card-background-color)}
   #rooms summary{font-weight:500;line-height:1.4;padding:3px 0}
   ${map?'label{flex:1 1 124px}select{font-size:13px;padding:6px}button{padding:6px;font-size:13px}.chips{gap:4px}':''}input[type=checkbox]{width:19px;height:19px;accent-color:var(--primary-color)}
   </style><ha-card>${settings?'<b>Roomba · Valores predeterminados</b>':area?'<b>Limpiar esta estancia</b>':head}
   ${settings||area||map&&ready?'':`<div class="chips">${commands}${quick?'<a href="/mi-casa-yaml/limpieza" aria-label="Abrir Roomba">'+icon('chevron-right')+'</a>':''}</div>`}
   ${settings||quick||area?'':`<small>${labels[a.estado_de_carga_de_la_bateria]||'Carga desconocida'} · ${safe(a.modo)}</small>`}
   ${fault&&!settings?`<strong>${safe(labels[a.error_operativo]||a.error_operativo.replaceAll('_',' '))}</strong>`:''}
   ${settings||quick||area?'':`<div class="row"><b>${this.whole?'Toda la vivienda':count+' de '+Object.keys(areas).length+' estancias'}</b>${map?btn('cancel','close','Cancelar'):''}</div>
   ${map?this.scenes(ready):''}
   <div class="chips">${btn('whole','home','Vivienda',this.whole)}${btn('all','check-all','Todas')}${btn('none','close','Ninguna')}</div>
   ${map?`<details id="rooms" ${this.openRooms?'open':''}><summary>${this.whole?'Toda la vivienda':count?this.rooms.map(id=>safe(areas[id])).join(' · '):'Elegir en el plano o ver lista'}</summary><div class="chips">${chips}</div></details>`:`<div class="chips">${chips||'Sin áreas vinculadas'}</div>`}`}
   ${quick?'':`<div class="row">${modes}</div>`}
   ${settings||quick?'':btn('iniciar','play',this.whole?'Limpiar toda la vivienda':'Iniciar limpieza',true,!ready||(!count&&!this.whole)||this.rooms.some(r=>!areas[r]))}
   ${map?'':this.scenes(ready)}
   ${this.msg?`<span role="status">${safe(this.msg)}</span>`:''}</ha-card>`;
   const scenes=this.shadowRoot.querySelector('#scenes');
   const roomList=this.shadowRoot.querySelector('#rooms');
   if(roomList)roomList.ontoggle=()=>this.openRooms=roomList.open;
   if(scenes)scenes.ontoggle=()=>this.expanded=scenes.open;
   if(map)this.dispatchEvent(new Event('selection'));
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
     if(b.dataset.latest)return this.lastMap();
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
   if(this.pending||!target||!window.confirm(`¿Has completado el mantenimiento de «${s.attributes.friendly_name}»? Se reiniciará su contador en iRobot. Confirma solo si ya has realizado la tarea.`))return;
   this.pending=true;this.draw();
   try{
     await this.h.callService('button','press',{entity_id:target});
     this.note='Mantenimiento comunicado. Esperando sincronización de iRobot.';
   }catch(e){this.note=e.message||'No se pudo confirmar el mantenimiento'}
   finally{this.pending=false;this.draw()}
 }
 disconnectedCallback(){
   if(this.lastURL)URL.revokeObjectURL(this.lastURL);
   this.lastURL=null;
 }
 async lastMap(){
   if(this.fetching||!this.cat.plus)return;
   this.fetching=true;this.draw();
   try{
     const entry=await this.h.callWS({type:'config/entity_registry/get',entity_id:this.cat.plus});
     if(!entry.config_entry_id)throw Error();
     const res=await this.h.fetchWithAuth(`/api/roomba_plus/${encodeURIComponent(entry.config_entry_id)}/missions/latest/map.png`);
     if(res.status===404){this.mapNote='La última misión no incluye un mapa de cobertura.';return}
     if(!res.ok||!res.headers.get('Content-Type')?.startsWith('image/png'))throw Error();
     const blob=await res.blob();
     if(this.isConnected)this.lastURL=URL.createObjectURL(blob);
   }catch{this.mapNote='No se pudo consultar el mapa de la última misión.'}
   finally{this.fetching=false;this.draw()}
 }
 set hass(h){
   this.h=h;this.cat=h.states['sensor.danieta_escenas_roomba']?.attributes||{};
   const ids=this.kind==='care'?[...(this.cat.care||[]),'sensor.danieta_roomba']:this.kind==='maps'?this.cat.maps:this.cat.stats;
   this.rows=(ids||[]).map(id=>h.states[id]).filter(Boolean);
   const sig=JSON.stringify(this.rows.map(s=>s.last_updated));
   if(sig!==this.sig){this.sig=sig;this.draw()}
   if(this.kind==='history'&&this.cat.plus&&!this.loaded)this.load()
 }
 async load(){
   if(this.loading||!this.cat.plus)return;
   this.loaded=this.loading=true;this.error='';this.draw();
   try{
     const response=await this.h.callWS({type:'call_service',domain:'roomba_plus',service:'get_missions',service_data:{entity_id:this.cat.plus,limit:200,days:30},return_response:true});
     this.records=response.response?.missions||[];
     
   }catch(e){this.error='Historial no disponible. Comprueba Roomba+.'}
   finally{this.loading=false;this.draw()}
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
   ${this.error? safe(this.error):!list.length?'Sin misiones registradas en 30 días':`
    <div class="summary">${this.stats(7)}${this.stats(30)}</div>
    <small>* Suma parcial cuando faltan mediciones. Máximo 200 misiones.</small>
    <div class="log">${list.map(r=>`<article><b>${new Date(r.ended_at).toLocaleString('es-ES',{dateStyle:'medium',timeStyle:'short'})} · ${safe(resultName(r.result)||'Sin resultado')}</b>
      <p>${Number.isFinite(r.duration_min)?r.duration_min+' min':'—'} · ${Number.isFinite(r.area_sqft)?(r.area_sqft*.09290304).toFixed(1)+' m²':'—'}</p>
      <small>${safe(r.cleaned_rooms?.join(' · '))}</small></article>`).join('')}</div>`}`
 }
 draw(){
   const care=this.kind==='care',maps=this.kind==='maps';
   const log=this.shadowRoot.querySelector('.log')?.scrollTop||0;
   const rows=this.rows.map(s=>{
     const a=s.attributes,id=s.entity_id;
     const name=safe((a.friendly_name||id).replace(/^Bicho /i,'').replace(/^Mantenimiento – /,'')).trim();
     const robot=id==='sensor.danieta_roomba';
     const flagged=a.part_id!=null&&s.state==='0'?true:robot?a.error_operativo!=='no_error':this.cat.care?.slice(0,2).includes(id)&&s.state==='on';
     const formatted=robot?(flagged?labels[a.error_operativo]||a.error_operativo:'Sin errores'):this.h.formatEntityState?.(s)||s.state;
     const value=String(formatted).replace(/pad washes?$/,'lavados').replace(/evacuations?$/,'vaciados').replace(/routines?$/,'rutinas');
     const image=maps&&a.entity_picture&&s.state!=='unavailable'?`<img loading="lazy" src="${safe(this.h.hassUrl(a.entity_picture))}" alt="${name}">`:'';
     const action=care&&this.resetButton(s)?`<button data-part="${safe(id)}" style="justify-self:end;padding:6px 12px;color:var(--primary-color)" ${this.pending?'disabled':''}>Registrar mantenimiento…</button>`:'';
     return `<button data-id="${safe(id)}" class="${flagged?'warn':''}">${image}<div class="row"><span>${robot?'Estado operativo · Matter':name}</span><b>${safe(value)}</b></div></button>${action}`
   }).join('');
   this.shadowRoot.innerHTML=`<style>
    ha-card{display:grid;gap:10px;padding:16px;border-radius:18px}button,section{padding:12px;border:0;border-radius:12px;background:var(--secondary-background-color);font:inherit;color:inherit;text-align:left;overflow-wrap:anywhere;min-width:0}
    button{cursor:pointer}.row,.summary{display:flex;gap:9px;justify-content:space-between;align-items:center;flex-wrap:wrap}.summary section{flex:1 1 125px}
    small{color:var(--secondary-text-color);line-height:1.55}.log{max-height:420px;overflow:auto}article{padding:12px 0;border-bottom:1px solid var(--divider-color)}p{margin:5px 0}img{width:100%;max-height:360px;object-fit:contain}.warn{color:var(--error-color);outline:1px solid}
   </style><ha-card>${this.kind==='history'?this.history():''}<b>${care?'Mantenimiento y estación':maps?'Mapas de iRobot':'Actividad y acumulados'}</b>${care?'<small>Los contadores indican los usos o las horas restantes que comunica iRobot.</small>':''}${care&&this.note?' <small role="status">'+safe(this.note)+'</small>':''}${rows||'<small>Sin información de Roomba+</small>'}
    ${maps&&this.cat.plus?(this.lastURL?`<b>Última misión</b><img src="${this.lastURL}" alt="Cobertura de la última misión">`:`<button data-latest="1" ${this.fetching?'disabled':''}>Ver mapa de la última misión</button><small role="status">${safe(this.mapNote)}</small>`):''}</ha-card>`;
   const box=this.shadowRoot.querySelector('.log');if(box)box.scrollTop=log
 }
}
if(!customElements.get('danieta-roomba-info'))customElements.define('danieta-roomba-info',RoombaInfo);





