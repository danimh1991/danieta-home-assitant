const danietaVisual7=":is(button,a[href],input,select,textarea,summary,[tabindex]):focus-visible{outline:3px solid var(--primary-color,#008980);outline-offset:2px}:host{--d-sea:color-mix(in srgb,#139995 58%,var(--primary-text-color,#162d39));--d-paper:var(--card-background-color,#fff);--d-edge:var(--divider-color,#dce5eb);--d-tint:color-mix(in srgb,#17aba0 12%,var(--d-paper));--ha-card-border-radius:18px;--ha-card-box-shadow:none;--ha-card-border-color:var(--d-edge);}.shell .side{border-radius:18px}.side .top,.room .roomTitle{background:linear-gradient(112deg,#103345,#136067);color:white;border-radius:15px 15px 0 0}.side .top strong{font-size:18px;letter-spacing:-.02em}.side .top button.iconbtn,.roomTitle button.iconbtn{color:white;background:#10334575;border:1px solid #ffffff59;border-radius:12px}.room .roomDevice{border-radius:14px}.room summary{color:var(--d-sea)}.room .roomTitle{padding:9px 12px;border-radius:14px}.room .roomTitle h2,.room .roomTitle>ha-icon{color:white}.side .shortcuts button{background:var(--d-paper);color:var(--d-sea);border:1px solid var(--d-edge);border-radius:12px;font-weight:600;min-height:42px}.side .shortcuts button.active,.side .profilebar button.active{background:#096b67;color:white}";
/* Casa 3D Workspace 1.4.1 — customizable room popup entities; independent of Danieta/Android. */
(() => {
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

  // Solo el Plano usa Picture Studio. La petición se comparte durante la descarga.
  let pendingStudio, attempts=0
  function ensureStudio(){
    if(customElements.get('picture-studio'))return Promise.resolve()
    if(!pendingStudio){
      const url='/local/community/picture-studio-card/picture-studio.js'
      const retry=attempts++
      pendingStudio=import(retry?url+'?retry='+retry:url).then(()=>{
        if(!customElements.get('picture-studio'))throw Error('Picture Studio sin registrar')
      }).finally(()=>{pendingStudio=null})
    }
    return pendingStudio
  }

  const DOMAIN = 'casa_3d_workspace';
  const $ = (selector, root) => root?.querySelector(selector) ?? null;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const copy = value => JSON.parse(JSON.stringify(value));
  const uniq = arr => [...new Set(arr)];
  const ICONS = {entities:'mdi:star',actions:'mdi:gesture-tap-button',climate:'mdi:thermostat',sensors:'mdi:chart-line',calendar:'mdi:calendar',todo:'mdi:check-circle',android_collection:'mdi:widgets',danieta_group:'mdi:group'};
  const TYPES = {entities:'Entidades favoritas',actions:'Escenas y acciones',climate:'Climatización',sensors:'Sensores',calendar:'Calendario',todo:'Tareas',android_collection:'Colección de widgets Android',danieta_group:'Grupo de Danieta'};
  const domainOf = id => (id || '').split('.')[0];
  const validNumber = v => /^-?\d+(?:\.\d+)?$/.test(String(v));


  // --- V1.0.3: Native Picture Studio custom badge + interactive room drawer.
  // The badge is a genuine Lovelace badge, discoverable in Picture Studio's picker.
  const ROOMS = {
    salon: {name:'Salón', icon:'mdi:sofa', areaNames:['Salón','Salon'], temperature:'sensor.salon_salon_temperatura', humidity:'sensor.salon_salon_humedad', entities:['climate.salon_salon','climate.salon_aire_salon','switch.salon_lampara_enchufe','switch.salon_lamparita_enchufe','cover.salon_awning_0001']},
    cocina: {name:'Cocina', icon:'mdi:countertop', areaNames:['Cocina','Comedor'], entities:['switch.cocina_zona_cocina_interruptor_1','switch.cocina_zona_cocina_interruptor_2','switch.comedor_comedor_interruptor_1']},
    terraza: {name:'Terraza', icon:'mdi:balcony', areaNames:['Terraza'], entities:['switch.terraza_terraza_interruptor_1','cover.salon_awning_0001']},
    despacho: {name:'Despacho', icon:'mdi:desk', areaNames:['Despacho'], temperature:'sensor.despaho_despacho_temperatura', humidity:'sensor.despaho_despacho_humedad', entities:['climate.despaho_despacho']},
    gonzalo: {name:'Gonzalo', icon:'mdi:teddy-bear', areaNames:['Gonzalo'], temperature:'sensor.gonzalo_gonzalo_temperatura', humidity:'sensor.gonzalo_gonzalo_humedad', entities:['climate.gonzalo_gonzalo']},
    dormitorio: {name:'Dormitorio', icon:'mdi:bed-king', areaNames:['Dormitorio','Habitación principal','Habitacion principal'], temperature:'sensor.dormitorio_habitacion_principal_temperatura', humidity:'sensor.dormitorio_habitacion_principal_humedad', entities:['climate.dormitorio_habitacion_principal','cover.dormitorio_awning_0002']},
    bano_pasillo: {name:'Baño pasillo', icon:'mdi:shower', areaNames:['Baño pasillo','Bano pasillo'], climate:'climate.bano_pasillo_bano_pasillo', entities:['climate.bano_pasillo_bano_pasillo','switch.bano_pasillo_bano_pasillo_interruptor_1','switch.bano_pasillo_bano_pasillo_interruptor_2','cover.extractor_bano']},
    bano_principal: {name:'Baño principal',icon:'mdi:bathtub', areaNames:['Baño Habitación','Baño principal','Bano Habitacion'], entities:['switch.bano_habitacion_espejo_bano_interruptor_1']},
    pasillo: {name:'Pasillo',icon:'mdi:door-open',areaNames:['Pasillo'],entities:[]},
    entrada: {name:'Entrada',icon:'mdi:door-open', areaNames:['Entrada','Recibidor'], entities:[]}
  };
  function nativeRoom(hass,key){
    const areas=hass?.states['sensor.danieta_roomba']?.attributes.areas||{};
    const names=ROOMS[key]?.areaNames||[];
    return Object.keys(areas).find(id=>id===key)||Object.keys(areas).find(id=>names.some(n=>n.toLowerCase()===areas[id].toLowerCase()));
  }
  const ROOM_BADGE_TYPE='custom:casa3d-room-badge';
  const degrees=new Intl.NumberFormat('es-ES',{maximumFractionDigits:1});
  class Casa3DRoomBadge extends HTMLElement {
    static getStubConfig(){return {type:ROOM_BADGE_TYPE,room:'salon'};}
    static getConfigElement(){return document.createElement('casa3d-room-badge-editor');}
    constructor(){super();this.attachShadow({mode:'open'});this._config={room:'salon'};this._hass=null;}
    _connectSelection(){
      let parent=this;
      while(parent&&parent.localName!=='casa-3d-workspace')parent=parent.getRootNode()?.host;
      this.workspace=parent;
      parent?.addEventListener('room-selection',this.paint=()=>this._render());
      this._render();
    }
    disconnectedCallback(){this.workspace?.removeEventListener('room-selection',this.paint)}
    setConfig(config){this.badgeKey=null;this._config={...config};this._render();}
    set hass(hass){this._hass=hass;this._render();}
    get hass(){return this._hass;}
    connectedCallback(){this._connectSelection();}
    _render(){
      const config=this._config||{};const room=ROOMS[config.room]||ROOMS.salon;
      const tempId=config.temperature||room.temperature;
      const humId=config.humidity||room.humidity;
      const climateId=room.climate;
      const reading=(id,attr)=>{
        const state=this._hass?.states?.[id];if(!state)return null;
        const val=attr?state.attributes?.[attr]:state.state;
        const n=Number(val);return val===null||val===undefined||val===''||!Number.isFinite(n)||['unknown','unavailable'].includes(String(val))?null:n;
      };
      const t=reading(tempId)?? (tempId ? null : reading(climateId,'current_temperature'));
      const h=reading(humId);
      const hum=h===null?'—':Math.round(h)+'%';
      const title=config.name?.trim()||room.name;
      const icon=config.icon?.trim()||room.icon;
      const compact=config.compact===true;
      const key=JSON.stringify([t,hum,title,icon,compact,config.room,tempId,humId,climateId])
      if(!this.workspace?.picker&&this.badgeKey===key)return
      this.badgeKey=this.workspace?.picker?null:key
      const temp=t===null?'—':degrees.format(t)+'°';
      this.shadowRoot.innerHTML=`<style>
        :host{display:inline-block;color:#fff;cursor:pointer;vertical-align:middle;--mdi-icon-size:16px;touch-action:manipulation}
        button{display:flex;flex-direction:column;justify-content:center;align-items:stretch;box-sizing:border-box;min-width:${compact?'95':'124'}px;max-width:176px;min-height:${compact?'43':'58'}px;padding:${compact?'6px 9px':'8px 11px'};border-radius:14px;border:1px solid rgba(255,255,255,.22);color:#fff;background:linear-gradient(145deg,rgba(33,39,50,.94),rgba(21,25,34,.91));box-shadow:0 6px 19px rgba(0,0,0,.32);font:inherit;text-align:left;cursor:pointer;white-space:nowrap;touch-action:manipulation}
        button:hover{border-color:rgba(255,211,106,.55);filter:brightness(1.09)}button:focus-visible{outline:2px solid #ffd36a;outline-offset:2px}
        .title{display:flex;align-items:center;gap:7px;min-width:0;font-size:${compact?'11':'12'}px;font-weight:650;line-height:1.35}.title ha-icon{color:#ffd36a;--mdc-icon-size:16px;flex-shrink:0}.title span{overflow:hidden;text-overflow:ellipsis}
        .readings{display:flex;gap:13px;font-size:${compact?'10':'11'}px;margin-top:5px;color:#e3eaf3;align-items:center;line-height:1.3}.readings span{display:flex;align-items:center;gap:3px}.readings ha-icon{--mdc-icon-size:13px;color:#f5bf72}.readings span:nth-child(2) ha-icon{color:#8ec9f4}
        .cta{font-size:10px;color:#9eafbf;margin-top:4px}
        @container plano (max-width:1050px){
        button{min-width:0;width:clamp(68px,13cqw,114px);padding:5px;min-height:44px}
        .title{font-size:11px}.title span{white-space:normal;text-align:center}.title,.readings{justify-content:center;gap:3px}.readings ha-icon{display:none}.cta{font-size:9px;text-align:center}}
        @container plano (max-width:720px){.title ha-icon,.readings span+span,.cta{display:none}.title{font-size:11px;white-space:normal;text-align:center}.title span{overflow-wrap:anywhere}}
        @container plano (max-width:550px){
          button{width:clamp(54px,15cqw,68px);padding:3px;height:44px}
          .title{font-size:10px;line-height:1.05}.readings{margin-top:2px;font-size:10px}
          .cta{display:none!important}
          button[data-zone="pasillo"]{transform:translate(-5cqw,-3.6cqw)}
          button[data-zone="bano_pasillo"]{transform:translate(-2cqw,1cqw)}
        }
        ${danietaVisual7}</style><button data-zone="${esc(config.room)}" type="button" title="Abrir controles de ${esc(title)}" aria-label="Abrir controles de ${esc(title)}"><div class="title"><ha-icon icon="${esc(icon)}"></ha-icon><span>${esc(title)}</span></div>${tempId||humId||climateId?`<div class="readings">${tempId||climateId?`<span><ha-icon icon="mdi:thermometer"></ha-icon>${esc(temp)}</span>`:''}${humId?`<span><ha-icon icon="mdi:water-percent"></ha-icon>${esc(hum)}</span>`:''}</div>`:`<div class="cta">Abrir controles ›</div>`}</button>`;
      const control=this.shadowRoot.querySelector('button'),picker=this.workspace?.picker;
      if(picker){
        const id=nativeRoom(this._hass,config.room),selected=picker.rooms.includes(id);
        control.disabled=!id;control.style.opacity=id?'1':'.45';
        control.setAttribute('aria-pressed',String(selected));
        control.setAttribute('aria-label',title);
        control.title=id?'Seleccionar '+title:'Sin segmento';
        if(id){
          control.style.borderColor=selected?'#72efd1':'#ffd36a';
          if(selected)control.style.cssText+=';outline:3px solid #72efd1;background:linear-gradient(145deg,#17675c,#133f40)';
          control.querySelector('.title ha-icon').setAttribute('icon',selected?'mdi:check-circle':'mdi:circle-outline');
          control.lastElementChild.outerHTML='<span class="cta" style="color:#fff">'+(selected?'Seleccionada':'Seleccionar')+'</span>';
        }
      }
      control.onclick=e=>{
        // Picture Studio's preview owns taps and drag gestures while editing.
        const host=this.getRootNode()?.host;
        if(host?.editing)return;
        this.dispatchEvent(new CustomEvent('casa3d-open-room',{detail:{...config,room:config.room||'salon'},bubbles:true,composed:true}));
      };
    }
  }
  // Keep the existing room identifiers and existing badge positions intact.
  // New popup_* configuration lives inside each Picture Studio badge config.
  const roomDefaults = (config) => {
    const room=ROOMS[config.room]||ROOMS.salon;
    return uniq([...(room.entities||[]),...(config.entities||[])]).filter(Boolean);
  };
  const areaIdsForRoom=(room,registry)=>{
    const names=(room.areaNames||[]).map(n=>n.toLocaleLowerCase('es-ES'));
    return registry.areas.filter(a=>names.includes(a.name.toLocaleLowerCase('es-ES'))).map(a=>a.area_id);
  };
  const entitiesInArea=(room,registry)=>{
    if(!registry)return [];
    const ids=areaIdsForRoom(room,registry);
    const deviceArea=new Map(registry.devices.map(d=>[d.id,d.area_id]));
    return uniq(registry.entities.filter(e=>ids.includes(e.area_id||deviceArea.get(e.device_id)) && e.entity_id && !e.disabled_by && e.entity_id!=="cover.bano_pasillo_extractor_bano_cortina").map(e=>e.entity_id));
  };
  const roomPopupSelection=(config,registry)=>{
    const room=ROOMS[config.room]||ROOMS.salon;
    const explicit=Array.isArray(config.popup_entities)?config.popup_entities:roomDefaults(config);
    const excluded=new Set(config.popup_excluded||[]);
    const area=config.popup_auto_area!==false?entitiesInArea(room,registry):[];
    return uniq([...explicit,...area]).filter(id=>id&&!excluded.has(id));
  };
  class Casa3DRoomBadgeEditor extends HTMLElement {
    constructor(){super();this.attachShadow({mode:'open'});this._config={room:'salon',type:ROOM_BADGE_TYPE};this._registry=null;this._loadingRegistry=false;this._search='';}
    setConfig(cfg){this._config={...cfg};this._render();}
    set hass(hass){this._hass=hass;this._loadRegistry();}
    connectedCallback(){this._loadRegistry();}
    async _loadRegistry(){
      if(!this.isConnected||!this._hass?.callWS||this._registry||this._loadingRegistry)return;
      this._loadingRegistry=true;
      try{
        const [areas,entities,devices]=await Promise.all([
          this._hass.callWS({type:'config/area_registry/list'}),
          this._hass.callWS({type:'config/entity_registry/list'}),
          this._hass.callWS({type:'config/device_registry/list'})
        ]);
        this._registry={areas,entities,devices};
      }catch(err){console.info('Casa 3D: registro de áreas no disponible para editor',err);}
      finally{this._loadingRegistry=false;if(this.isConnected)this._render();}
    }
    _selected(){return roomPopupSelection(this._config,this._registry);}
    _commit(patch,render=true){
      const next={...this._config,...patch,type:ROOM_BADGE_TYPE};
      this._config=next;
      this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:next},bubbles:true,composed:true}));
      if(render)this._render();
    }
    _setList(list,excluded=this._config.popup_excluded||[]){
      this._commit({popup_entities:uniq(list),popup_excluded:uniq(excluded)});
    }
    _move(id,offset){
      const list=this._selected();const from=list.indexOf(id);const to=from+offset;
      if(from<0||to<0||to>=list.length)return;
      [list[from],list[to]]=[list[to],list[from]];
      // Materialize the visible order. Later auto-discovered items are appended.
      this._setList(list);
    }
    _add(id){
      if(!this._hass?.states?.[id])return;
      const list=this._selected();if(!list.includes(id))list.push(id);
      this._search='';
      this._setList(list,(this._config.popup_excluded||[]).filter(x=>x!==id));
    }
    _remove(id){
      const list=this._selected().filter(x=>x!==id);
      // Exclusion ensures an auto-discovered area entity does not return.
      this._setList(list,[...(this._config.popup_excluded||[]),id]);
    }
    _render(){
      const c=this._config;const room=ROOMS[c.room]||ROOMS.salon;
      const selected=this._selected();
      const roles=c.popup_roles||{};
      const selectedHtml=selected.map((id,i)=>{
        const state=this._hass?.states?.[id];
        const label=state?.attributes?.friendly_name||id;
        return `<div class="chosen" draggable="true" data-entity="${esc(id)}">
          <span class="grip" title="Arrastra para reordenar">⠿</span>
          <span class="entity-label" title="${esc(id)}">${esc(label)}<small>${esc(id)}</small></span>
          <select class="role" data-role="${esc(id)}" aria-label="Ubicación de ${esc(label)}">
            <option value="main" ${roles[id]!=='secondary'?'selected':''}>Principal</option>
            <option value="secondary" ${roles[id]==='secondary'?'selected':''}>Secundario</option>
          </select>
          <button type="button" data-up="${esc(id)}" title="Subir" ${i===0?'disabled':''}>↑</button>
          <button type="button" data-down="${esc(id)}" title="Bajar" ${i===selected.length-1?'disabled':''}>↓</button>
          <button type="button" class="remove" data-remove="${esc(id)}" title="Quitar del popup">✕</button>
        </div>`;
      }).join('');
      this.shadowRoot.innerHTML=`<style>
      :host{display:block;color:var(--primary-text-color);font:inherit}
      label{display:block;margin:10px 0;font-size:13px}
      select,input{font:inherit;width:100%;box-sizing:border-box;margin-top:5px;padding:8px;color:inherit;background:var(--card-background-color,#30343a);border:1px solid var(--divider-color,#777);border-radius:8px}
      .check{display:flex;align-items:center;gap:8px}.check input{width:auto;margin:0}
      .hint{font-size:12px;opacity:.73;line-height:1.45;margin:6px 0}
      h4{margin:18px 0 7px;font-size:14px}
      .chosen{display:flex;align-items:center;gap:4px;padding:6px 4px;border:1px solid var(--divider-color,#555);border-radius:9px;margin:5px 0;background:var(--secondary-background-color,#252b33);min-width:0}
      .chosen.dragging{opacity:.5}.chosen.over{outline:2px solid var(--primary-color,#ffd36a)}
      .entity-label{font-size:12px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.entity-label small{display:block;font-size:10px;opacity:.65;overflow:hidden;text-overflow:ellipsis}
      .chosen .role{font-size:11px;width:106px;flex:0 0 106px;margin:0;padding:5px 3px}
      button{color:inherit;cursor:pointer;background:var(--card-background-color,#30343a);border:1px solid var(--divider-color,#666);border-radius:7px;min-width:25px;height:29px;padding:2px 5px}
      button:disabled{opacity:.3;cursor:default}.remove{color:#ffb1b1}.grip{cursor:grab;user-select:none;opacity:.8}
      .results{max-height:160px;overflow:auto;border:1px solid var(--divider-color,#555);border-radius:8px;margin-top:6px}
      .result{width:100%;height:auto;text-align:left;border:0;border-bottom:1px solid var(--divider-color,#555);border-radius:0;padding:7px;font-size:12px}
      .result small{display:block;opacity:.65}.empty{font-size:12px;opacity:.7;padding:8px}
      ${danietaVisual7}</style>
      <label>Estancia<select id="room">${Object.entries(ROOMS).map(([id,r])=>`<option value="${id}" ${id===(c.room||'salon')?'selected':''}>${esc(r.name)}</option>`).join('')}</select></label>
      <label>Nombre personalizado (opcional)<input id="name" value="${esc(c.name||'')}" placeholder="Nombre de la estancia"></label>
      <label>Icono (opcional)<input id="icon" value="${esc(c.icon||'')}" placeholder="mdi:sofa"></label>
      <label>Sensor de temperatura (opcional)<input id="temperature" value="${esc(c.temperature||'')}" placeholder="sensor... (si no, predefinido)"></label>
      <label>Sensor de humedad (opcional)<input id="humidity" value="${esc(c.humidity||'')}" placeholder="sensor... (si no, predefinido)"></label>
      <label class="check"><input id="compact" type="checkbox" ${c.compact?'checked':''}> Diseño compacto</label>
      <h4>Dispositivos del popup · ${selected.length}</h4>
      <label class="check"><input id="auto-area" type="checkbox" ${c.popup_auto_area!==false?'checked':''}> Incluir automáticamente dispositivos de las áreas de ${esc(room.name)}</label>
      <p class="hint">Puedes excluir cualquier dispositivo, incluidos los detectados automáticamente. Los cambios se guardan en esta etiqueta. Arrastra para reordenar o usa las flechas en tablet.</p>
      <div id="selected">${selectedHtml||'<div class="empty">Ningún dispositivo seleccionado.</div>'}</div>
      <label>Buscar entidad para añadir<input id="search" value="${esc(this._search)}" placeholder="Nombre o identificador (ej.: comedor)"></label>
      <div class="results" id="results"></div>
      <p class="hint">«Principal» aparece como control destacado (los termostatos mantienen su tarjeta). «Secundario» aparece en una sección informativa. Los sensores ambientales de la cabecera se configuran arriba.</p>`;
      const get=id=>this.shadowRoot.getElementById(id);
      for(const id of ['name','icon','temperature','humidity'])get(id).addEventListener('change',()=>this._commit({[id]:get(id).value.trim()},false));
      get('room').addEventListener('change',()=>{
        const newRoom=get('room').value;
        // Changing room starts with that room's defaults; no cross-room devices leak.
        this._commit({room:newRoom,popup_entities:undefined,popup_excluded:[],popup_roles:{}});
      });
      get('compact').addEventListener('change',()=>this._commit({compact:get('compact').checked},false));
      get('auto-area').addEventListener('change',()=>this._commit({popup_auto_area:get('auto-area').checked}));
      this.shadowRoot.querySelectorAll('[data-remove]').forEach(btn=>btn.onclick=()=>this._remove(btn.dataset.remove));
      this.shadowRoot.querySelectorAll('[data-up]').forEach(btn=>btn.onclick=()=>this._move(btn.dataset.up,-1));
      this.shadowRoot.querySelectorAll('[data-down]').forEach(btn=>btn.onclick=()=>this._move(btn.dataset.down,1));
      this.shadowRoot.querySelectorAll('[data-role]').forEach(sel=>sel.onchange=()=>this._commit({popup_roles:{...this._config.popup_roles,[sel.dataset.role]:sel.value}},false));
      this.shadowRoot.querySelectorAll('.chosen').forEach(row=>{
        row.addEventListener('dragstart',e=>{this._dragEntity=row.dataset.entity;row.classList.add('dragging');if(e.dataTransfer){e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',this._dragEntity);}});
        row.addEventListener('dragend',()=>{row.classList.remove('dragging');this._dragEntity=null;});
        row.addEventListener('dragover',e=>{e.preventDefault();row.classList.add('over');});
        row.addEventListener('dragleave',()=>row.classList.remove('over'));
        row.addEventListener('drop',e=>{
          e.preventDefault();row.classList.remove('over');
          const source=this._dragEntity;const target=row.dataset.entity;
          const list=this._selected();const from=list.indexOf(source),to=list.indexOf(target);
          if(from>=0&&to>=0&&from!==to){list.splice(from,1);list.splice(to,0,source);this._setList(list);}
        });
      });
      const search=get('search'),results=get('results');
      const draw=()=>{
        const q=search.value.toLocaleLowerCase('es-ES').trim();this._search=search.value;
        const taken=new Set(this._selected());
        // Limit DOM work on large HA instances; no arbitrary default entities.
        const all=Object.keys(this._hass?.states||{}).filter(id=>!taken.has(id));
        const matches=q?all.filter(id=>id.toLocaleLowerCase('es-ES').includes(q)||(this._hass.states[id].attributes?.friendly_name||'').toLocaleLowerCase('es-ES').includes(q)).slice(0,40):[];
        results.innerHTML=matches.length?matches.map(id=>`<button class="result" type="button" data-add="${esc(id)}">${esc(this._hass.states[id].attributes?.friendly_name||id)}<small>${esc(id)}</small></button>`).join(''):`<div class="empty">${q?'Sin resultados.':'Escribe para buscar dispositivos de Home Assistant.'}</div>`;
        results.querySelectorAll('[data-add]').forEach(btn=>btn.onclick=()=>this._add(btn.dataset.add));
      };
      search.addEventListener('input',draw);draw();
    }
  }
  if(!customElements.get('casa3d-room-badge')) customElements.define('casa3d-room-badge',Casa3DRoomBadge);
  if(!customElements.get('casa3d-room-badge-editor')) customElements.define('casa3d-room-badge-editor',Casa3DRoomBadgeEditor);
  window.customBadges=window.customBadges||[];
  if(!window.customBadges.some(b=>b.type==='casa3d-room-badge')) window.customBadges.push({type:'casa3d-room-badge',name:'Casa 3D · Habitación',description:'Tarjeta de estancia con temperatura, humedad y popup de controles'});

  class Casa3DWorkspace extends HTMLElement {
    static getStubConfig() { return {type:'custom:casa-3d-workspace'}; }
    static getConfigElement() { return document.createElement('casa-3d-workspace-editor'); }
    constructor() {
      super(); this.attachShadow({mode:'open'}); this._state=null; this._ready=false; this._loading=false;
      this._hass=null; this._floorElement=null; this._collections=[]; this._groups=[]; this._view=localStorage.getItem('casa3d.active_profile')||''; this._subscribed=false;
      this._raf=0; this._resize=()=>this._requestSize();
    }
    setConfig(config) {this._config={...config}; this._requestSize();}
    set hass(hass) {
      this._hass=hass;
      if(!this.isConnected)return;
      if(this._connection!==hass.connection)this._bind();
      this._schedule();
    }
    getCardSize(){return 1}
    connectedCallback(){
      if(!this._mounted)this._mount();
      this._prepareStudio();
      window.addEventListener('resize',this._resize);
      window.visualViewport?.addEventListener('resize',this._resize);
      this._wake=()=>{if(!document.hidden){this._requestSize();this._schedule()}};
      document.addEventListener('visibilitychange',this._wake);
      this._observer=new ResizeObserver(this._resize);this._observer.observe(this);if(this._floorElement)this._observer.observe(this._floorElement);
      if(this._hass){this._bind();this._schedule()}
    }
    disconnectedCallback(){
      window.removeEventListener('resize',this._resize);
      window.visualViewport?.removeEventListener('resize',this._resize);
      document.removeEventListener('visibilitychange',this._wake);
      this._observer?.disconnect();cancelAnimationFrame(this._raf);
      cancelAnimationFrame(this._frame);this._frame=0;
      this._unbind();
      if(this._updateRoom)this._closeDialog();
    }
    _unbind(){
      this._epoch={};
      this._loading=false;
      for(const off of this._off||[])off();
      this._off=[];this._connection=null;this._roomRegistry=null;
      clearTimeout(this._groupTimer);
    }
    _bind(){
      this._unbind();
      const c=this._connection=this._hass.connection,epoch=this._epoch;
      this._offline=c?.connected===false;
      const reload=()=>{this._dirty=true;this._schedule()};
      const ready=()=>{this._offline=false;this._roomRegistry=null;reload()};
      const lost=()=>{this._offline=true;this._schedule()};
      for(const [name,fn] of [['ready',ready],['disconnected',lost]]){
        c?.addEventListener?.(name,fn);
        this._off.push(()=>c?.removeEventListener?.(name,fn));
      }
      const sub=async(event,fn)=>{
        try{
          const off=await c.subscribeEvents(()=>{if(epoch===this._epoch)fn()},event);
          if(epoch===this._epoch)this._off.push(off);else off();
        }catch(e){if(epoch===this._epoch)console.warn('Plano',event,e)}
      };
      if(c?.subscribeEvents){
        sub(DOMAIN+'_updated',reload);
        for(const name of ['danieta_config_changed','entity_registry_updated','label_registry_updated','danieta_widget_manager_collections_changed','area_registry_updated','device_registry_updated']){
          sub(name,()=>{
            this._roomRegistry=null;
            if(!this._uses('danieta_group')&&!this._uses('android_collection'))return;
            clearTimeout(this._groupTimer);this._groupTimer=setTimeout(reload,500);
          });
        }
      }
      reload();
    }
    _uses(type){return this._state?.profiles.some(p=>p.widgets.some(w=>w.type===type))}
    _schedule(){
      if(this._frame||document.hidden||!this.isConnected||!this._hass)return;
      this._frame=requestAnimationFrame(()=>{
        this._frame=0;
        if(document.hidden||!this.isConnected)return;
        if(this._dirty&&!this._offline&&!this._loading&&!this._dialog)this._load();
        const h=this._hass;
        if(this._updateRoom){
          this._updateRoom();
          for(const el of this._dialog.querySelectorAll('#room-climate>*,danieta-roomba'))el.hass=h;
          return;
        }
        if(this.picker)this.picker.hass=h;
        if(this._floorElement)this._floorElement.hass=h;
        if(this._ready&&!this.picker)this._refreshStates();
      });
    }
    _mount() {
      this._mounted=true;
      this.shadowRoot.innerHTML=`<style>
      :host{display:block;min-width:0;color:var(--primary-text-color);font-family:var(--paper-font-body1_-_font-family,Roboto,Arial,sans-serif)}
      .shell{box-sizing:border-box;display:flex;align-items:stretch;gap:12px;width:100%;min-width:0;max-width:100%;overflow:hidden;padding:0 6px 6px 0}
      .floor{flex:0 0 auto;min-width:0;display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:16px;background:#15191f}
      .floor > *{display:block;width:100%;max-width:100%;box-sizing:border-box}
      .side{flex:1 1 0;min-width:0;max-width:100%;display:flex;flex-direction:column;border-radius:16px;background:var(--card-background-color,#1f252d);border:1px solid var(--divider-color,#444);overflow:hidden}
      .top{display:flex;align-items:center;gap:6px;flex-shrink:0;padding:10px 12px;border-bottom:1px solid var(--divider-color,#444)}
      .top strong{font-size:15px;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .profilebar{display:flex;gap:5px;flex-wrap:wrap;padding:9px 10px 5px;flex:0 0 auto}
      button,select,input{font:inherit}button{border:1px solid var(--divider-color,#555);background:var(--secondary-background-color,#2b3441);color:var(--primary-text-color,#fff);border-radius:11px;padding:8px 10px;cursor:pointer;min-height:36px}button:hover{filter:brightness(1.13)}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--primary-color,#63a3e6)}
      button.active{background:var(--primary-color,#467cbd);color:var(--text-primary-color,#fff)}button.iconbtn{padding:7px;min-width:36px;display:inline-grid;place-items:center}ha-icon{--mdc-icon-size:20px}
      .widgets{padding:6px 10px 14px;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:9px;flex:1}
      .widget{border-radius:12px;padding:10px;background:var(--secondary-background-color,#29303b);border:1px solid var(--divider-color,#404853)}
      .widgethead{display:flex;gap:5px;align-items:center;margin-bottom:8px}.widgethead b{flex:1;font-size:13px}.widgethead button{font-size:12px;min-height:30px;padding:3px 8px}
      .entitygrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:7px}
      .entitybtn{display:flex;gap:7px;align-items:center;text-align:left;overflow:hidden;min-height:47px;border-radius:10px}.entitybtn.on{background:#615133;color:#ffe197}.entitybtn span{display:flex;flex-direction:column;min-width:0;gap:3px}.entitybtn small{color:inherit;opacity:.74;font-size:11px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.entitybtn b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;max-width:100%}
      .climatebox{display:grid;grid-template-columns:1fr 1fr;gap:8px}.climatebox button{min-height:48px}
      .muted{opacity:.68;font-size:12px}.err{color:var(--error-color,#ff8a80)}
      .footer{flex:0 0 auto;text-align:right;padding:5px 10px 8px;border-top:1px solid var(--divider-color,#444);font-size:11px;opacity:.7}
      .overlay{position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.68);display:grid;place-items:center;padding:12px;box-sizing:border-box}
      .modal{box-sizing:border-box;background:var(--card-background-color,#20252e);border:1px solid var(--divider-color,#445);color:var(--primary-text-color,#fff);border-radius:17px;width:min(760px,96vw);max-height:92dvh;overflow:auto;padding:16px}
      .modal.wide{width:min(1150px,98vw)}.modal h2{margin:0 0 10px;font-size:20px}.modal label{display:block;font-size:13px;margin:9px 0}.modal input,.modal select{display:block;width:100%;box-sizing:border-box;border-radius:8px;padding:9px;margin-top:4px;background:var(--secondary-background-color,#303b49);color:inherit;border:1px solid var(--divider-color,#555)}
      .modal input[type=checkbox]{width:auto;display:inline-block}.modal .row{display:flex;gap:7px;flex-wrap:wrap;align-items:center;margin-top:10px}.modal .row.end{justify-content:flex-end}
      .floorEditorLayout{display:grid;grid-template-columns:minmax(295px,0.82fr) minmax(0,1.18fr);gap:14px;align-items:start;min-height:0}
      .editorArea{min-height:280px;max-height:61dvh;overflow:auto;min-width:0}.editorArea > *{display:block}
      .floorPreviewWrap{min-width:0;max-height:61dvh;overflow:auto;border:1px solid var(--divider-color,#444);border-radius:12px;padding:8px;background:var(--secondary-background-color,#141923)}
      .floorPreviewWrap > picture-studio{display:block;max-width:100%;margin:auto}
      .previewTitle{font-size:13px;font-weight:600;margin:0 0 8px}
      @media(max-width:850px){.floorEditorLayout{grid-template-columns:1fr}.editorArea{max-height:40dvh;min-height:180px}.floorPreviewWrap{max-height:39dvh}}
      .roomTitle{display:flex;gap:9px;align-items:center;margin-bottom:12px}.roomTitle h2{flex:1;margin:0}.roomTitle>ha-icon{color:#ffd36a;--mdc-icon-size:24px}
      .roomSummary{background:var(--secondary-background-color,#29313b);padding:11px 12px;border-radius:12px;font-size:13px;line-height:1.6}.roomSummary .sep{opacity:.4;margin:0 7px}
      .roomDevices{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:7px}.roomDevice{display:flex;min-width:0;border:1px solid var(--divider-color,#444);border-radius:10px;overflow:hidden;background:var(--secondary-background-color,#28303a)}
      .roomDevice button{border:0;border-radius:0;background:transparent;display:flex;align-items:center;gap:9px;min-width:0}.roomDevice button:first-child{flex:1;text-align:left}.roomDevice button>span{display:flex;flex-direction:column;min-width:0;gap:4px;overflow:hidden;text-overflow:ellipsis}.roomDevice small{opacity:.7}.roomDevice button.on{color:#ffd36a;background:rgba(240,190,92,.18)}.roomExtra{display:block;text-align:left}.roomClimate{display:grid;grid-template-columns:repeat(auto-fit,minmax(245px,1fr));gap:8px}.modal h3{margin:16px 0 9px}
      .entitypick{max-height:240px;overflow:auto;border:1px solid var(--divider-color,#555);padding:8px;border-radius:9px;display:grid;grid-template-columns:1fr 1fr;gap:3px}
      .entitypick label{margin:0;padding:5px;word-break:break-word}.entitypick input{margin:0 5px 0 0}
      .widgetedit{display:flex;gap:5px;align-items:center;margin:5px 0;padding:7px;border-radius:8px;background:var(--secondary-background-color,#303b49)}.widgetedit span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
      @media(max-width:700px){.shell{flex-direction:column;overflow:visible}.floor{width:100%!important;height:auto!important}.side{min-height:200px;max-height:none}.widgets{overflow:visible}.entitypick{grid-template-columns:1fr}}
      .side .entitybtn b{white-space:normal;overflow-wrap:anywhere;line-height:1.25}.side .entitybtn{padding:10px 6px;flex-shrink:0}.side .entitygrid{flex-shrink:0}.side .entitybtn small{white-space:normal}.shortcuts{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:8px}.shortcuts button{min-height:40px;border-radius:12px}.shortcuts button[aria-pressed=true]{color:var(--primary-color);border-color:currentColor}.side [hidden]{display:none!important}
      #floor{container:plano / inline-size}#floor>picture-studio{height:auto}
      .shell.stack{flex-direction:column;overflow:visible}.stack .side{min-height:200px;flex:auto}.stack .widgets{overflow:visible}
      .modal.room{width:min(690px,calc(100vw - 28px));overscroll-behavior:contain;padding:0 16px 16px}
      .room .roomTitle{position:sticky;top:0;background:var(--card-background-color,#20252e);z-index:3;padding:10px 0;margin:0}
      .roomTitle h2{margin:0}.room button,.room summary{min-height:46px;min-width:46px}
      .roomDevice button.verbal:last-child{font-size:13px;font-weight:600;min-width:80px;padding:8px;min-height:46px}
      .roomDevice button.on.verbal{color:var(--primary-text-color);background:rgba(245,174,42,.22)}
      .roomDevice button:first-child b{overflow-wrap:anywhere}
      .roomDevice button:last-child{justify-content:center;font-size:20px;border-left:1px solid var(--divider-color,#555)}
      .room button:disabled{opacity:.5;cursor:default}.roomDevice b,.roomExtra{overflow-wrap:anywhere}
      .room summary{cursor:pointer;line-height:46px;color:var(--primary-color,#91bffa)}
      .room #room-content>*:not(:empty){margin-top:9px}.room .roomClimate,.room .roomDevices{grid-template-columns:repeat(auto-fit,minmax(min(100%,255px),1fr))}
      ${danietaVisual7}</style>
      <div class="shell"><div class="floor" id="floor"><span class="muted">Cargando plano…</span></div><section class="side"><div class="top"><strong>Plano</strong><button class="iconbtn" data-act="clean" title="Seleccionar limpieza" aria-label="Seleccionar limpieza" style="color:#ffd36a"><ha-icon icon="mdi:robot-vacuum"></ha-icon></button><button class="iconbtn" data-act="floor-edit" title="Editar plano con drag & drop"><ha-icon icon="mdi:floor-plan"></ha-icon></button><button class="iconbtn" data-act="configure" title="Configurar panel lateral"><ha-icon icon="mdi:cog"></ha-icon></button></div><div class="shortcuts"><button data-list="lights">Luces</button><button data-list="climate">Termostatos</button><button data-list="devices">Dispositivos</button><button data-list="scene">Escenas</button></div><nav class="profilebar"  id="profiles"></nav><div class="widgets" id="widgets"><span class="muted">Cargando widgets…</span></div><div class="footer">Perfiles locales · Android: solo lectura</div></section></div><div id="dialoghost"></div>`;
      this.shadowRoot.addEventListener('click',event=>this._click(event));
      this.shadowRoot.addEventListener('casa3d-open-room',event=>{event.stopPropagation(); if(this.picker)this.picker.toggle(nativeRoom(this._hass,event.detail.room));else if(!this._dialog)this._openRoom(event.detail);});
      this._requestSize();
    }
    async _load(){
      const epoch=this._epoch;
      this._dirty=false;this._loading=true;
      try{
        const model=await this._hass.callWS({type:DOMAIN+'/get'});
        if(epoch!==this._epoch)return;
        this._state=model;
        await Promise.all([this._uses('danieta_group')&&this._fetchGroups(),this._uses('android_collection')&&this._fetchCollections()]);
        if(epoch!==this._epoch)return;
        this._ready=true;this._render();
      }catch(err){
        if(epoch!==this._epoch)return;
        const holder=$('#widgets',this.shadowRoot);
        const retry=document.createElement('button');
        retry.textContent='Error al actualizar el plano. Reintentar';
        retry.onclick=()=>{this._dirty=true;this._schedule()};
        holder.lastMarkup=this.lastQuick=null;holder.replaceChildren(retry);
      }finally{if(epoch===this._epoch){this._loading=false;if(this._dirty)this._schedule()}}
    }
    async _fetchCollections(){
      try {const response=await this._hass.callWS({type:'danieta_widget_manager/collections/list',refresh:false});this._collections=response.items||[];}
      catch(_){this._collections=[];}
    }
    async _fetchGroups(){try{this._groups=await this._hass.callWS({type:"danieta_config/groups"});}catch(_){this._groups=[];}}
    _requestSize(){cancelAnimationFrame(this._raf);this._raf=requestAnimationFrame(()=>this._size());}
    _size(){
      const container=$('.shell',this.shadowRoot),floor=$('#floor',this.shadowRoot);
      if(!container||!floor)return;
      const vw=window.visualViewport?.width||window.innerWidth;
      const vheight=window.visualViewport?.height||window.innerHeight;
      const top=container.getBoundingClientRect().top;
      // Actual available height below the HA header, never guessed device pixels.
      const available=Math.max(270,Math.floor(vheight-top-(Number(this._config?.bottom_gap)||12)));
      const total=container.clientWidth;
      const narrow=vw<=700||total<=880;
      container.classList.toggle('stack',narrow);
      if(narrow){container.style.height='auto';floor.style.height='auto';floor.style.width='100%';return;}
      container.style.height=`${available}px`;
      const minSide=Math.max(220,Number(this._config?.min_sidebar_width)||290);
      const el=this._floorElement;
      // Preserve the last scale across subpixel rounding of our own resize.
      const rect=el?.getBoundingClientRect();
      if(rect?.height>100 && rect.width>0){
        if(!this._mapRatio || Math.abs(rect.width-this._mapRatio*rect.height)>.5)
          this._mapRatio=rect.width/rect.height;
      }
      const ratio=Math.max(.4,Math.min(3,this._mapRatio||Number(this._config?.image_ratio)||1.328125));
      const width=Math.max(220,Math.min((available-14)*ratio,total-minSide-18));
      const nextWidth=Math.floor(width)+'px',nextHeight=available+'px';
      if(floor.style.width!==nextWidth)floor.style.width=nextWidth;
      if(floor.style.height!==nextHeight)floor.style.height=nextHeight;
    }
    _render(){
      if(!this._state)return;
      this._renderFloor();this._renderSide();this._requestSize();
    }
    _prepareStudio(){
      if(this._studioBusy||customElements.get('picture-studio')||!this.isConnected)return
      const holder=$('#floor',this.shadowRoot)
      if(!holder)return
      this._studioBusy=true
      holder.textContent='Cargando plano…'
      const retry=()=>{
        if(!this.isConnected)return
        const button=document.createElement('button')
        button.textContent='No se pudo cargar el plano. Reintentar'
        button.onclick=()=>this._prepareStudio()
        holder.replaceChildren(button)
      }
      ensureStudio().then(()=>{
        if(this.isConnected&&this._ready){
          this._renderFloor()
          this._requestSize()
        }
      },retry).finally(()=>{this._studioBusy=false})
    }

    _renderFloor(){
      const holder=$('#floor',this.shadowRoot);
      if(!holder)return;
      if(!customElements.get('picture-studio')){
        if(!holder.querySelector('button'))this._prepareStudio()
        return;
      }
      if(!this._floorElement){this._floorElement=document.createElement('picture-studio');holder.replaceChildren(this._floorElement);this._observer?.observe(this._floorElement);}
      const items=this._state.floorplan.items;
      if(items&&!items.some(x=>x.config?.room==='pasillo'))items.push({type:'badge',position:{left:'46%',top:'57%'},config:{type:ROOM_BADGE_TYPE,room:'pasillo',compact:true}});
      const key=JSON.stringify(this._state.floorplan);
      if(this._planKey!==key){this._mapRatio=0;this._floorElement.setConfig(copy(this._state.floorplan));this._planKey=key}
      this._floorElement.hass=this._hass;
    }
    _clean(){
      const root=this.shadowRoot;
      if(this.picker){this.picker.remove();this.picker=null}
      else{
        const p=this.picker=document.createElement('danieta-roomba');
        p.setConfig({map:true});p.hass=this._hass;
        p.addEventListener('cancel',()=>this._clean());
        p.addEventListener('selection',()=>this.dispatchEvent(new Event('room-selection')));
        p.style.cssText='display:block;min-height:0;overflow:auto;flex:1';
        $('.side',root).append(p);
      }
      for(const el of root.querySelectorAll('#widgets,#profiles,.footer,[data-act="floor-edit"],[data-act="configure"]')){
        if(this.picker)el.style.setProperty('display','none','important');else el.style.removeProperty('display');
      }
      $('[data-act="clean"]',root).setAttribute('aria-pressed',String(!!this.picker));
      this.dispatchEvent(new Event('room-selection'));this._requestSize();
    }
    _renderSide(){
      this._deps=null;
      for(const b of this.shadowRoot.querySelectorAll('[data-act="floor-edit"],[data-act="configure"]'))b.hidden=!this._hass?.user?.is_admin
      for(const b of this.shadowRoot.querySelectorAll('[data-profile]'))b.classList.toggle('active',!this.quickList&&b.dataset.profile===this._view);if(this.quickList){
        const mode=this.quickList
        const ids=mode==='lights'?(this._stateOf('sensor.casa_luces_encendidas')?.attributes?.luces||[]):Object.keys(this._hass.states).filter(id=>mode==='devices'?/^(light|switch|cover|fan|media_player|climate)\./.test(id):id.startsWith(mode+'.'))
        const list=Array.isArray(ids)?ids.map(e=>e?.entity_id||e).filter(id=>typeof id==='string'&&this._stateOf(id)):Object.keys(ids)
        const body=this._buttons([...list].filter(id=>mode!=='scene'||this._stateOf(id)?.state!=='unavailable').sort((a,b)=>this._niceName(a).localeCompare(this._niceName(b),'es')),mode==='devices',true)
        const holder=$('#widgets',this.shadowRoot)
        if(this.lastQuick!==body){holder.lastMarkup=null;holder.innerHTML=body;this.lastQuick=body}
        return
      }
      this.lastQuick=null;
      const profile=this._state.profiles.find(p=>p.id===(this._view||this._state.active_profile))||this._state.profiles[0];
      this._view=profile.id;
      {const node=$('#profiles',this.shadowRoot),markup=this._state.profiles.map(p=>`<button data-profile="${esc(p.id)}" class="${profile.id===p.id?'active':''}" title="${esc(p.name)}"><ha-icon icon="${esc(p.icon||'mdi:widgets')}"></ha-icon> ${esc(p.name)}</button>`).join('');if(node.lastMarkup!==markup){node.innerHTML=markup;node.lastMarkup=markup}}
      {const node=$('#widgets',this.shadowRoot),markup=profile.widgets.map(w=>this._renderWidget(w)).join('') || '<p class="muted">Elige una estancia en el plano o usa los accesos superiores.</p>';if(node.lastMarkup!==markup){node.innerHTML=markup;node.lastMarkup=markup}}
    }
    _stateOf(id){return this._hass?.states?.[id];}
    _label(name){
      if(!name)return '';
      const words=name.trim().split(' ');
      if(words.length===2&&words[0].localeCompare(words[1],'es',{sensitivity:'base'})===0)return words[1];
      return name;
    }
    _niceName(id){return usoDanieta.lamp(id)||this._label(this._stateOf(id)?.attributes?.friendly_name)||id.split('.').slice(1).join('.').replaceAll('_',' ');}
    _renderWidget(widget){
      if(widget.type==='actions'&&!widget.entities?.length)return '';
      const title=esc(widget.title||TYPES[widget.type]||'Widget');
      let body='';let ids=widget.entities||[];
      if(widget.type==='danieta_group'){
        const g=this._groups.find(g=>g.id===widget.group_id);
        body=g?`<div class="muted">${esc(g.name)} · grupo compartido</div>${this._buttons(g.members.filter(id=>this._stateOf(id)))}`:'<p class="muted">Grupo no disponible. Revisa Configuración de Danieta.</p>';
      } else if(widget.type==='android_collection'){
        const collection=this._collections.find(c=>c.id===widget.collection_id);
        if(!collection) body='<div class="muted">Colección no disponible; comprueba el Gestor de Widgets.</div>';
        else{
          ids=collection.type==='composite'?collection.sections.flatMap(s=>s.items||[]):collection.items||[];
          ids=uniq(ids.map(e=>e.entityId).filter(Boolean));
          body=`<div class="muted">${esc(collection.name)} · Vista de entidades sincronizada (diseño Android independiente)</div>${this._buttons(ids)}`;
        }
      } else if(widget.type==='calendar') {
        ids=ids.length?ids:Object.keys(this._hass?.states||{}).filter(x=>x.startsWith('calendar.')).slice(0,3);
        body=ids.length?this._buttons(ids):'<div class="muted">No hay calendarios. Añade una integración de calendario y selecciónala en ⚙.</div>';
      } else if(widget.type==='todo') {
        ids=ids.length?ids:Object.keys(this._hass?.states||{}).filter(x=>x.startsWith('todo.')).slice(0,3);
        body=ids.length?this._buttons(ids):'<div class="muted">No hay listas de tareas. Crea una entidad To-do y selecciónala en ⚙.</div>';
      } else if(widget.type==='climate'){
        const mode=this._stateOf('input_select.modo_climatizacion')?.state||'Sin configurar';
        body=`<div class="muted" style="margin-bottom:7px">Modo: ${esc(mode)}</div><div class="climatebox"><button data-service="script.turn_on" data-target="script.encender_calefaccion">🔥 Calefacción ON</button><button data-service="script.turn_on" data-target="script.apagar_calefaccion">Calefacción OFF</button><button data-service="script.turn_on" data-target="script.encender_refrigeracion">❄ Refrigeración ON</button><button data-service="script.turn_on" data-target="script.apagar_refrigeracion">Refrigeración OFF</button></div>`;
        if(ids.length)body+=this._buttons(ids);
      }else body=this._buttons(ids,widget.type==='sensors');
      return `<div class="widget"><div class="widgethead"><ha-icon icon="${ICONS[widget.type]||'mdi:widgets'}"></ha-icon><b>${title}</b></div>${body}</div>`;
    }
    _buttons(ids,readOnly=false,automatic=false){
      ids=usoDanieta.display(ids,this._hass.states,[],automatic);
      if(!ids.length)return '<p class="muted">No hay entidades seleccionadas. Configura este widget desde ⚙.</p>';
      return `<div class="entitygrid">${ids.map(id=>{
        if(id==='switch.comedor_comedor'&&!this._stateOf(id)&&this._stateOf('switch.comedor_comedor_interruptor_1'))id='switch.comedor_comedor_interruptor_1';
        const s=this._stateOf(id),domain=domainOf(id),on=s?.state==='on'||s?.state==='open'||s?.state==='heat_cool';
        const lighting=!!usoDanieta.lamp(id);
        const secondary=lighting&&['on','off'].includes(s?.state)?(on?'Encendida':'Apagada'):
          domain==='cover'&&['open','closed'].includes(s?.state)&&id.includes('awning')?(on?'Extendido':'Recogido'):
          domain==='scene'?(s?.state==='unavailable'?'No disponible':'Activar escena'):domain==='climate'&&s?.attributes?.current_temperature!=null?s.attributes.current_temperature+' °C · objetivo '+(s.attributes.temperature??'—')+' °C':({on:'Encendido',off:'Apagado',unknown:'Sin lectura',unavailable:'No disponible',open:'Abierto',closed:'Cerrado'}[s?.state]??s?.state??'Sin entidad');
        const action=readOnly||['sensor','binary_sensor','weather','person','device_tracker','calendar','todo','climate'].includes(domain)?'info':'execute';
        const icon=usoDanieta.lamp(id)?'mdi:lightbulb':s?.attributes?.icon||({cover:'mdi:blinds',switch:'mdi:toggle-switch',light:'mdi:lightbulb',script:'mdi:play',scene:'mdi:palette',sensor:'mdi:thermometer',calendar:'mdi:calendar',todo:'mdi:check-circle',climate:'mdi:thermostat'}[domain]||'mdi:widgets');
        return `<button class="entitybtn ${on?'on':''}" data-entity="${esc(id)}" data-entity-action="${action}" title="${esc(this._niceName(id))}" ${lighting&&action==="execute"&&!["on","off"].includes(s?.state)?"disabled":""}><ha-icon icon="${esc(icon)}"></ha-icon><span><b>${esc(this._niceName(id))}</b><small>${esc(secondary)}</small></span></button>`;
      }).join('')}</div>`;
    }
    _refreshStates(){
      if(!this._state||this._dialog)return;
      // Avoid replacing Picture Studio during state updates: it manages its own hass updates.
      const profile=this._state.profiles.find(p=>p.id===this._view);
      if(!this.quickList&&profile&&profile.widgets.every(w=>!['danieta_group','android_collection'].includes(w.type)&&(!['calendar','todo'].includes(w.type)||w.entities?.length))){
        const deps=[profile,this._hass.user?.is_admin,...profile.widgets.flatMap(w=>[...(w.entities||[]),...(w.type==='climate'?['input_select.modo_climatizacion']:[])].map(id=>this._stateOf(id)??(id==='switch.comedor_comedor'?this._stateOf('switch.comedor_comedor_interruptor_1'):undefined)))];
        if(this._deps?.length===deps.length&&deps.every((v,i)=>v===this._deps[i]))return;
        this._renderSide();this._deps=deps;return;
      }
      this._renderSide();
    }
    async _click(event){
      const b=event.target.closest('button');if(!b)return;
      if(b.dataset.list||b.hasAttribute('data-profile')){
        this.quickList=this.quickList===b.dataset.list?null:b.dataset.list
        for(const x of this.shadowRoot.querySelectorAll('[data-list]'))x.setAttribute('aria-pressed',String(x.dataset.list===this.quickList))
        if(b.dataset.list){this._renderSide();return}
      }
      if(b.hasAttribute('data-profile')){this._view=b.dataset.profile;localStorage.setItem('casa3d.active_profile',this._view);this._renderSide();return;}
      if(b.hasAttribute('data-entity')){await this._entityAction(b.dataset.entity,b.dataset.entityAction);return;}
      if(b.hasAttribute('data-service')){await this._serviceAction(b.dataset.service,b.dataset.target);return;}
      switch(b.dataset.act){
        case 'clean':if(!this._dialog&&customElements.get('danieta-roomba'))this._clean();break;
        case 'floor-edit':if(this.picker)break;this._editFloor();break;
        case 'configure':this._configure();break;
        case 'close':this._closeDialog();break;
      }
    }
    async _entityAction(id,action){
      const domain=domainOf(id);
      if(action==='info'||['calendar','todo','sensor','climate'].includes(domain)) {
        this.dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:id},bubbles:true,composed:true}));return;
      }
      let service='toggle',serviceDomain=domain;
      if(domain==='script'||domain==='scene')service='turn_on';
      if(domain==='button'||domain==='input_button')service='press';
      if(domain==='automation')service='trigger';
      if(domain==='cover'){
        const state=this._stateOf(id)?.state;
        if(!['open','closed'].includes(state))return;
        service=state==='open'?'close_cover':'open_cover';
      }
      if(usoDanieta.lamp(id)){
        const state=this._stateOf(id)?.state;
        if(!['on','off'].includes(state))return;
        service=state==='on'?'turn_off':'turn_on';
      }
      if(!['light','switch','fan','cover','script','scene','automation','button','input_button','input_boolean'].includes(domain)){
        this.dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:id},bubbles:true,composed:true}));return;
      }
      if(this._offline)return;
      this._inFlight??=new Set();
      const target=usoDanieta.key(id);
      if(this._inFlight.has(target))return;
      this._inFlight.add(target);
      try{await this._hass.callService(serviceDomain,service,{entity_id:id});}
      catch(e){this._error(e.message);}
      finally{this._inFlight.delete(target)}
    }
    async _serviceAction(service,id){
      if(!this._stateOf(id)){this._error(`La entidad ${id} no existe. Configura el control en ⚙.`);return;}
      const [domain,command]=service.split('.');
      if(this._offline)return;
      try{await this._hass.callService(domain,command,{entity_id:id});}
      catch(err){this._error(err.message);}
    }
    _error(message){alert(`Casa 3D: ${message}`);}
    _openDialog(content,wide=false){this._closeDialog();const root=$('#dialoghost',this.shadowRoot);root.innerHTML=`<div class="overlay"><div class="modal ${wide?'wide':''}" role="dialog" aria-modal="true">${content}</div></div>`;this._dialog=root;
      root.querySelector('.overlay').addEventListener('click',e=>{if(e.target.classList.contains('overlay'))this._closeDialog();});
    }
    _closeDialog(){
      if(!this._dialog)return;
      this._updateRoom=null;this._dialog.replaceChildren();this._dialog=null;
      $('.shell',this.shadowRoot).inert=false;
      this._returnFocus?.focus({preventScroll:true});this._returnFocus=null;
      this._schedule();
    }
    async _save(data){
      if(!this._hass?.user?.is_admin){this._error('La edición requiere permisos de administrador.');return false;}
      try {this._state=await this._hass.callWS({type:`${DOMAIN}/save`,data,expected_revision:this._state.revision});this._render();return true;}
      catch(err){this._error(`${err.message}. No se ha sobrescrito ningún cambio.`);return false;}
    }

    async _openRoom(config){
      const room=ROOMS[config.room]||ROOMS.salon;
      const title=config.name?.trim()||room.name;
      const icon=config.icon?.trim()||room.icon;
      const temp=config.temperature||room.temperature;
      const humidity=config.humidity||room.humidity;
      const visibleIds=registry=>usoDanieta.display(roomPopupSelection(config,registry),this._hass.states,config.popup_excluded||[],!!registry)
        .filter(id=>!['scene.bano_pasillo_extractor','scene.bano_pasillo_extractor_cerrar','scene.bano_pasillo_extractor_10','scene.bano_pasillo_extractor_30'].includes(id));
      const entityList=visibleIds(null);
      this._openDialog(`<div class="roomTitle"><ha-icon icon="${esc(icon)}"></ha-icon><h2>${esc(title)}</h2><button class="iconbtn" id="room-close" aria-label="Cerrar"><ha-icon icon="mdi:close"></ha-icon></button></div><div id="room-content"><p class="muted">Cargando dispositivos…</p></div>`,false);
      const dialog=this._dialog.querySelector('.modal');
      dialog.classList.add('room');dialog.setAttribute('aria-label',title);
      const shell=$('.shell',this.shadowRoot);
      this._returnFocus=this.shadowRoot.activeElement;
      while(this._returnFocus?.shadowRoot?.activeElement)this._returnFocus=this._returnFocus.shadowRoot.activeElement;
      shell.inert=true;
      const close=$('#room-close',dialog);
      close.onclick=()=>this._closeDialog();
      dialog.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();this._closeDialog()}};
      close.focus({preventScroll:true});
      const primary=entityList.filter(id=>![id,...Object.keys(config.popup_roles||{}).filter(x=>usoDanieta.key(x)===id)].some(x=>config.popup_roles?.[x]==='secondary'));
      const climates=primary.filter(id=>id.startsWith('climate.'));
      const controls=primary.filter(id=>['light','switch','cover','fan','scene','script','button','automation','input_boolean','input_button'].includes(domainOf(id)));
      const used=new Set([...controls,...climates,temp,humidity]);
      const content=$('#room-content',dialog);
      content.innerHTML='<div class="roomSummary"></div><div class="roomDevices"></div><div class="roomClimate" id="room-climate"></div><details><summary>Más de esta estancia</summary><div class="roomDevices extras"></div></details>';
      const details=$('details',dialog),extras=$('.extras',dialog);
      details.hidden=config.popup_auto_area===false&&!entityList.some(id=>!used.has(id));
      let extraIds=entityList.filter(id=>!used.has(id)),pending=false,loaded=false;
      const status=id=>{
        const st=this._stateOf(id);
        if(!st||st.state==='unavailable')return 'No disponible';
        if(st.state==='unknown')return 'Sin lectura';
        if(usoDanieta.lamp(id))return st.state==='on'?'Encendida':'Apagada';
        if(domainOf(id)==='cover'){
          const pos=st.attributes?.current_position;
          const word=id.includes('awning')?{closed:'Recogido',open:'Extendido',opening:'Extendiendo',closing:'Recogiendo'}:{closed:'Cerrado',open:'Abierto',opening:'Abriendo',closing:'Cerrando'};
          return (word[st.state]||st.state)+(Number.isFinite(pos)?' · '+pos+' %':'');
        }
        if(['scene','button','input_button','script'].includes(domainOf(id)))return 'Ejecutar';
        return this._hass.formatEntityState?.(st)??st.state;
      };
      const sync=(node,html)=>{if(node._html!==html){node.innerHTML=html;node._html=html}};
      const paint=()=>{
        const summary=[temp,humidity].filter(id=>this._stateOf(id)).map(id=>esc(status(id)));
        const t=this._stateOf(room.climate)?.attributes?.current_temperature;
        if(!temp&&t!=null)summary.push(esc(t)+' °C');
        if(this._offline)summary.unshift('Sin conexión');
        const bar=$('.roomSummary',dialog);
        bar.hidden=!summary.length;
        sync(bar,summary.join(' · '));
        for(const id of controls){
          const st=this._stateOf(id),d=domainOf(id);
          let row=rows.get(id);
          if(!row){
            row=document.createElement('div');row.className='roomDevice';
            row.innerHTML='<button><ha-icon></ha-icon><span><b></b><small></small></span></button><button></button>';
            const [info,btn]=row.children;
            info.dataset.roomInfo=id;btn.dataset.roomToggle=id;
            info.onclick=()=>this._entityAction(id,'info');
            btn.onclick=async()=>{
              if(this._offline||btn.busy||btn.disabled)return;
              btn.busy=true;btn.disabled=true;
              try{await this._entityAction(id,'execute')}finally{btn.busy=false;if(dialog.isConnected)paint()}
            };
            $('.roomDevices',dialog).append(row);rows.set(id,row);
          }
          if(row.state===st&&row.offline===this._offline&&row.busy===row.lastElementChild.busy)continue;
          row.state=st;row.offline=this._offline;
          const btn=row.lastElementChild;
          row.busy=btn.busy;
          $('b',row).textContent=this._niceName(id);$('small',row).textContent=status(id);
          $('ha-icon',row).setAttribute('icon',usoDanieta.lamp(id)?'mdi:lightbulb':st?.attributes?.icon||({light:'mdi:lightbulb',switch:'mdi:toggle-switch',cover:'mdi:blinds',fan:'mdi:fan',scene:'mdi:palette'}[d]||'mdi:play'));
          btn.disabled=!!(btn.busy||this._offline||!st||st.state==='unavailable'||(usoDanieta.lamp(id)&&!['on','off'].includes(st.state))||(d==='cover'&&['unknown','opening','closing'].includes(st.state)));
          btn.classList.toggle('on',['open','on'].includes(st?.state));
          const run=['scene','button','input_button','automation','script'].includes(d);
          const verb=id.includes('awning')?(st?.state==='open'?'Recoger':'Extender'):(st?.state==='open'?'Cerrar':'Abrir');
          btn.textContent=btn.disabled&&!btn.busy&&!run?'—':d==='cover'?verb:run?'▶':usoDanieta.lamp(id)?(st?.state==='on'?'Apagar':'Encender'):'⏻';
          btn.classList.toggle('verbal',d==='cover'||!!usoDanieta.lamp(id));
          btn.setAttribute('aria-label',(d==='cover'?verb+' ':run?'Ejecutar ':usoDanieta.lamp(id)?btn.textContent+' ':'Alternar ')+this._niceName(id));
        }
        if(details.open)sync(extras,extraIds.filter(id=>this._stateOf(id)).map(id=>'<button class="roomExtra" data-room-info="'+esc(id)+'">'+esc(this._niceName(id))+' · '+esc(status(id))+'</button>').join('')||(pending?'Cargando…':'Sin otros dispositivos'));
        for(const el of dialog.querySelectorAll('#room-climate,danieta-roomba'))el.inert=!!this._offline;
      };
      const rows=new Map();
      this._updateRoom=paint;paint();
      extras.onclick=e=>{const b=e.target.closest('[data-room-info]');if(b)this._entityAction(b.dataset.roomInfo,'info')};
      details.ontoggle=async()=>{
        if(!details.open||pending)return;
        if(loaded||config.popup_auto_area===false||this._offline){paint();return}
        pending=true;paint();
        try{
          if(!this._roomRegistry){
            const [areas,entities,devices]=await Promise.all(['area','entity','device'].map(k=>this._hass.callWS({type:'config/'+k+'_registry/list'})));
            if(!dialog.isConnected)return;
            this._roomRegistry={areas,entities,devices};
          }
          extraIds=visibleIds(this._roomRegistry).filter(id=>!used.has(id));loaded=true;
        }catch{if(dialog.isConnected)extras._html=null}
        finally{pending=false;if(dialog.isConnected){paint();if(!loaded)extras.append(' No se pudo consultar el área. Vuelve a desplegar para reintentar.')}}
      };
      const area=nativeRoom(this._hass,config.room);
      if(area&&customElements.get('danieta-roomba')){
        const card=document.createElement('danieta-roomba');
        card.setConfig({area});card.hass=this._hass;
        details.before(card);card.inert=!!this._offline;
      }
      if(climates.length){
        const holder=$('#room-climate',dialog);
        try{
          const helpers=await window.loadCardHelpers();
          if(!dialog.isConnected)return;
          for(const id of climates){
            const el=helpers.createCardElement({type:'tile',entity:id,name:this._niceName(id),features:[{type:'target-temperature'},{type:'climate-hvac-modes'}]});
            el.hass=this._hass;holder.appendChild(el);
          }
        }catch{holder.replaceChildren(...climates.map(id=>{const b=document.createElement('button');b.textContent=this._niceName(id);b.onclick=()=>this._entityAction(id,'info');return b}))}
      }
    }
    async _editFloor(){
      if(!this._hass?.user?.is_admin){this._error('Se requiere una cuenta administradora.');return;}
      try{await ensureStudio()}catch{this._error('No se pudo cargar Picture Studio. Vuelve a intentarlo.');return}
      if(!this.isConnected||!this._hass?.user?.is_admin||this.picker)return
      const cls=customElements.get('picture-studio');
      if(!cls?.getConfigElement){this._error('El editor de Picture Studio no está disponible.');return;}
      this._openDialog(`<h2>Editar plano · Arrastrar y soltar</h2>
        <p class="muted">Añade o configura un elemento a la izquierda; arrástralo sobre el plano de la derecha. Después pulsa «Guardar plano».</p>
        <div class="floorEditorLayout">
          <div class="editorArea" id="psc-editor"></div>
          <div class="floorPreviewWrap"><div class="previewTitle">Vista previa · Arrastra las etiquetas aquí</div><div id="psc-preview"></div></div>
        </div>
        <div class="row end"><button id="psc-cancel">Cancelar</button><button class="active" id="psc-save">Guardar plano</button></div>`,true);
      const dialog=this._dialog;
      let draft=copy(this._state.floorplan);
      try{
        const editor=await cls.getConfigElement();
        if(this._dialog!==dialog)return;
        editor.hass=this._hass;
        editor.setConfig(draft);
        $('#psc-editor',dialog).append(editor);
        // Picture Studio enables its drag layer ONLY when an editor and a
        // dedicated preview=true card are mounted at the same time.
        // The normal Lovelace card editor provides this preview automatically;
        // our standalone modal must create it explicitly.
        const preview=document.createElement('picture-studio');
        preview.preview=true;
        preview.setConfig(draft);
        preview.hass=this._hass;
        $('#psc-preview',dialog).append(preview);
        editor.addEventListener('config-changed',e=>{
          if(this._dialog!==dialog || !e.detail?.config)return;
          draft=copy(e.detail.config);
          preview.setConfig(draft);
          preview.hass=this._hass;
        });
      }catch(err){$('#psc-editor',dialog).textContent=`No se puede cargar el editor: ${err.message}`;}
      $('#psc-cancel',dialog).onclick=()=>this._closeDialog();
      $('#psc-save',dialog).onclick=async()=>{
        if(draft.type!=='custom:picture-studio'){this._error('Configuración del plano inválida');return;}
        const state=copy(this._state);state.floorplan=draft;
        if(await this._save(state))this._closeDialog();
      };
    }
    async _configure(){
      if(!this._hass?.user?.is_admin){this._error('La edición requiere permisos de administrador.');return;}
      await Promise.all([this._fetchGroups(),this._fetchCollections()]);
      if(!this.isConnected||this._dialog||!this._state||!this._hass?.user?.is_admin)return;
      this._openDialog(`<h2>Configurar barra lateral</h2><p class="muted">Crea perfiles y añade widgets. Puedes ordenar mediante ↑ y ↓. La configuración se guarda localmente en Home Assistant; no modifica el gestor Android.</p><div id="cfg-content"></div><div class="row end"><button id="cfg-close">Cerrar</button><button class="active" id="cfg-save">Guardar configuración</button></div>`);
      const root=this._dialog;let draft=copy(this._state);
      let selected=this._view;
      const show=()=>{
        const p=draft.profiles.find(p=>p.id===selected)||draft.profiles[0];selected=p.id;
        $('#cfg-content',root).innerHTML=`<label>Perfil<select id="cfg-profile">${draft.profiles.map(q=>`<option value="${esc(q.id)}" ${q.id===selected?'selected':''}>${esc(q.name)}</option>`).join('')}</select></label><div class="row"><button id="cfg-addprofile">+ Nuevo perfil</button><button id="cfg-rename">Renombrar</button><button id="cfg-removeprofile">Eliminar perfil</button></div><h3>Widgets de «${esc(p.name)}»</h3>${p.widgets.map((w,i)=>`<div class="widgetedit"><span>${esc(w.title||TYPES[w.type])}</span><button data-wedit="${i}">Editar</button><button data-up="${i}">↑</button><button data-down="${i}">↓</button><button data-del="${i}">×</button></div>`).join('')||'<p class="muted">Sin widgets</p>'}<div class="row"><button id="cfg-addwidget">+ Añadir widget</button></div>`;
        $('#cfg-profile',root).onchange=e=>{selected=e.target.value;show();};
        $('#cfg-addprofile',root).onclick=()=>{const name=prompt('Nombre del perfil:');if(!name?.trim())return;const id='perfil_'+Date.now().toString(36);draft.profiles.push({id,name:name.trim().slice(0,40),icon:'mdi:widgets',widgets:[]});selected=id;show();};
        $('#cfg-rename',root).onclick=()=>{const name=prompt('Nombre nuevo:',p.name);if(name?.trim()){p.name=name.trim().slice(0,40);show();}};
        $('#cfg-removeprofile',root).onclick=()=>{if(draft.profiles.length===1){this._error('Debe quedar al menos un perfil');return;}if(!confirm(`¿Eliminar ${p.name}?`))return;draft.profiles=draft.profiles.filter(q=>q.id!==selected);selected=draft.profiles[0].id;show();};
        $('#cfg-addwidget',root).onclick=()=>editWidget(null);
        root.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{const i=+b.dataset.up;if(i>0){[p.widgets[i-1],p.widgets[i]]=[p.widgets[i],p.widgets[i-1]];show();}});
        root.querySelectorAll('[data-down]').forEach(b=>b.onclick=()=>{const i=+b.dataset.down;if(i<p.widgets.length-1){[p.widgets[i+1],p.widgets[i]]=[p.widgets[i],p.widgets[i+1]];show();}});
        root.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{p.widgets.splice(+b.dataset.del,1);show();});
        root.querySelectorAll('[data-wedit]').forEach(b=>b.onclick=()=>editWidget(+b.dataset.wedit));
      };
      const editWidget=index=>{
        const p=draft.profiles.find(p=>p.id===selected);
        const existing=index===null?{id:'widget_'+Date.now().toString(36),type:'entities',title:'Favoritos',entities:[]}:copy(p.widgets[index]);
        const kinds=Object.entries(TYPES).map(([v,n])=>`<option value="${v}" ${v===existing.type?'selected':''}>${esc(n)}</option>`).join('');
        const all=Object.keys(this._hass.states).sort();
        const widgetForm=`<h2>${index===null?'Añadir':'Editar'} widget</h2><label>Nombre<input id="w-title" maxlength="65" value="${esc(existing.title)}"></label><label>Tipo<select id="w-type">${kinds}</select></label><label id="w-search-label">Buscar entidades<input id="w-search" placeholder="Ej.: salón, cover, sensor"></label><div class="entitypick" id="w-entities"></div><label id="w-collection-label">Colección Android<select id="w-collection"><option value="">Seleccionar…</option>${this._collections.map(c=>`<option value="${esc(c.id)}" ${c.id===existing.collection_id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label><label id="w-group-label">Grupo de Danieta<select id="w-group"><option value="">Seleccionar…</option>${this._groups.map(g=>`<option value="${esc(g.id)}" ${g.id===existing.group_id?'selected':''}>${esc(g.name)}</option>`).join('')}</select></label><div class="row end"><button id="w-cancel">Cancelar</button><button class="active" id="w-save">Aplicar widget</button></div>`;
        // Replace only editing area; preserve configuration draft in closure.
        const area=$('#cfg-content',root);area.innerHTML=widgetForm;
        const select=$('#w-entities',root);const search=$('#w-search',root);const selectedIds=new Set(existing.entities||[]);
        const drawEntities=()=>{
          const term=search.value.toLowerCase().trim();
          const matches=all.filter(id=>!term||id.toLowerCase().includes(term)||(this._niceName(id)||'').toLowerCase().includes(term));
          const display=uniq([...selectedIds,...matches.slice(0,110)]).slice(0,150);
          select.innerHTML=display.map(id=>`<label><input type="checkbox" data-id="${esc(id)}" ${selectedIds.has(id)?'checked':''}>${esc(this._niceName(id))}<small class="muted"> ${esc(id)}</small></label>`).join('');
          select.querySelectorAll('input').forEach(input=>input.onchange=()=>{if(input.checked)selectedIds.add(input.dataset.id);else selectedIds.delete(input.dataset.id);});
        };
        search.oninput=drawEntities;drawEntities();
        const showSource=()=>{const t=$('#w-type',root).value,explicit=!['android_collection','danieta_group'].includes(t);$('#w-search-label',root).hidden=!explicit;select.hidden=!explicit;$('#w-collection-label',root).hidden=t!=='android_collection';$('#w-group-label',root).hidden=t!=='danieta_group';};$('#w-type',root).onchange=showSource;showSource();
        $('#w-cancel',root).onclick=show;
        $('#w-save',root).onclick=()=>{
          existing.title=$('#w-title',root).value.trim()||'Widget';
          existing.type=$('#w-type',root).value;
          if(existing.type==='danieta_group'&&!$('#w-group',root).value){this._error('Selecciona un grupo');return;}
          existing.entities=existing.type==='danieta_group'?[]:[...selectedIds];
          existing.collection_id=$('#w-collection',root).value;
          if(existing.type==='danieta_group')existing.group_id=$('#w-group',root).value;else delete existing.group_id;
          if(index===null)p.widgets.push(existing);else p.widgets[index]=existing;
          show();
        };
      };
      $('#cfg-close',root).onclick=()=>this._closeDialog();
      $('#cfg-save',root).onclick=async()=>{
        draft.active_profile=selected;
        if(await this._save(draft)){this._view=selected;localStorage.setItem('casa3d.active_profile',selected);this._closeDialog();this._renderSide();}
      };
      show();
    }
  }
  class Casa3DWorkspaceEditor extends HTMLElement {
    constructor(){super();this.attachShadow({mode:'open'});}
    setConfig(config){this.config={...config};this._render();}
    set hass(h){this._hass=h;}
    _render(){if(!this.shadowRoot)return;this.shadowRoot.innerHTML=`<style>label{display:block;margin:10px 0}input{display:block;width:100%;padding:8px;box-sizing:border-box}${danietaVisual7}</style><p>El plano y los widgets se editan desde los botones del propio dashboard. Aquí solo se ajustan las dimensiones.</p><label>Relación de aspecto del PNG (ancho/alto)<input id="ratio" type="number" step="0.00001" min="0.4" max="3" value="${Number(this.config.image_ratio)||1.328125}"></label><label>Ancho mínimo de la barra lateral en píxeles<input id="min" type="number" min="220" max="700" value="${Number(this.config.min_sidebar_width)||290}"></label><label>Margen inferior (px)<input id="gap" type="number" min="0" max="90" value="${Number(this.config.bottom_gap)||12}"></label>`;
      this.shadowRoot.querySelectorAll('input').forEach(n=>n.addEventListener('change',()=>{
        const config={...this.config,image_ratio:Number(this.shadowRoot.querySelector('#ratio').value),min_sidebar_width:Number(this.shadowRoot.querySelector('#min').value),bottom_gap:Number(this.shadowRoot.querySelector('#gap').value)};
        this.dispatchEvent(new CustomEvent('config-changed',{detail:{config},bubbles:true,composed:true}));
      }));
    }
  }
  if(!customElements.get('casa-3d-workspace'))customElements.define('casa-3d-workspace',Casa3DWorkspace);
  if(!customElements.get('casa-3d-workspace-editor'))customElements.define('casa-3d-workspace-editor',Casa3DWorkspaceEditor);
  window.customCards=window.customCards||[];
  if(!window.customCards.some(c=>c.type==='casa-3d-workspace'))window.customCards.push({type:'casa-3d-workspace',name:'Casa 3D Workspace',description:'Plano Picture Studio y barra lateral modular para tablet.',preview:false});
})();
