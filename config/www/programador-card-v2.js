/* Programador v1.2.1: climatización, iconos y botones nativos. */
import '/local/programador-card.js?v=1.4.1';
const Base = customElements.get('programador-card');
if (!Base) throw new Error('Programador v1.1.1 no está disponible');
const GENERAL = 'climatizacion_general';
const ACTIONS = Object.freeze({
  heat_on: ['Encender calefacción','script.encender_calefaccion','Invierno'],
  heat_off: ['Apagar calefacción','script.apagar_calefaccion','Invierno'],
  cool_on: ['Encender refrigeración','script.encender_refrigeracion','Verano'],
  cool_off: ['Apagar refrigeración','script.apagar_refrigeracion','Verano']
});
const LEGACY = new Set(Object.values(ACTIONS).map(a=>'scene.casa_'+a[1].split('.')[1]));
const esc = v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize = s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const ICONS = [
 ['fire','Calefacción fuego calor'],['fire-off','Apagar calefacción'],['snowflake','Refrigeración frío verano'],['snowflake-off','Apagar refrigeración'],['thermometer','Temperatura'],['thermostat','Termostato'],['home-thermometer','Climatización casa'],['radiator','Radiador suelo calefacción'],['sun-snowflake','Invierno verano estación'],['air-conditioner','Aire acondicionado'],['fan','Ventilación ventilador'],['fan-off','Apagar ventilador'],['water-percent','Humedad'],['water','Agua'],['lightbulb','Luz iluminación'],['lightbulb-on','Encender luz'],['lightbulb-off','Apagar luz'],['lightbulb-group','Todas las luces'],['ceiling-light','Techo lámpara'],['lamp','Lámpara'],['led-strip-variant','Tira LED'],['power','Encender apagar'],['power-off','Apagar'],['toggle-switch','Interruptor'],['power-plug','Enchufe'],['weather-night','Noche luna dormir'],['weather-sunny','Día sol'],['weather-sunset','Atardecer'],['weather-sunset-up','Amanecer'],['weather-cloudy','Nubes'],['weather-rainy','Lluvia'],['weather-windy','Viento'],['clock-outline','Reloj horario'],['clock-start','Inicio temporizador'],['timer-outline','Temporizador cuenta atrás'],['calendar-clock','Calendario horario'],['calendar','Calendario'],['alarm','Alarma despertador'],['home','Casa hogar'],['home-outline','Casa'],['home-export-outline','Salir de casa'],['home-import-outline','Llegar a casa'],['door-open','Puerta abierta salida'],['door-closed','Puerta cerrada'],['lock','Cerrar seguridad'],['lock-open','Abrir seguridad'],['shield-home','Seguridad casa'],['bed','Cama dormitorio'],['baby-face-outline','Bebé Gonzalo'],['sofa','Salón sofá'],['desk','Despacho escritorio'],['shower','Ducha baño'],['toilet','Baño'],['silverware-fork-knife','Comedor comida'],['coffee','Café desayuno'],['fridge','Frigorífico cocina'],['dishwasher','Lavavajillas'],['washing-machine','Lavadora'],['robot-vacuum','Robot aspirador'],['awning','Toldo terraza'],['awning-outline','Toldo'],['blinds','Persianas'],['blinds-open','Abrir persianas'],['curtains','Cortinas'],['curtains-closed','Cerrar cortinas'],['window-open','Ventana abierta'],['window-closed','Ventana cerrada'],['arrow-up','Subir abrir'],['arrow-down','Bajar cerrar'],['play','Ejecutar iniciar'],['stop','Detener'],['pause','Pausa'],['restart','Reiniciar'],['restore','Restaurar'],['cog','Configuración'],['robot','Automatización robot'],['script-text-outline','Script'],['flash','Electricidad energía'],['battery','Batería'],['wifi','Red wifi'],['nas','Servidor NAS'],['bell','Notificación'],['check-circle','Correcto'],['alert-circle','Aviso error'],['account','Persona presencia'],['account-group','Familia personas'],['television','Televisión'],['music','Música'],['volume-high','Sonido volumen'],['volume-off','Silencio']
];
function uiAction(a){
  if(a.type!=='script'||a.operation!=='run'||a.save_before||a.target?.mode!=='entities'||a.target.entity_ids?.length!==1||Object.keys(a.params||{}).length) return a;
  const op=Object.keys(ACTIONS).find(k=>ACTIONS[k][1]===a.target.entity_ids[0]);
  return op?{id:a.id,type:GENERAL,operation:op}:a;
}
function storedAction(a){
  if(a.type!==GENERAL)return a;
  const spec=ACTIONS[a.operation];
  if(!spec)throw new Error('Acción de climatización no válida');
  return {id:a.id,type:'script',operation:'run',target:{mode:'entities',entity_ids:[spec[1]]},params:{}};
}
const option = selected=>`<option value="${GENERAL}" ${selected?'selected':''}>Climatización general</option>`;
function injectOption(html,selector){
  return html.replace(new RegExp(`(<select\\b[^>]*${selector}[^>]*>)([\\s\\S]*?)(</select>)`,'g'),(m,start,body,end)=>start+body+option(false)+'<option value="roomba">Roomba · Limpieza</option>'+end);
}
let preload;
function loadNativePicker(){
  if(customElements.get('ha-icon-picker'))return Promise.resolve();
  if(!preload)preload=(async()=>{
    try{
      const helpers=await window.loadCardHelpers?.();
      const card=await helpers?.createCardElement?.({type:'button',name:'Icono'});
      await card?.constructor?.getConfigElement?.();
    }catch(err){console.debug('Programador: selector nativo no precargado',err);}
  })();
  return preload;
}
class ProgramadorCardV2 extends Base {
  newAction(type='light'){
    if(type==='roomba'){
      const defaults=this._hass.states['sensor.danieta_roomba']?.attributes.defaults||[];
      const [intensidad,tipo]=defaults.map(k=>this._hass.states[k]?.state);
      return {...super.newAction('script'),target:{mode:'entities',entity_ids:['script.danieta_roomba']},params:{areas:[],vivienda:false,intensidad,tipo}};
    }
    if(type!==GENERAL)return super.newAction(type);
    return {id:super.newAction('script').id,type:GENERAL,operation:'heat_on'};
  }
  async openEditor(item=null){
    await super.openEditor(item);
    if(this.editor){this.editor.actions=this.editor.actions.map(uiAction);this.render();}
  }
  renderAutomation(a){
    const html=super.renderAutomation(a).replace('<div class="meta">',`<div class="meta"><span>Ámbito: ${esc({always:"Siempre",normal:"Solo normal",vacation:"Solo vacaciones"}[a.scope]||"Siempre")}${a.vacation_block?" · "+esc(a.vacation_block):""}</span>`);
    const favorites=this._hass.states['sensor.danieta_escenas_roomba']?.attributes.items||{};
    const scenes=a.actions?.filter(x=>x.params?.favorite_id)||[];
    if(scenes.length)return html.replace('<div class="meta">','<div class="meta">'+scenes.map(x=>{
      const item=favorites[x.params.favorite_id];
      return item?.available?`<span>★ ${esc(item.name)}</span>`:`<strong role="status">Revisar · ${esc(item?.name||'Favorito eliminado o Roomba+ sin conexión')}</strong>`;
    }).join('')+(a.expose_button?`<span>Widget · ${esc(a.button_entity_id||'Pendiente')}</span>`:''));
    if(!a.expose_button)return html;
    return html.replace('<div class="meta">',`<div class="meta"><span>Widget: ${a.button_entity_id?`<code style="overflow-wrap:anywhere;user-select:all">${esc(a.button_entity_id)}</code>`:'Botón pendiente de registro · actualiza la lista'}</span>`);
  }
  syncEditorBase(){
    super.syncEditorBase();
    const field=this.shadowRoot.querySelector('#editor [name="expose_button"]');
    if(field&&this.editor)this.editor.expose_button=field.checked;
    const scope=this.shadowRoot.querySelector('#editor [name="scope"]');if(scope&&this.editor)this.editor.scope=scope.value;
  }
  renderEditor(){
    let html=injectOption(super.renderEditor(),'id="add-type"');
    html=html.replace('</section>',`<label>Ámbito de ejecución<select name="scope">${Object.entries({always:"Siempre",normal:"Solo normal",vacation:"Solo vacaciones"}).map(([v,l])=>`<option value="${v}" ${(this.editor.scope||"always")===v?"selected":""}>${l}</option>`).join("")}</select></label><label class="check"><input name="expose_button" type="checkbox" ${this.editor.expose_button?'checked':''}> Exponer como botón (widgets Android)</label><small>Permite ejecutar esta automatización bajo demanda, aunque su horario esté desactivado.</small></section>`);
    return html.replace(/<label>Icono MDI<input name="icon" value="([^"]*)"><\/label>/,(_,val)=>`<div class="pg-icon-field"><label>Icono de la automatización</label><div class="pg-icon-current"><ha-icon id="pg-icon-preview" icon="${val}"></ha-icon><input name="icon" aria-label="Referencia MDI" value="${val}" placeholder="mdi:clock-outline"></div><div id="pg-native-picker" hidden></div><details id="pg-icon-catalog"><summary>Elegir icono visualmente</summary><input id="pg-icon-search" placeholder="Buscar: calefacción, luz, noche…" aria-label="Buscar iconos"><div class="pg-icon-grid">${ICONS.map(([id,label])=>`<button type="button" data-pg-icon="mdi:${id}" data-pg-search="${esc(normalize(id+' '+label))}" title="mdi:${id}"><ha-icon icon="mdi:${id}"></ha-icon><span>${esc(label)}</span></button>`).join('')}</div><small id="pg-no-icons" hidden>Sin resultados. Puedes escribir una referencia MDI manualmente.</small></details></div>`);
  }
  renderAction(a,i){
    if(a.type==='script'&&a.target?.entity_ids?.length===1&&a.target.entity_ids[0]==='script.danieta_roomba'){
      const p=a.params,info=this._hass.states['sensor.danieta_roomba']?.attributes||{};
      const favorites=this._hass.states['sensor.danieta_escenas_roomba']?.attributes.items||{};
      const selected=p.favorite_id;
      const source=`<label>Limpieza<select data-ai="${i}" data-field="source"><option value="">Personalizada · Matter</option>
       ${selected&&!favorites[selected]?'<option selected disabled>Revisar favorito no disponible</option>':''}
       ${Object.entries(favorites).map(([id,f])=>`<option value="${esc(id)}" ${selected===id?'selected':''} ${f.available?'':'disabled'}>★ ${esc(f.name)}${f.available?'':' · Sin conexión'}</option>`).join('')}</select></label>`;
      if(selected)return `<div class="action-row"><div class="action-top"><b>${i+1}. Favorito iRobot</b>${this.rowButtons(i)}</div>${source}<small>${favorites[selected]?.available?'Se utilizarán los ajustes de Roomba Home.':'No se ejecutará. Elige otro favorito o revisa Roomba+.'}</small></div>`;
      const choice=(key,name,on)=>`<label class="check"><input type="checkbox" data-ai="${i}" data-field="room" value="${esc(key)}" ${on?'checked':''}>${esc(name)}</label>`;
      const modes=(info.defaults||[]).map((eid,n)=>{
        const h=this._hass.states[eid],key=n?'tipo':'intensidad';
        return `<label>${esc(h?.attributes.friendly_name)}<select data-ai="${i}" data-field="${key}">${(h?.attributes.options||[]).map(v=>`<option ${v===p[key]?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`;
      }).join('');
      return `<div class="action-row"><div class="action-top"><b>${i+1}. Roomba · Limpieza</b>${this.rowButtons(i)}</div>
      ${source}${choice('','Toda la vivienda',p.vivienda)}
      <div class="two">${Object.entries(info.areas||{}).map(([id,name])=>choice(id,name,p.areas?.includes(id))).join('')}</div>
      <div class="two">${modes}</div><small>Si está ocupada se omitirá la limpieza. Elige el ámbito para gestionar las vacaciones.</small></div>`;
    }
    if(a.type!==GENERAL)return injectOption(super.renderAction(a,i),'data-field="type"');
    const spec=ACTIONS[a.operation]||ACTIONS.heat_on;
    return `<div class="action-row"><div class="action-top"><b>${i+1}. Climatización general</b>${this.rowButtons(i)}</div><div class="two"><label>¿Qué tipo?<select data-ai="${i}" data-field="type">${option(true)}${[['light','Luces'],['climate','Clima'],['fan','Ventiladores'],['cover','Persianas y toldos'],['switch','Interruptores'],['script','Scripts'],['scene','Escenas']].map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select></label><label>¿Qué deben hacer?<select data-ai="${i}" data-field="operation">${Object.entries(ACTIONS).map(([v,l])=>`<option value="${v}" ${v===a.operation?'selected':''}>${l[0]}</option>`).join('')}</select></label></div><div class="dynamic-summary"><b>${esc(spec[0])} · ${spec[2]}</b><span>Usa las consignas y los termostatos definidos en Climatización.</span><small>La acción se bloquea automáticamente si no corresponde a la estación activa.</small></div></div>`;
  }
  renderTargetPicker(action,i,entities){
    if(action.type==='scene'&&action.target.mode==='entities'){
      const selected=new Set(action.target.entity_ids||[]);
      entities=entities.filter(e=>!LEGACY.has(e.entity_id)||selected.has(e.entity_id));
    }
    return super.renderTargetPicker(action,i,entities);
  }
  updateActionField(el){
    const i=Number(el.dataset.ai),a=this.editor.actions[i];
    if(el.dataset.field==='source'){
      this.syncEditorBase();
      a.params=el.value?{favorite_id:el.value}:this.newAction('roomba').params;
      this.render();return;
    }
    if(['room','tipo','intensidad'].includes(el.dataset.field)&&a.target?.entity_ids?.[0]==='script.danieta_roomba'){
      this.syncEditorBase();
      const p=a.params;
      if(el.dataset.field==='room'){
        p.vivienda=!el.value&&el.checked;
        p.areas=!el.value?[]:el.checked?[...(p.areas||[]),el.value]:p.areas.filter(v=>v!==el.value);
      }else p[el.dataset.field]=el.value;
      this.render();return;
    }
    if(el.dataset.field==='type'&&el.value==='roomba'){
      this.syncEditorBase();this.editor.actions[i]=this.newAction('roomba');this.render();return;
    }
    if(el.dataset.field==='type'&&(a.type===GENERAL||el.value===GENERAL)){
      this.syncEditorBase();this.editor.actions[i]={...this.newAction(el.value),id:a.id};this.render();return;
    }
    if(a.type===GENERAL&&el.dataset.field==='operation'){
      this.syncEditorBase();if(ACTIONS[el.value])a.operation=el.value;this.render();return;
    }
    return super.updateActionField(el);
  }
  async submitEditor(event){
    event.preventDefault();
    this.syncEditorBase();
    this.editor.actions=this.editor.actions.map(storedAction);
    try{await super.submitEditor(event);}finally{
      if(this.editor){this.editor.actions=this.editor.actions.map(uiAction);this.render();}
    }
  }
  bind(){
    super.bind();
    const root=this.shadowRoot,input=root.querySelector('#editor input[name="icon"]');
    if(!input)return;
    const preview=root.querySelector('#pg-icon-preview'),catalog=root.querySelector('#pg-icon-catalog'),host=root.querySelector('#pg-native-picker');
    if(!preview||!catalog||!host)return;
    let picker;
    const choose=value=>{input.value=value;this.editor.icon=value;preview.setAttribute('icon',value||'mdi:clock-outline');if(picker&&picker.value!==value)picker.value=value;};
    input.addEventListener('input',()=>choose(input.value));
    root.querySelectorAll('[data-pg-icon]').forEach(btn=>btn.addEventListener('click',()=>{choose(btn.dataset.pgIcon);catalog.open=false;}));
    const search=root.querySelector('#pg-icon-search');
    search.addEventListener('input',()=>{const q=normalize(search.value).trim().split(/\s+/).filter(Boolean);let n=0;root.querySelectorAll('[data-pg-icon]').forEach(b=>{b.hidden=!q.every(t=>b.dataset.pgSearch.includes(t));if(!b.hidden)n++;});root.querySelector('#pg-no-icons').hidden=n!==0;});
    const attach=()=>{
      if(!input.isConnected||!customElements.get('ha-icon-picker')||picker)return;
      try{picker=document.createElement('ha-icon-picker');picker.hass=this._hass;picker.value=input.value;picker.label='Buscar en todos los iconos MDI';picker.addEventListener('value-changed',e=>{if(typeof e.detail?.value==='string')choose(e.detail.value);});host.append(picker);host.hidden=false;}
      catch(err){host.hidden=true;console.debug('Programador: catálogo alternativo activo',err);}
    };
    attach();loadNativePicker().then(attach);customElements.whenDefined('ha-icon-picker').then(attach);
  }
  styles(){return super.styles()+`<style>.pg-icon-field{min-width:0}.pg-icon-current{display:flex;align-items:center;gap:12px}.pg-icon-current ha-icon{--mdc-icon-size:32px;color:var(--primary-color);flex:none}.pg-icon-current input{min-width:0}#pg-native-picker{margin-top:8px}#pg-icon-catalog{margin-top:10px}#pg-icon-catalog summary{cursor:pointer;color:var(--primary-color);font-weight:600;padding:8px 0}.pg-icon-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(95px,1fr));gap:7px;max-height:300px;overflow:auto;margin-top:8px}.pg-icon-grid button{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0;padding:9px 5px;text-align:center}.pg-icon-grid ha-icon{--mdc-icon-size:25px;color:var(--primary-color)}.pg-icon-grid span{font-size:11px;overflow-wrap:anywhere}</style>`;}
}
if(!customElements.get('programador-card-v2'))customElements.define('programador-card-v2',ProgramadorCardV2);
