/* Programador de Automatizaciones v1.1.1 - tarjeta sin dependencias externas */
const TYPES = ["light", "climate", "fan", "cover", "switch", "script", "scene"];
const TYPE_LABELS = {light:"Luces",climate:"Clima",fan:"Ventiladores",cover:"Persianas y toldos",switch:"Interruptores",script:"Scripts",scene:"Escenas",wait:"Espera",restore:"Restaurar"};
const OPERATIONS = {
  light:[["turn_on","Encender"],["turn_off","Apagar"],["toggle","Alternar"],["brightness","Establecer brillo"],["rgb_color","Establecer color RGB"],["color_temp","Temperatura de color"]],
  climate:[["set_temperature","Temperatura objetivo"],["set_hvac_mode","Modo HVAC"]],
  fan:[["turn_on","Encender"],["turn_off","Apagar"],["toggle","Alternar"],["set_percentage","Porcentaje"]],
  cover:[["open","Abrir"],["close","Cerrar"],["stop","Detener"],["set_position","Posición"]],
  switch:[["turn_on","Encender"],["turn_off","Apagar"],["toggle","Alternar"]],
  script:[["run","Ejecutar"]],scene:[["activate","Activar"]]
};
const REQUIRED_CAP = {brightness:"brightness",rgb_color:"color",color_temp:"color_temp",set_temperature:"temperature",set_hvac_mode:"hvac_mode",set_percentage:"percentage",set_position:"position"};
const DAYS = ["L","M","X","J","V","S","D"];
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clone = value => JSON.parse(JSON.stringify(value));
const uid = () => (crypto.randomUUID ? crypto.randomUUID().replaceAll("-","") : Math.random().toString(36).slice(2));

class ProgramadorCard extends HTMLElement {
  constructor(){super();this.attachShadow({mode:"open"});this.data=null;this.inventory={entities:[],areas:[]};this.tab="automations";this.filter={q:"",category:"",status:"all"};this.editor=null;this.importer=false;this.importText="";this.notice="";this.busy=false;this.error="";}
  setConfig(config){this.config=config||{};}
  set hass(value){this._hass=value;if(!this.loaded&&!this.reading&&!this.error)this.load();}
  getCardSize(){return 8;}
  connectedCallback(){watchVisible(this,()=>{
      if(!this.busy&&!this.reading&&!this.editor&&!this.importer&&!this.shadowRoot.activeElement?.matches('input,textarea,select'))this.load(false,true)
    });}
  disconnectedCallback(){this.stopWatch?.();}
  async load(showBusy=true,background=false){
    if(!this._hass||(!showBusy&&this.editor))return; const ticket=this.reading=Symbol()
    if(showBusy)this.busy=true;
    try{
      const [data,inventory]=await Promise.all([this._hass.callWS({type:"programador/list"}),background&&this.loaded?this.inventory:this._hass.callWS({type:"programador/inventory"})]);
      if(this.reading!==ticket||background&&(this.editor||this.importer||this.busy||this.shadowRoot.activeElement?.matches('input,textarea,select')))return
      this.data=data;this.inventory=inventory;this.loaded=true;this.error="";
     }catch(err){if(this.reading===ticket)this.error=err.message||String(err)}
    finally{if(this.reading===ticket){
      this.reading=null
      if(!background||!(this.editor||this.importer||this.busy||this.shadowRoot.activeElement?.matches('input,textarea,select'))){
        this.busy=false;this.render()
      }
    }}
  }
  async refreshInventory(renderAfter=true){
    if(!this._hass)return;
    try{
      this.inventory=await this._hass.callWS({type:"programador/inventory"});
      this.error="";
    }catch(err){this.error=err.message||String(err);}
    if(renderAfter)this.render();
  }
  isAdmin(){return Boolean(this._hass?.user?.is_admin);}
  async call(message){
    this.busy=true;this.error="";this.render();
    try{const result=await this._hass.callWS(message);await this.load(false);return result;}
    catch(err){this.error=err.message||String(err);this.busy=false;this.render();throw err;}
  }
  newAutomation(){return {name:"",description:"",icon:"mdi:clock-outline",category:"",enabled:false,schedule:{type:"times",times:[],weekdays:[0,1,2,3,4,5,6]},actions:[]};}
  newAction(type="light"){
    if(type==="wait")return {id:uid(),type:"wait",seconds:""};
    if(type==="restore")return {id:uid(),type:"restore",snapshot_key:"",respect_manual_changes:true};
    return {id:uid(),type,operation:OPERATIONS[type][0][0],target:{mode:"entities",entity_ids:[]},params:{}};
  }
  async openEditor(item=null){this.editor=clone(item||this.newAutomation());await this.refreshInventory(false);this.render();}
  formatDate(value){if(!value)return "—";try{return new Intl.DateTimeFormat("es-ES",{dateStyle:"short",timeStyle:"short"}).format(new Date(value));}catch{return value;}}
  scheduleText(a){const s=a.schedule;if(s.type==="once")return `Puntual · ${this.formatDate(s.at)}${!a.enabled?" · Inactiva/finalizada":""}`;if(s.type==="manual")return "Solo ejecución manual";const days=s.weekdays?.length===7?"Todos los días":s.weekdays?.map(i=>DAYS[i]).join(" ");return s.type==="times"?`${(s.times||[]).join(" · ")} · ${days}`:`Cada ${s.interval_minutes} min, alineado +${s.offset_minutes||0} · ${days}`;}
  render(){
    if(!this.shadowRoot)return;
    this.shadowRoot.innerHTML=`${this.styles()}<ha-card><div class="shell">
      <header><div><h1>Programador de Automatizaciones</h1><p>Horarios y acciones manuales · motor persistente</p></div><div class="header-actions">${this.busy?'<span class="spinner"></span>':''}<button class="icon" data-act="reload" title="Actualizar">↻</button></div></header>
      ${this.error?`<div class="alert">${esc(this.error)}</div>`:""}${this.notice?`<div class="notice">${esc(this.notice)}</div>`:""}
      ${!this.data?`<div class="empty">${this.busy?"Cargando…":"No se pudo cargar el Programador."}</div>`:this.renderBody()}
    </div></ha-card>${this.editor?this.renderEditor():""}${this.importer?this.renderImporter():""}`;
    this.bind();
  }
  renderBody(){
    const active=this.data.automations.filter(a=>a.enabled).length;
    return `<nav><button data-tab="automations" class="${this.tab==='automations'?'on':''}">Automatizaciones <b>${this.data.automations.length}</b></button><button data-tab="history" class="${this.tab==='history'?'on':''}">Historial</button><button data-tab="settings" class="${this.tab==='settings'?'on':''}">Configuración</button></nav>
      <section class="stats"><div><strong>${this.data.automations.length}</strong><span>Total</span></div><div><strong>${active}</strong><span>Activas</span></div><div><strong>${this.data.automations.filter(a=>a.running).length}</strong><span>En ejecución</span></div></section>
      ${this.tab==='automations'?this.renderAutomations():this.tab==='history'?this.renderHistory():this.renderSettings()}`;
  }
  renderAutomations(){
    let items=this.data.automations.filter(a=>(!this.filter.q||`${a.name} ${a.description}`.toLowerCase().includes(this.filter.q.toLowerCase()))&&(!this.filter.category||a.category===this.filter.category)&&(this.filter.status==='all'||(this.filter.status==='manual'?a.schedule.type==='manual':a.schedule.type!=='manual'&&(this.filter.status==='active')===a.enabled)));
    return `<div class="toolbar"><input data-filter="q" placeholder="Buscar" value="${esc(this.filter.q)}"><select data-filter="category"><option value="">Todas las categorías</option>${this.data.settings.categories.map(c=>`<option ${this.filter.category===c?'selected':''}>${esc(c)}</option>`).join('')}</select><select data-filter="status"><option value="all">Todos los estados</option><option value="active" ${this.filter.status==='active'?'selected':''}>Activas</option><option value="manual" ${this.filter.status==='manual'?'selected':''}>Manuales</option><option value="inactive" ${this.filter.status==='inactive'?'selected':''}>Desactivadas</option></select>${this.isAdmin()?'<div class="toolbar-actions"><button data-act="import">Importar</button><button class="primary" data-act="new">＋ Nueva</button></div>':''}</div>
      <div class="grid">${items.length?items.map(a=>this.renderAutomation(a)).join(''):'<div class="empty wide">No hay automatizaciones que coincidan. La instalación comienza vacía.</div>'}</div>`;
  }
  renderAutomation(a){return `<article class="automation ${a.running?'running':''}"><div class="card-head"><ha-icon icon="${esc(a.icon)}"></ha-icon><div><h2>${esc(a.name)}</h2><small>${esc(a.category||"Sin categoría")}</small></div>${a.schedule.type==='manual'?'<span class="badge">Manual</span>':this.isAdmin()?`<label class="toggle"><input type="checkbox" data-enable="${esc(a.id)}" ${a.enabled?'checked':''}><span></span></label>`:`<span class="badge">${a.enabled?'Activa':'Inactiva'}</span>`}</div><p class="schedule">${esc(this.scheduleText(a))}</p>${a.description?`<p>${esc(a.description)}</p>`:""}<div class="meta"><span>${a.actions.length} acciones</span>${a.schedule.type==='manual'?`<span>Acción: programador.run</span><span>ID: <code style="overflow-wrap:anywhere;user-select:all">${esc(a.id)}</code></span>`:`<span>Próxima: ${esc(this.formatDate(a.next_run))}</span>`}<span>Última: ${esc(this.formatDate(a.last_run))}</span></div>${a.running?'<div class="running-label">● En ejecución</div>':''}${this.isAdmin()?`<div class="actions"><button data-run="${esc(a.id)}" ${a.running?'disabled':''}>▶ Ejecutar</button><button data-edit="${esc(a.id)}">Editar</button><button data-duplicate="${esc(a.id)}">Duplicar</button><button class="danger-text" data-delete="${esc(a.id)}">Eliminar</button></div>`:""}</article>`;}
  renderHistory(){return `<div class="history">${this.data.history.length?this.data.history.map(h=>`<div class="history-row"><span class="status ${esc(h.status)}"></span><div><strong>${esc(h.automation_name)}</strong><small>${h.status==='partial'?'Ejecución parcial · ':''}${esc(h.message||h.status)}</small></div><div><span>${esc(h.source)}</span><small>${esc(this.formatDate(h.finished_at||h.started_at))}</small></div></div>`).join(''):'<div class="empty">Todavía no hay ejecuciones.</div>'}</div>`;}
  renderSettings(){
    const switches=this.inventory.entities.filter(e=>e.native_domain==='switch');
    return `<form id="settings" class="settings"><h2>Configuración</h2><p>Marca únicamente los interruptores que físicamente controlan una luz. No necesitas usar Ctrl: cada elemento tiene su propia casilla.</p><label>Categorías personalizadas <small>Una por línea</small><textarea name="categories" rows="6">${esc(this.data.settings.categories.join('\n'))}</textarea></label><div class="picker-block"><div class="picker-title"><div><b>Interruptores que son luces</b><small>Las entidades light.* se detectan automáticamente.</small></div><button type="button" data-refresh-inventory>↻ Actualizar dispositivos</button></div><input class="picker-search" data-list-filter="settings-switches" placeholder="Buscar por nombre, estancia o identificador"><div class="choice-grid" data-list="settings-switches">${switches.map(e=>this.choiceCard({name:e.name,detail:`${e.area_name||'Sin estancia'} · ${e.entity_id}`,value:e.entity_id,checked:this.data.settings.light_switches.includes(e.entity_id),nameAttr:'light_switches'})).join('')||'<div class="empty">No se han encontrado interruptores.</div>'}</div></div><div class="two"><label>Límite del historial<input name="history_limit" type="number" min="25" max="2000" value="${this.data.settings.history_limit}"></label><label>Recuperación tras reinicio (min)<input name="recovery_window_minutes" type="number" min="0" max="10080" value="${this.data.settings.recovery_window_minutes}"></label></div>${this.isAdmin()?'<button class="primary" type="submit">Guardar configuración</button>':'<p class="note">Solo un administrador puede modificar la configuración.</p>'}</form>`;
  }
  choiceCard({name,detail,value,checked,nameAttr="",actionIndex="",targetKey=""}){
    const attrs=nameAttr?`name="${esc(nameAttr)}"`:`data-target-choice data-ai="${actionIndex}" data-target-key="${esc(targetKey)}"`;
    return `<label class="choice-card" data-list-row data-search="${esc(`${name} ${detail}`.toLowerCase())}"><input type="checkbox" ${attrs} value="${esc(value)}" ${checked?'checked':''}><span class="choice-mark">✓</span><span><b>${esc(name)}</b><small>${esc(detail)}</small></span></label>`;
  }
  renderEditor(){
    const a=this.editor;const s=a.schedule;
    return `<div class="modal"><div class="dialog"><div class="dialog-head"><div><h2>${a.id?'Editar automatización':'Nueva automatización'}</h2><p>Se guardará desactivada salvo que marques “Activa”.</p></div><button class="icon" data-act="close">×</button></div><form id="editor"><section><h3>Información</h3><div class="two"><label>Nombre<input name="name" maxlength="100" required value="${esc(a.name)}"></label><label>Categoría<select name="category"><option value="">Sin categoría</option>${this.data.settings.categories.map(c=>`<option ${a.category===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label></div><label>Descripción<textarea name="description" maxlength="500">${esc(a.description||'')}</textarea></label><div class="two"><label>Icono MDI<input name="icon" value="${esc(a.icon||'mdi:clock-outline')}"></label><label class="check"><input name="enabled" type="checkbox" ${a.enabled&&s.type!=='manual'?'checked':''} ${s.type==='manual'?'disabled':''}> Activa (horario)</label></div></section>
      <section><h3>Tipo de ejecución</h3><div class="segmented"><button type="button" data-schedule="times" class="${s.type==='times'?'on':''}">Horas concretas</button><button type="button" data-schedule="interval" class="${s.type==='interval'?'on':''}">Intervalo alineado</button><button type="button" data-schedule="manual" class="${s.type==='manual'?'on':''}">Manual</button><button type="button" data-schedule="once" class="${s.type==='once'?'on':''}">Fecha concreta</button></div>${s.type==='once'?`<label>Fecha y hora local<input type="datetime-local" name="once_at" required value="${esc(s.at?new Date(new Date(s.at).getTime()-new Date(s.at).getTimezoneOffset()*60000).toISOString().slice(0,16):'')}"></label>`:s.type==='manual'?'<p>Sin horario. Ejecutar desde el Programador o mediante programador.run.</p>':s.type==='times'?`<label>Horas (HH:MM, separadas por comas)<input name="times" placeholder="Añade tus horas" value="${esc((s.times||[]).join(', '))}"></label>`:`<div class="two"><label>Intervalo en minutos<input name="interval_minutes" type="number" min="1" max="1440" value="${esc(s.interval_minutes||'')}"></label><label>Desfase desde medianoche<input name="offset_minutes" type="number" min="0" value="${esc(s.offset_minutes??0)}"><small>Ej.: cada 120 min y desfase 30 → 00:30, 02:30…</small></label></div>`}${['manual','once'].includes(s.type)?'':`<fieldset><legend>Días</legend><div class="days">${DAYS.map((d,i)=>`<label><input type="checkbox" data-day="${i}" ${s.weekdays?.includes(i)?'checked':''}><span>${d}</span></label>`).join('')}</div></fieldset>`}</section>
      <section><div class="section-head"><h3>Secuencia</h3><select id="add-type"><option value="">＋ Añadir acción…</option>${[...TYPES,"wait","restore"].map(t=>`<option value="${t}">${TYPE_LABELS[t]}</option>`).join('')}</select></div>${a.actions.length?`<div class="action-list">${a.actions.map((action,i)=>this.renderAction(action,i)).join('')}</div>`:'<div class="empty">Añade una o varias acciones. Cada acción admite un único tipo funcional.</div>'}</section><footer><button type="button" data-act="close">Cancelar</button><button class="primary" type="submit">Guardar</button></footer></form></div></div>`;
  }
  renderImporter(){
    return `<div class="modal"><div class="dialog importer"><div class="dialog-head"><div><h2>Importación masiva</h2><p>Pega una lista JSON de automatizaciones. Primero se validará el bloque completo.</p></div><button class="icon" data-act="close-import">×</button></div><form id="importer"><section><div class="safe-note"><b>Importación segura</b><span>No se modificará el almacenamiento a mano. Todas las automatizaciones se crearán desactivadas, aunque el texto indique lo contrario.</span></div><label>Configuración JSON<textarea name="payload" rows="18" spellcheck="false" placeholder='[{"name":"…","schedule":{…},"actions":[…]}]' required>${esc(this.importText)}</textarea></label><small>Puedes pegar directamente el bloque que preparemos aquí. Se admiten entre 1 y 200 automatizaciones.</small></section><footer><button type="button" data-act="close-import">Cancelar</button><button class="primary" type="submit">Validar e importar</button></footer></form></div></div>`;
  }
  selectedEntities(action){
    const candidates=this.inventory.entities.filter(e=>e.functional_type===action.type);
    if(action.target?.mode==='entities')return candidates.filter(e=>(action.target.entity_ids||[]).includes(e.entity_id));
    if(action.target?.mode==='group')return candidates.filter(e=>(this.inventory.groups||[]).find(g=>g.id===action.target.group_id)?.members.includes(e.entity_id));
    if(action.target?.mode==='area')return candidates.filter(e=>(action.target.area_ids||[]).includes(e.area_id));
    return candidates;
  }
  availableOps(action){
    const entities=this.selectedEntities(action);return (OPERATIONS[action.type]||[]).filter(([op])=>!REQUIRED_CAP[op]||!entities.length||entities.every(e=>e.capabilities.includes(REQUIRED_CAP[op])));
  }
  renderTargetPicker(action,i,entities){
    if(action.target.mode==='group')return `<div class="picker-block"><label>Grupo de Danieta<select data-ai="${i}" data-field="target.group_id"><option value="">Selecciona…</option>${(this.inventory.groups||[]).map(g=>`<option value="${esc(g.id)}" ${g.id===action.target.group_id?'selected':''}>${esc(g.name)} (${g.members.length})</option>`).join('')}</select></label><small>${this.selectedEntities(action).length} dispositivos compatibles. La selección se lee de las etiquetas nativas al iniciar cada ejecución.</small></div>`;
    if(action.target.mode==='all')return `<div class="dynamic-summary"><b>Todos los dispositivos de ${TYPE_LABELS[action.type].toLowerCase()}</b><span>${entities.length} disponibles ahora</span><small>La lista se volverá a calcular automáticamente en cada ejecución.</small><button type="button" data-refresh-action="${i}">↻ Actualizar ahora</button></div>`;
    const isArea=action.target.mode==='area';
    const items=isArea?this.inventory.areas:entities;
    const selected=isArea?(action.target.area_ids||[]):(action.target.entity_ids||[]);
    const key=isArea?'area_ids':'entity_ids';
    const cards=items.map(item=>this.choiceCard({
      name:isArea?item.name:item.name,
      detail:isArea?'Estancia':`${item.area_name||'Sin estancia'} · ${item.entity_id}`,
      value:isArea?item.area_id:item.entity_id,
      checked:selected.includes(isArea?item.area_id:item.entity_id),
      actionIndex:i,targetKey:key
    })).join('');
    return `<div class="picker-block"><div class="picker-title"><div><b>${isArea?'Elige las estancias':'Elige los dispositivos'}</b><small>${selected.length} seleccionados · ${items.length} disponibles</small></div><button type="button" data-refresh-action="${i}">↻ Actualizar</button></div><input class="picker-search" data-list-filter="action-${i}" placeholder="Buscar por nombre o estancia"><div class="choice-grid" data-list="action-${i}">${cards||`<div class="empty">No hay ${isArea?'estancias':'dispositivos compatibles'} disponibles.</div>`}</div></div>`;
  }
  renderAction(action,i){
    if(action.type==='wait')return `<div class="action-row"><div class="action-top"><b>${i+1}. Espera</b>${this.rowButtons(i)}</div>${this.parameterControl(action,i,"wait")}</div>`;
    if(action.type==='restore'){
      const keys=this.editor.actions.slice(0,i).filter(x=>x.save_before&&x.snapshot_key).map(x=>x.snapshot_key);
      return `<div class="action-row"><div class="action-top"><b>${i+1}. Restaurar</b>${this.rowButtons(i)}</div><label>Captura anterior<select data-ai="${i}" data-field="snapshot_key"><option value="">Selecciona…</option>${keys.map(k=>`<option ${action.snapshot_key===k?'selected':''}>${esc(k)}</option>`).join('')}</select></label><label class="check"><input data-ai="${i}" data-field="respect_manual_changes" type="checkbox" ${action.respect_manual_changes?'checked':''}> No restaurar si hubo un cambio manual</label></div>`;
    }
    const entities=this.inventory.entities.filter(e=>e.functional_type===action.type);const ops=this.availableOps(action);const modes=[['entities','Elegir dispositivos'],['area','Elegir estancias'],['group','Grupo de Danieta'],['all','Todos, también los futuros']];
    return `<div class="action-row"><div class="action-top"><b>${i+1}. ${TYPE_LABELS[action.type]}</b>${this.rowButtons(i)}</div><div class="three"><label>¿Qué tipo?<select data-ai="${i}" data-field="type">${TYPES.map(t=>`<option value="${t}" ${action.type===t?'selected':''}>${TYPE_LABELS[t]}</option>`).join('')}</select></label><label>¿Cuáles?<select data-ai="${i}" data-field="target.mode">${modes.map(([v,l])=>`<option value="${v}" ${action.target.mode===v?'selected':''}>${l}</option>`).join('')}</select></label><label>¿Qué deben hacer?<select data-ai="${i}" data-field="operation">${ops.map(([v,l])=>`<option value="${v}" ${action.operation===v?'selected':''}>${l}</option>`).join('')}</select></label></div>${this.renderTargetPicker(action,i,entities)}${this.renderParams(action,i)}<div class="capture"><label class="check"><input data-ai="${i}" data-field="save_before" type="checkbox" ${action.save_before?'checked':''}> Guardar valor anterior</label>${action.save_before?`<label>Nombre de captura<input data-ai="${i}" data-field="snapshot_key" value="${esc(action.snapshot_key||'')}"></label>`:''}</div></div>`;
  }
  rowButtons(i){return `<div><button type="button" data-move="${i}" data-dir="-1" ${i===0?'disabled':''}>↑</button><button type="button" data-move="${i}" data-dir="1" ${i===this.editor.actions.length-1?'disabled':''}>↓</button><button type="button" data-copy-action="${i}">⧉</button><button type="button" class="danger-text" data-remove-action="${i}">×</button></div>`;}
  parameterControl(a,i,kind){
    const spec={wait:["Duración (s)",1,86400,"s",1],brightness:["Valor (%)",0,100,"%",1],set_percentage:["Valor (%)",0,100,"%",1],set_position:["Posición (%)",0,100,"%",1],set_temperature:["Temperatura (°C)",5,40,"°C",0.5],color_temp:["Temperatura de color (K)",1000,12000,"K",1]}[kind];
    const [label,min,max,unit,step]=spec,wait=kind==='wait',holder=wait?a:(a.params||{}),ref=holder[wait?'seconds_entity':'value_entity']||'',v=holder[wait?'seconds':'value']??'',refField=wait?'seconds_entity':'params.value_entity',valueField=wait?'seconds':'params.value';
    const opts=Object.values(this._hass?.states||{}).filter(x=>x.entity_id.startsWith('input_number.')&&x.attributes.unit_of_measurement===unit&&Number(x.state)>=min&&Number(x.state)<=max).sort((a,b)=>(a.attributes.friendly_name||a.entity_id).localeCompare(b.attributes.friendly_name||b.entity_id));
    return `<label>Fuente del valor<select data-ai="${i}" data-field="${refField}"><option value="">Valor fijo de esta automatización</option>${opts.map(x=>`<option value="${esc(x.entity_id)}" ${ref===x.entity_id?'selected':''}>${esc(x.attributes.friendly_name||x.entity_id)} · ${esc(x.state)} ${esc(unit)}</option>`).join('')}${ref&&!opts.some(x=>x.entity_id===ref)?`<option selected value="${esc(ref)}">${esc(ref)} · no disponible o incompatible</option>`:''}</select></label>${ref?`<small>Parámetro compartido: se lee al iniciar cada ejecución.</small>`:`<label>${label}<input data-ai="${i}" data-field="${valueField}" type="number" step="${step}" min="${min}" max="${max}" value="${esc(v)}"></label>`}`;
  }
  renderParams(a,i){const v=a.params?.value??"";if(["brightness","set_percentage","set_position","set_temperature","color_temp"].includes(a.operation))return this.parameterControl(a,i,a.operation);if(a.operation==='rgb_color')return `<label>RGB (r,g,b)<input data-ai="${i}" data-field="params.value" value="${esc(Array.isArray(v)?v.join(','):v)}"></label>`;if(a.operation==='set_hvac_mode'){const modes=[...new Set(this.selectedEntities(a).flatMap(e=>e.hvac_modes||[]))];return `<label>Modo HVAC<select data-ai="${i}" data-field="params.value"><option value="">Selecciona…</option>${modes.map(m=>`<option ${v===m?'selected':''}>${esc(m)}</option>`).join('')}</select></label>`;}return "";}
  bind(){
    const $=s=>this.shadowRoot.querySelector(s), $$=s=>[...this.shadowRoot.querySelectorAll(s)];
    $$('[data-tab]').forEach(x=>x.onclick=()=>{this.tab=x.dataset.tab;this.render();});
    $('[data-act="reload"]')?.addEventListener('click',()=>this.load());$('[data-act="new"]')?.addEventListener('click',()=>this.openEditor());$('[data-act="import"]')?.addEventListener('click',()=>{this.importer=true;this.notice="";this.render();});$$('[data-act="close"]').forEach(x=>x.onclick=()=>{this.editor=null;this.render();});$$('[data-act="close-import"]').forEach(x=>x.onclick=()=>{this.importer=false;this.render();});
    $('#importer textarea')?.addEventListener('input',e=>{this.importText=e.target.value;});
    $('#importer')?.addEventListener('submit',e=>this.submitImport(e));
    $$('[data-filter]').forEach(x=>x.onchange=()=>{this.filter[x.dataset.filter]=x.value;this.render();});
    $$('[data-edit]').forEach(x=>x.onclick=()=>this.openEditor(this.data.automations.find(a=>a.id===x.dataset.edit)));
    $$('[data-run]').forEach(x=>x.onclick=()=>this.call({type:'programador/run',automation_id:x.dataset.run}));
    $$('[data-duplicate]').forEach(x=>x.onclick=()=>this.call({type:'programador/duplicate',automation_id:x.dataset.duplicate}));
    $$('[data-enable]').forEach(x=>x.onchange=()=>this.call({type:'programador/set_enabled',automation_id:x.dataset.enable,enabled:x.checked}));
    $$('[data-delete]').forEach(x=>x.onclick=()=>{if(confirm('¿Eliminar esta automatización? Esta acción no se puede deshacer.'))this.call({type:'programador/delete',automation_id:x.dataset.delete});});
    $('#settings')?.addEventListener('submit',e=>{e.preventDefault();const f=e.currentTarget;this.call({type:'programador/settings',settings:{categories:f.categories.value.split('\n').map(x=>x.trim()).filter(Boolean),light_switches:[...f.querySelectorAll('input[name="light_switches"]:checked')].map(x=>x.value),history_limit:Number(f.history_limit.value),recovery_window_minutes:Number(f.recovery_window_minutes.value)}});});
    $$('[data-list-filter]').forEach(input=>input.oninput=()=>{const list=this.shadowRoot.querySelector(`[data-list="${input.dataset.listFilter}"]`);if(!list)return;const q=input.value.trim().toLowerCase();list.querySelectorAll('[data-list-row]').forEach(row=>row.hidden=q&&!row.dataset.search.includes(q));});
    $$('[data-refresh-inventory]').forEach(x=>x.onclick=async()=>{
      const form=$('#settings');
      const draft=form?{categories:form.categories.value,history:form.history_limit.value,recovery:form.recovery_window_minutes.value,switches:[...form.querySelectorAll('input[name="light_switches"]:checked')].map(item=>item.value)}:null;
      await this.refreshInventory(false);this.render();
      if(draft){const next=this.shadowRoot.querySelector('#settings');next.categories.value=draft.categories;next.history_limit.value=draft.history;next.recovery_window_minutes.value=draft.recovery;next.querySelectorAll('input[name="light_switches"]').forEach(item=>item.checked=draft.switches.includes(item.value));}
    });
    if(!this.editor)return;
    $$('[data-schedule]').forEach(x=>x.onclick=()=>{this.syncEditorBase();this.editor.schedule=x.dataset.schedule==='once'?{type:'once',at:''}:x.dataset.schedule==='manual'?{type:'manual'}:{type:x.dataset.schedule,weekdays:this.editor.schedule.weekdays||[0,1,2,3,4,5,6],...(x.dataset.schedule==='times'?{times:[]}:{interval_minutes:'',offset_minutes:0})};if(x.dataset.schedule==='manual')this.editor.enabled=false;this.render();});
    $$('[data-day]').forEach(x=>x.onchange=()=>{const d=Number(x.dataset.day);this.editor.schedule.weekdays=x.checked?[...new Set([...this.editor.schedule.weekdays,d])].sort() : this.editor.schedule.weekdays.filter(v=>v!==d);});
    $('#add-type')?.addEventListener('change',e=>{if(e.target.value){this.syncEditorBase();this.editor.actions.push(this.newAction(e.target.value));this.render();}});
    $$('[data-remove-action]').forEach(x=>x.onclick=()=>{this.syncEditorBase();this.editor.actions.splice(Number(x.dataset.removeAction),1);this.render();});
    $$('[data-copy-action]').forEach(x=>x.onclick=()=>{this.syncEditorBase();const item=clone(this.editor.actions[Number(x.dataset.copyAction)]);item.id=uid();this.editor.actions.splice(Number(x.dataset.copyAction)+1,0,item);this.render();});
    $$('[data-move]').forEach(x=>x.onclick=()=>{this.syncEditorBase();const i=Number(x.dataset.move),j=i+Number(x.dataset.dir);[this.editor.actions[i],this.editor.actions[j]]=[this.editor.actions[j],this.editor.actions[i]];this.render();});
    $$('[data-refresh-action]').forEach(x=>x.onclick=async()=>{this.syncEditorBase();await this.refreshInventory();});
    $$('[data-target-choice]').forEach(x=>x.onchange=()=>this.toggleTargetChoice(x));
    $$('[data-ai][data-field]').forEach(x=>x.onchange=async()=>{if(x.dataset.field==='type')await this.refreshInventory(false);this.updateActionField(x);});
    $('#editor')?.addEventListener('submit',e=>this.submitEditor(e));
  }
  syncEditorBase(){
    const f=this.shadowRoot.querySelector('#editor');if(!f||!this.editor)return;const a=this.editor;
    a.name=f.name.value;a.category=f.category.value;a.description=f.description.value;a.icon=f.icon.value;a.enabled=f.enabled.checked;
    if(a.schedule.type==='once')a.schedule.at=f.once_at.value?new Date(f.once_at.value).toISOString():'';else if(a.schedule.type==='times')a.schedule.times=f.times.value.split(',').map(x=>x.trim()).filter(Boolean);else if(a.schedule.type==='interval'){a.schedule.interval_minutes=f.interval_minutes.value;a.schedule.offset_minutes=f.offset_minutes.value;}
  }
  updateActionField(el){
    this.syncEditorBase();
    const a=this.editor.actions[Number(el.dataset.ai)],f=el.dataset.field;let v=el.type==='checkbox'?el.checked:el.multiple?[...el.selectedOptions].map(o=>o.value):el.value;
    if(['seconds'].includes(f))v=v===''?'':Number(v);if(f==='params.value'&&a.operation==='rgb_color')v=String(v).split(',').map(x=>Number(x.trim()));else if(f==='params.value'&&v!==''&&a.operation!=='set_hvac_mode')v=Number(v);
    if(f==='seconds_entity'||f==='params.value_entity'){
      const holder=f==='seconds_entity'?a:(a.params||(a.params={})), key=f==='seconds_entity'?'seconds_entity':'value_entity', val=f==='seconds_entity'?'seconds':'value';
      if(v){holder[key]=v;delete holder[val];}else{const state=this._hass.states[holder[key]];holder[val]=state&&Number.isFinite(Number(state.state))?Number(state.state):'';delete holder[key];}this.render();return;
    }
    if(f==='operation'&&a.operation!==v){a.params={};}
    const parts=f.split('.');let obj=a;for(let i=0;i<parts.length-1;i++)obj=obj[parts[i]]||(obj[parts[i]]={});obj[parts.at(-1)]=v;
    if(f==='type'){Object.assign(a,this.newAction(v),{id:a.id});}if(f==='target.mode'){a.target=v==='entities'?{mode:v,entity_ids:[]}:v==='area'?{mode:v,area_ids:[]}:v==='group'?{mode:v,group_id:''}:{mode:v};}if(['type','target.mode','target.entity_ids','target.area_ids','target.group_id','operation','save_before'].includes(f))this.render();
  }
  toggleTargetChoice(el){
    this.syncEditorBase();
    const action=this.editor.actions[Number(el.dataset.ai)],key=el.dataset.targetKey;
    const values=new Set(action.target[key]||[]);
    if(el.checked)values.add(el.value);else values.delete(el.value);
    action.target[key]=[...values];
    const allowed=this.availableOps(action);
    if(!allowed.some(([operation])=>operation===action.operation))action.operation=allowed[0]?.[0]||OPERATIONS[action.type][0][0];
    this.render();
  }
  async submitEditor(event){
    event.preventDefault();const f=event.currentTarget,a=this.editor;a.name=f.name.value.trim();a.category=f.category.value;a.description=f.description.value.trim();a.icon=f.icon.value.trim();a.enabled=f.enabled.checked;
    if(a.schedule.type==='once')a.schedule.at=new Date(f.once_at.value).toISOString();else if(a.schedule.type==='times')a.schedule.times=f.times.value.split(',').map(x=>x.trim()).filter(Boolean);else if(a.schedule.type==='interval'){a.schedule.interval_minutes=Number(f.interval_minutes.value);a.schedule.offset_minutes=Number(f.offset_minutes.value||0);}
    try{const msg=a.id?{type:'programador/update',automation_id:a.id,automation:a}:{type:'programador/create',automation:a};await this.call(msg);this.editor=null;this.render();}catch{}
  }
  async submitImport(event){
    event.preventDefault();this.importText=event.currentTarget.payload.value;
    let automations;
    try{
      const parsed=JSON.parse(this.importText);
      automations=Array.isArray(parsed)?parsed:parsed?.automations;
      if(!Array.isArray(automations))throw new Error('El bloque debe ser una lista JSON o contener una propiedad "automations".');
      this.busy=true;this.error="";
      const result=await this._hass.callWS({type:'programador/import',automations});
      this.importer=false;this.importText="";this.notice=`${result.created} automatizaciones importadas y guardadas desactivadas.`;
      await this.load(false);
    }catch(err){this.busy=false;this.error=err.message||String(err);this.render();}
  }
  styles(){return `<style>
    :host{--accent:var(--primary-color,#03a9f4);display:block;color:var(--primary-text-color);font-family:var(--paper-font-body1_-_font-family,system-ui)}*{box-sizing:border-box}[hidden]{display:none!important}ha-card{overflow:hidden}.shell{padding:20px}header,.dialog-head,.section-head,.card-head,.actions,.header-actions,.toolbar-actions,.picker-title{display:flex;align-items:center}header,.dialog-head,.section-head,.picker-title{justify-content:space-between}h1{font-size:24px;margin:0}h2{font-size:18px;margin:0}h3{margin:0 0 14px}p{line-height:1.45}small{display:block;color:var(--secondary-text-color);margin-top:4px}header p,.dialog-head p{margin:4px 0;color:var(--secondary-text-color)}button,input,select,textarea{font:inherit}button{border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color);border-radius:10px;padding:9px 12px;cursor:pointer}button:disabled{opacity:.45;cursor:default}.primary{background:var(--accent);border-color:var(--accent);color:var(--text-primary-color,#fff);font-weight:600}.icon{font-size:22px;border:0;background:transparent}.danger-text{color:var(--error-color,#db4437)}nav{display:flex;gap:6px;border-bottom:1px solid var(--divider-color);margin:18px -20px 0;padding:0 20px;overflow:auto}nav button{border:0;border-bottom:3px solid transparent;border-radius:0;background:transparent;white-space:nowrap}nav button.on{border-bottom-color:var(--accent);color:var(--accent)}nav b{background:var(--secondary-background-color);border-radius:99px;padding:2px 7px}.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:16px 0}.stats div{padding:14px;background:var(--secondary-background-color);border-radius:12px}.stats strong,.stats span{display:block}.stats strong{font-size:24px}.stats span{color:var(--secondary-text-color)}.toolbar{display:grid;grid-template-columns:2fr 1fr 1fr auto;gap:10px;margin:14px 0}.toolbar-actions{gap:8px}.toolbar input,.toolbar select,input,select,textarea{width:100%;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color);border-radius:9px;padding:10px}textarea{resize:vertical}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:14px}.automation{border:1px solid var(--divider-color);border-radius:14px;padding:16px;min-width:0}.automation.running{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}.card-head{gap:12px}.card-head ha-icon{color:var(--accent);--mdc-icon-size:28px}.card-head>div{flex:1;min-width:0}.card-head h2{overflow:hidden;text-overflow:ellipsis}.schedule{font-weight:600}.meta{display:grid;gap:4px;color:var(--secondary-text-color);font-size:13px}.actions{gap:6px;flex-wrap:wrap;margin-top:14px}.actions button{padding:7px 9px}.running-label{color:var(--accent);margin-top:8px}.toggle input{display:none}.toggle span{display:block;width:42px;height:24px;border-radius:20px;background:var(--divider-color);position:relative}.toggle span:after{content:'';position:absolute;width:18px;height:18px;background:white;border-radius:50%;top:3px;left:3px;transition:.2s}.toggle input:checked+span{background:var(--accent)}.toggle input:checked+span:after{left:21px}.history,.settings{max-width:900px;margin:auto}.history-row{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;border-bottom:1px solid var(--divider-color);padding:13px 4px}.history-row>div:last-child{text-align:right}.status{width:11px;height:11px;border-radius:50%;background:#999}.status.completed{background:#0f9d58}.status.error{background:#db4437}.status.partial{background:#e5a331}.status.skipped{background:#f4b400}.settings label,#editor label{display:block;margin:12px 0;font-weight:600}.settings p,.note{color:var(--secondary-text-color)}.two,.three{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}.three{grid-template-columns:repeat(3,1fr)}.check{display:flex!important;align-items:center;gap:8px}.check input{width:auto}.modal{position:fixed;inset:0;background:rgba(0,0,0,.58);z-index:9999;display:flex;justify-content:center;align-items:flex-start;padding:24px;overflow:auto}.dialog{width:min(920px,100%);background:var(--card-background-color);border-radius:16px;box-shadow:0 16px 60px rgba(0,0,0,.35);padding:20px}.dialog section{border-top:1px solid var(--divider-color);padding:20px 0}.dialog footer{display:flex;justify-content:flex-end;gap:10px;position:sticky;bottom:-20px;background:var(--card-background-color);padding:14px 0}.importer textarea{font-family:ui-monospace,SFMono-Regular,Consolas,monospace}.segmented{display:flex;gap:6px;margin-bottom:12px}.segmented .on{background:var(--accent);color:white}.days{display:flex;gap:7px;flex-wrap:wrap}.days input{display:none}.days span{display:grid;place-items:center;width:38px;height:38px;border:1px solid var(--divider-color);border-radius:50%;cursor:pointer}.days input:checked+span{background:var(--accent);border-color:var(--accent);color:white}.action-list{display:grid;gap:12px}.action-row{border:1px solid var(--divider-color);border-radius:12px;padding:14px}.action-top{display:flex;justify-content:space-between;align-items:center}.action-top button{padding:4px 8px}.capture{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:center}.picker-block,.dynamic-summary,.safe-note{border:1px solid var(--divider-color);border-radius:12px;padding:14px;margin:14px 0;background:var(--secondary-background-color)}.picker-title{gap:10px}.picker-search{margin:12px 0}.choice-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:8px;max-height:320px;overflow:auto}.choice-card{display:grid!important;grid-template-columns:auto 1fr;gap:10px;align-items:center;margin:0!important;padding:11px;border:1px solid var(--divider-color);border-radius:10px;background:var(--card-background-color);cursor:pointer}.choice-card input{position:absolute;opacity:0;pointer-events:none}.choice-mark{display:grid;place-items:center;width:24px;height:24px;border:2px solid var(--divider-color);border-radius:7px;color:transparent}.choice-card:has(input:checked){border-color:var(--accent);background:color-mix(in srgb,var(--accent) 10%,var(--card-background-color))}.choice-card input:checked+.choice-mark{background:var(--accent);border-color:var(--accent);color:white}.dynamic-summary,.safe-note{display:grid;gap:5px}.dynamic-summary button{justify-self:start;margin-top:6px}.alert,.notice{padding:12px;border-radius:10px;margin-top:12px}.alert{background:color-mix(in srgb,var(--error-color,#db4437) 15%,transparent);color:var(--error-color,#db4437)}.notice{background:color-mix(in srgb,#0f9d58 15%,transparent);color:#0b7a44}.empty{text-align:center;color:var(--secondary-text-color);padding:28px}.wide{grid-column:1/-1}.spinner{width:20px;height:20px;border:2px solid var(--divider-color);border-top-color:var(--accent);border-radius:50%;animation:spin 1s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}
    @media(max-width:700px){.shell{padding:14px}nav{margin-left:-14px;margin-right:-14px;padding:0 14px}.toolbar{grid-template-columns:1fr 1fr}.toolbar input,.toolbar-actions{grid-column:1/-1}.toolbar-actions>*{flex:1}.stats{grid-template-columns:repeat(3,1fr)}.stats div{padding:10px}.stats strong{font-size:20px}.two,.three,.capture{grid-template-columns:1fr}.modal{padding:0}.dialog{min-height:100vh;border-radius:0;padding:14px}.actions button{flex:1}.history-row{grid-template-columns:auto 1fr}.history-row>div:last-child{grid-column:2;text-align:left}.picker-title{align-items:flex-start;flex-direction:column}.picker-title button{width:100%}.choice-grid{grid-template-columns:1fr}}
  </style>`;}
}
customElements.define("programador-card",ProgramadorCard);
window.customCards=window.customCards||[];window.customCards.push({type:"programador-card",name:"Programador de Automatizaciones",description:"CRUD y ejecución de programaciones horarias y manuales persistentes"});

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
