const danietaVisual7="ha-card{--ha-card-border-radius:18px;--ha-card-box-shadow:none}ha-card h2{font-weight:650;letter-spacing:-.02em;line-height:1.25}ha-card h3{line-height:1.35;font-weight:600}ha-card :where(input:not([type=checkbox],[type=radio],[type=range],[type=color]),select,textarea){border-radius:11px;max-width:100%;box-sizing:border-box}ha-card :where(button.primary,button[type=submit]){border-radius:12px;min-height:42px;font-weight:600}:is(button,a[href],input,select,textarea,summary,[tabindex]):focus-visible{outline:3px solid var(--primary-color,#008980);outline-offset:2px}:host{--d-sea:color-mix(in srgb,#139995 58%,var(--primary-text-color,#162d39));--d-paper:var(--card-background-color,#fff);--d-edge:var(--divider-color,#dce5eb);--d-tint:color-mix(in srgb,#17aba0 12%,var(--d-paper));--primary-color:var(--d-sea);--ha-card-border-radius:18px;--ha-card-box-shadow:none;--ha-card-border-color:var(--d-edge);}ha-card{border-radius:18px}ha-card h2,ha-card h3{letter-spacing:-.02em}ha-card h2{font-size:20px}ha-card :is(button.primary,button[type=submit]):not(:disabled){background:#096b67;color:white;border:1px solid transparent}ha-card :is(button.primary,button[type=submit]):not(:disabled):hover{background:#064f4c}ha-card input[type=checkbox]{accent-color:#08756e}ha-card :is(.panel,.row.card,article.card){border-radius:16px}ha-card :is(summary,.muted,small){line-height:1.45}";
/* Danieta Tuya Migration 0.1.0 — only authenticated HA entity registry calls. */
(() => {
"use strict";
const KEY="danieta-tuya-migration-v1";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm=s=>String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const domain=e=>e.entity_id.split(".")[0];
const validDomains=new Set(["switch","light","climate","cover","sensor","binary_sensor","number","select","fan"]);
const union=(...arrays)=>[...new Set(arrays.flatMap(a=>Array.isArray(a)?a:[]))];
const snap=e=>({id:e.id,entity_id:e.entity_id,platform:e.platform,area_id:e.area_id??null,name:e.name??null,labels:[...(e.labels??[])].sort(),icon:e.icon??null,disabled_by:e.disabled_by??null});
const props=e=>({area_id:e.area_id,name:e.name,labels:e.labels,icon:e.icon,disabled_by:e.disabled_by});
class DanietaTuyaMigration extends HTMLElement {
  constructor(){super();this.attachShadow({mode:"open"});this.entities=[];this.devices=[];this.areas=[];this.mapping={};this.checked=new Set();this.filter="switch";this.query="";this.message="Pulsa Leer inventario. No se realizará ningún cambio.";this.busy=false;this.loaded=false;this.preview=null;this.journal=null;}
  setConfig(){this.render();}
  set hass(v){this._hass=v;if(!this.shadowRoot.firstChild)this.render();}
  getCardSize(){return 9;}
  async ws(type,params={}){return await this._hass.callWS({type,...params});}
  get deviceMap(){return new Map(this.devices.map(d=>[d.id,d]));}
  area(e){return e.area_id||this.deviceMap.get(e.device_id)?.area_id||null;}
  areaName(e){return this.areas.find(a=>a.area_id===this.area(e))?.name||"Sin área";}
  friendly(e){return this._hass?.states?.[e.entity_id]?.attributes?.friendly_name||e.name||e.original_name||e.entity_id;}
  localState(e){return this._hass?.states?.[e.entity_id]?.state;}
  get old(){return this.entities.filter(e=>e.platform==="tuya"&&!e.disabled_by&&validDomains.has(domain(e)));}
  get locals(){return this.entities.filter(e=>e.platform==="tuya_local"&&!e.disabled_by&&validDomains.has(domain(e)));}
  get availableLocals(){return this.locals.filter(l=>!this.entities.some(e=>e.platform==="tuya"&&e.entity_id===l.entity_id+"_cloud")&&!this.journal?.pairs?.some(p=>["complete","running","failed"].includes(this.journal.status)&&p.local.id===l.id));}
  get candidates(){return this.old.filter(e=>(this.filter==="all"||domain(e)===this.filter)&&norm([e.entity_id,this.friendly(e),this.areaName(e)].join(" ")).includes(norm(this.query)));}
  error(e){return e?.message||e?.code||String(e);}
  async fetch(){
    const [ent,dev,areas]=await Promise.all([this.ws("config/entity_registry/list"),this.ws("config/device_registry/list"),this.ws("config/area_registry/list")]);
    if(!Array.isArray(ent)||!Array.isArray(dev)||!Array.isArray(areas))throw Error("Respuesta inesperada del registro.");
    this.entities=ent;this.devices=dev;this.areas=areas;
    if(!ent.every(e=>typeof e.entity_id==="string")||!ent.some(e=>e.platform==="tuya"||e.platform==="tuya_local"))throw Error("No se encuentran las integraciones Tuya en el registro.");
  }
  loadJournal(){try{const raw=localStorage.getItem(KEY);return raw?JSON.parse(raw):null;}catch(e){throw Error("No se puede leer el registro de recuperación de este navegador.");}}
  saveJournal(){localStorage.setItem(KEY,JSON.stringify(this.journal));}
  async read(){
    if(!this._hass||this.busy)return;this.busy=true;this.render();
    try{
      this.journal=this.loadJournal();
      await this.fetch();this.loaded=true;this.preview=null;this.checked.clear();this.mapping={};
      const known={"switch.bano_pasillo_bano_pasillo_interruptor_1":"switch.gateway_interruptor_1","switch.bano_pasillo_bano_pasillo_interruptor_2":"switch.gateway_interruptor_2"};
      // Reserve explicit matches first. Never select any row for execution.
      const used=new Set();
      for(const o of this.old){const match=this.availableLocals.find(l=>l.entity_id===known[o.entity_id]&&domain(l)===domain(o));if(match&&(!this.area(o)||!this.area(match)||this.area(o)===this.area(match))){this.mapping[o.entity_id]=match.entity_id;used.add(match.entity_id);}}
      for(const o of this.old){
        if(this.mapping[o.entity_id])continue;
        const matches=this.availableLocals.filter(l=>!used.has(l.entity_id)&&domain(l)===domain(o)
          &&this.area(o)&&this.area(o)===this.area(l)
          &&norm(this.friendly(o))===norm(this.friendly(l)));
        // If another old entity has the same name/area/type don't guess.
        if(matches.length===1&&this.old.filter(p=>domain(p)===domain(o)&&this.area(p)===this.area(o)&&norm(this.friendly(p))===norm(this.friendly(o))).length===1){
          this.mapping[o.entity_id]=matches[0].entity_id;used.add(matches[0].entity_id);
        }
      }
      this.message="Inventario leído. Las sugerencias NO están seleccionadas: verifica el dispositivo y canal antes de marcar la fila.";
    }catch(e){this.message="Error de lectura: "+this.error(e);}finally{this.busy=false;this.render();}
  }
  makePlan(){
    if(!this.loaded)throw Error("Lee el inventario primero.");
    const pairs=[];const used=new Set();const allIds=new Set(this.entities.map(e=>e.entity_id));
    for(const id of this.checked){
      const o=this.old.find(e=>e.entity_id===id), l=this.availableLocals.find(e=>e.entity_id===this.mapping[id]);
      if(!o||!l||domain(o)!==domain(l)||!o.id||!l.id||o.id===l.id)throw Error("Correspondencia inválida: "+id);
      if(used.has(l.id))throw Error("La misma entidad local está asignada dos veces.");
      if(this.area(o)&&this.area(l)&&this.area(o)!==this.area(l))throw Error("Áreas diferentes: "+id+". Corrige el área antes de continuar.");
      if(!this.localState(l)||["unavailable","unknown"].includes(this.localState(l)))throw Error("Entidad local no disponible: "+l.entity_id);
      const backup=id+"_cloud";
      if(allIds.has(backup)||this._hass.states[backup])throw Error("El ID de respaldo ya existe: "+backup);
      if(l.entity_id===id)throw Error("El identificador ya coincide.");
      const effectiveLabels=union(o.labels,this.deviceMap.get(o.device_id)?.labels,l.labels).sort();
      pairs.push({old:snap(o),local:snap(l),backup,target:{name:o.name??o.original_name??this.friendly(o),area_id:this.area(o),labels:effectiveLabels,icon:o.icon??l.icon??null}});
      used.add(l.id);
    }
    if(!pairs.length)throw Error("Selecciona al menos una correspondencia.");
    return pairs;
  }
  showPreview(){try{this.preview=this.makePlan();this.message="Vista previa. Aún no se ha cambiado nada.";}catch(e){this.preview=null;this.message=this.error(e);}this.render();}
  async update(id,changes){const r=await this.ws("config/entity_registry/update",{entity_id:id,...changes});if(!r?.entity_entry)throw Error("Respuesta de actualización no reconocida: "+id);return r.entity_entry;}
  comparable(pairs){return JSON.stringify(pairs);}
  async apply(){
    if(this.busy||!this.preview)return;
    const reviewed=this.preview;if(!confirm("¿Migrar "+reviewed.length+" entidades seleccionadas? Debes haber validado cada canal y tener una copia de seguridad reciente."))return;
    this.busy=true;this.render();
    try{
      await this.fetch();
      const plan=this.makePlan();
      if(this.comparable(plan)!==this.comparable(reviewed))throw Error("El registro cambió desde la vista previa. Vuelve a revisar.");
      const previous=this.loadJournal();
      if(previous&&["running","failed"].includes(previous.status))throw Error("Hay una migración incompleta. Recupera esa operación primero.");
      // Journal is persisted before any update. Keep cumulative successful batches.
      this.journal={version:1,status:"running",created:new Date().toISOString(),pairs:[...(previous?.status==="complete"?previous.pairs:[]),...plan]};
      this.saveJournal();
      for(const p of plan){
        await this.update(p.old.entity_id,{new_entity_id:p.backup,labels:[],disabled_by:"user"});
        await this.update(p.local.entity_id,{new_entity_id:p.old.entity_id,...p.target});
      }
      await this.fetch();
      for(const p of plan){
        const now=this.entities.find(e=>e.id===p.local.id),cloud=this.entities.find(e=>e.id===p.old.id);
        if(now?.entity_id!==p.old.entity_id||cloud?.entity_id!==p.backup||cloud.disabled_by!=="user")throw Error("No se pudo verificar el cambio: "+p.old.entity_id);
      }
      this.journal.status="complete";this.saveJournal();
      this.checked.clear();this.preview=null;this.message="Migración aplicada y registro comprobado. Prueba los interruptores, widgets y automatizaciones. Guarda el registro de recuperación.";
    }catch(e){
      if(this.journal?.status==="running"){this.journal.status="failed";try{this.saveJournal();}catch{}}
      this.preview=null;this.message="Operación detenida: "+this.error(e)+". Si se realizaron cambios, usa Recuperar migraciones. No repitas el lote sin revisar.";
    }finally{this.busy=false;this.render();}
  }
  async restore(){
    if(this.busy)return;
    let j;
    try{j=this.loadJournal();if(!j||!["running","failed","complete"].includes(j.status)||!Array.isArray(j.pairs))throw Error("No hay migraciones recuperables en este navegador.");}catch(e){this.message=this.error(e);this.render();return;}
    if(!confirm("¿Restaurar TODAS las migraciones registradas por esta tarjeta ("+j.pairs.length+" pares)? No se tocarán otras entidades."))return;
    this.busy=true;this.render();
    try{
      this.journal=j;
      for(const p of [...j.pairs].reverse()){
        await this.fetch();const l=this.entities.find(e=>e.id===p.local.id),o=this.entities.find(e=>e.id===p.old.id);
        if(!l||!o||l.platform!=="tuya_local"||o.platform!=="tuya")throw Error("No se identifica con seguridad el par "+p.old.entity_id);
        if(![p.local.entity_id,p.old.entity_id].includes(l.entity_id)||![p.old.entity_id,p.backup].includes(o.entity_id))throw Error("Alguno de los IDs fue cambiado fuera del asistente: "+p.old.entity_id);
        if(l.entity_id!==p.local.entity_id){
          if(this.entities.some(e=>e.entity_id===p.local.entity_id&&e.id!==l.id))throw Error("ID local original ocupado: "+p.local.entity_id);
          await this.update(l.entity_id,{new_entity_id:p.local.entity_id,...props(p.local)});
        }else await this.update(l.entity_id,props(p.local));
        if(o.entity_id!==p.old.entity_id)await this.update(o.entity_id,{new_entity_id:p.old.entity_id,...props(p.old)});
        else await this.update(o.entity_id,props(p.old));
      }
      j.status="restored";this.saveJournal();await this.fetch();this.checked.clear();this.mapping={};this.preview=null;
      this.message="Registro restaurado. La reactivación de entidades Cloud puede requerir recargar Tuya o esperar unos segundos.";
    }catch(e){this.message="Recuperación detenida: "+this.error(e)+". Conserva el registro JSON y revisa el estado antes de continuar.";}finally{this.busy=false;this.render();}
  }
  download(){try{const j=this.loadJournal();if(!j)throw Error("Aún no existe un registro de recuperación.");const url=URL.createObjectURL(new Blob([JSON.stringify(j,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="Danieta-Tuya-recuperacion.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}catch(e){this.message=this.error(e);this.render();}}
  render(){
    const busy=this.busy?"disabled":"";
    const rows=this.candidates.map(o=>{
      const choices=this.availableLocals.filter(l=>domain(l)===domain(o)&&l.entity_id!==o.entity_id);
      const options=choices.map(l=>`<option value="${esc(l.entity_id)}" ${this.mapping[o.entity_id]===l.entity_id?"selected":""}>${esc(this.friendly(l))} · ${esc(l.entity_id)} · ${esc(this.areaName(l))} · ${esc(this.localState(l)||"sin estado")}</option>`).join("");
      return `<tr><td><input aria-label="Seleccionar ${esc(o.entity_id)}" type="checkbox" data-check="${esc(o.entity_id)}" ${this.checked.has(o.entity_id)?"checked":""} ${!this.mapping[o.entity_id]||this.busy?"disabled":""}></td><td><strong>${esc(this.friendly(o))}</strong><small>${esc(o.entity_id)} · ${esc(this.areaName(o))}</small></td><td><select aria-label="Entidad local para ${esc(o.entity_id)}" data-map="${esc(o.entity_id)}" ${busy}><option value="">Sin correspondencia</option>${options}</select></td></tr>`;
    }).join("");
    const preview=this.preview?`<section class="preview"><h3>Vista previa · ${this.preview.length} entidades</h3>${this.preview.map(p=>`<div class="pair"><b>${esc(p.old.entity_id)}</b><small>Cloud → ${esc(p.backup)} (deshabilitada)<br>Local ${esc(p.local.entity_id)} → ${esc(p.old.entity_id)}<br>Nombre: ${esc(p.target.name)} · Etiquetas: ${esc(p.target.labels.join(", ")||"ninguna")}</small></div>`).join("")}<button class="danger" id="apply" ${busy}>Ejecutar lote revisado</button></section>`:"";
    this.shadowRoot.innerHTML=`<style>:host{display:block;color:var(--primary-text-color,#202124);font:inherit}ha-card{padding:18px}h2{font-size:21px;margin:0 0 6px}h3{margin:0 0 12px;font-size:16px}.sub{color:var(--secondary-text-color,#666);margin:0 0 14px;font-size:13px}.bar{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0;align-items:center}button,select,input[type=search]{font:inherit;padding:9px 12px;border:1px solid var(--divider-color,#bbb);border-radius:8px;background:var(--card-background-color,#fff);color:inherit}button{cursor:pointer}button.primary{background:var(--primary-color,#1976d2);color:white;border-color:transparent}.danger{background:#b45309;color:#fff;border-color:transparent}button:disabled,select:disabled{opacity:.55;cursor:default}.message{border-left:3px solid var(--primary-color,#1976d2);padding:10px 12px;background:var(--secondary-background-color,#eee);border-radius:4px;overflow-wrap:anywhere}.scroll{overflow:auto;max-height:52vh}table{border-collapse:collapse;width:100%;min-width:650px}th{text-align:left;font-size:12px}th,td{border-bottom:1px solid var(--divider-color,#ddd);padding:9px 5px}td small,.pair small{display:block;color:var(--secondary-text-color,#666);font-size:12px;overflow-wrap:anywhere}td select{max-width:330px;width:100%}.preview{border:1px solid var(--divider-color,#ddd);border-radius:9px;padding:12px;margin:12px 0}.pair{padding:8px 0;border-bottom:1px solid var(--divider-color,#ddd);overflow-wrap:anywhere}.preview button{margin-top:12px}a{color:var(--primary-color,#1976d2)}input[type=search]{min-width:120px;flex:1}${danietaVisual7}</style><ha-card><h2>Migración Tuya → Tuya Local</h2><p class="sub">Empareja el dispositivo en Tuya Local y valida sus funciones antes de sustituir entidades. No se modifican escenas ni eventos.</p><div class="bar"><button class="primary" id="read" ${busy}>Leer inventario</button><a href="/config/integrations/dashboard">Añadir dispositivos en Integraciones</a></div><div class="message" role="status">${esc(this.message)}</div>${this.loaded?`<div class="bar"><b>${this.old.length} Cloud activas · ${this.locals.length} Local activas</b><select id="filter" ${busy}>${["all",...validDomains].map(v=>`<option value="${v}" ${this.filter===v?"selected":""}>${v==="all"?"Todos los tipos":v}</option>`).join("")}</select><input id="query" type="search" placeholder="Filtrar por nombre o área" value="${esc(this.query)}" ${busy}></div><div class="scroll"><table><thead><tr><th>Usar</th><th>Cloud (original)</th><th>Local (sustituta)</th></tr></thead><tbody>${rows||'<tr><td colspan="3">Sin resultados.</td></tr>'}</tbody></table></div><div class="bar"><b>${this.checked.size} seleccionadas (incluye filas filtradas)</b><button id="clear" ${busy}>Limpiar selección</button><button class="primary" id="preview" ${busy}>Previsualizar cambios</button></div>${preview}`:""}<div class="bar"><button id="download" ${busy}>Guardar registro JSON</button><button id="restore" ${busy}>Recuperar migraciones</button></div><p class="sub">El registro se guarda en este navegador y origen. No hay envío de datos a terceros. La recuperación no deshace referencias modificadas por otras integraciones ni cambios hechos fuera de esta tarjeta.</p></ha-card>`;
    const q=s=>this.shadowRoot.querySelector(s);
    q("#read").onclick=()=>this.read();q("#restore").onclick=()=>this.restore();q("#download").onclick=()=>this.download();
    if(q("#filter"))q("#filter").onchange=e=>{this.filter=e.target.value;this.render();};
    if(q("#query"))q("#query").onchange=e=>{this.query=e.target.value;this.render();};
    if(q("#clear"))q("#clear").onclick=()=>{this.checked.clear();this.preview=null;this.render();};
    if(q("#preview"))q("#preview").onclick=()=>this.showPreview();
    if(q("#apply"))q("#apply").onclick=()=>this.apply();
    this.shadowRoot.querySelectorAll("[data-map]").forEach(el=>el.onchange=()=>{this.mapping[el.dataset.map]=el.value;this.checked.delete(el.dataset.map);this.preview=null;this.render();});
    this.shadowRoot.querySelectorAll("[data-check]").forEach(el=>el.onchange=()=>{if(el.checked)this.checked.add(el.dataset.check);else this.checked.delete(el.dataset.check);this.preview=null;this.render();});
  }
}
if(!customElements.get("danieta-tuya-migration"))customElements.define("danieta-tuya-migration",DanietaTuyaMigration);
})();
