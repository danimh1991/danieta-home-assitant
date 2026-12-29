const danietaVisual7="ha-card{--ha-card-border-radius:18px;--ha-card-box-shadow:none}ha-card h2{font-weight:650;letter-spacing:-.02em;line-height:1.25}ha-card h3{line-height:1.35;font-weight:600}ha-card :where(input:not([type=checkbox],[type=radio],[type=range],[type=color]),select,textarea){border-radius:11px;max-width:100%;box-sizing:border-box}ha-card :where(button.primary,button[type=submit]){border-radius:12px;min-height:42px;font-weight:600}:is(button,a[href],input,select,textarea,summary,[tabindex]):focus-visible{outline:3px solid var(--primary-color,#008980);outline-offset:2px}.panel{border-radius:16px}.head h2{font-size:20px}.head .refresh{min-height:42px;border-radius:12px}:host{--d-sea:color-mix(in srgb,#139995 58%,var(--primary-text-color,#162d39));--d-paper:var(--card-background-color,#fff);--d-edge:var(--divider-color,#dce5eb);--d-tint:color-mix(in srgb,#17aba0 12%,var(--d-paper));--primary-color:var(--d-sea);--ha-card-border-radius:18px;--ha-card-box-shadow:none;--ha-card-border-color:var(--d-edge);}ha-card{border-radius:18px}ha-card h2,ha-card h3{letter-spacing:-.02em}ha-card h2{font-size:20px}ha-card :is(button.primary,button[type=submit]):not(:disabled){background:#096b67;color:white;border:1px solid transparent}ha-card :is(button.primary,button[type=submit]):not(:disabled):hover{background:#064f4c}ha-card input[type=checkbox]{accent-color:#08756e}ha-card :is(.panel,.row.card,article.card){border-radius:16px}ha-card :is(summary,.muted,small){line-height:1.45}";
/* Danieta · mando multimedia y catálogo automático v1.0 */
const SPEC = {
  "buttons": {
    "tv_power": {
      "id": "tv_power",
      "entity": "script.danieta_multimedia_tv_power",
      "label": "Encendido TV",
      "short": "TV",
      "icon": "mdi:power",
      "group": "tv"
    },
    "tv_source": {
      "id": "tv_source",
      "entity": "script.danieta_multimedia_tv_source",
      "label": "Entrada TV",
      "short": "Entrada TV",
      "icon": "mdi:video-input-hdmi",
      "group": "tv"
    },
    "bar_power": {
      "id": "bar_power",
      "entity": "script.danieta_multimedia_bar_power",
      "label": "Encendido barra",
      "short": "Barra",
      "icon": "mdi:power",
      "group": "audio"
    },
    "bar_source": {
      "id": "bar_source",
      "entity": "script.danieta_multimedia_bar_source",
      "label": "Entrada barra",
      "short": "Entrada barra",
      "icon": "mdi:audio-input-stereo-minijack",
      "group": "audio"
    },
    "tv_channel_up": {
      "id": "tv_channel_up",
      "entity": "script.danieta_multimedia_tv_channel_up",
      "label": "Canal +",
      "short": "CH+",
      "icon": "mdi:chevron-double-up",
      "group": "tv"
    },
    "tv_up": {
      "id": "tv_up",
      "entity": "script.danieta_multimedia_tv_up",
      "label": "Arriba TV",
      "short": "↑",
      "icon": "mdi:chevron-up",
      "group": "tv"
    },
    "bar_volume_up": {
      "id": "bar_volume_up",
      "entity": "script.danieta_multimedia_bar_volume_up",
      "label": "Volumen +",
      "short": "Vol +",
      "icon": "mdi:volume-plus",
      "group": "audio"
    },
    "tv_left": {
      "id": "tv_left",
      "entity": "script.danieta_multimedia_tv_left",
      "label": "Izquierda TV",
      "short": "←",
      "icon": "mdi:chevron-left",
      "group": "tv"
    },
    "tv_ok": {
      "id": "tv_ok",
      "entity": "script.danieta_multimedia_tv_ok",
      "label": "OK TV",
      "short": "OK",
      "icon": "mdi:check-circle-outline",
      "group": "tv"
    },
    "tv_right": {
      "id": "tv_right",
      "entity": "script.danieta_multimedia_tv_right",
      "label": "Derecha TV",
      "short": "→",
      "icon": "mdi:chevron-right",
      "group": "tv"
    },
    "tv_channel_down": {
      "id": "tv_channel_down",
      "entity": "script.danieta_multimedia_tv_channel_down",
      "label": "Canal −",
      "short": "CH−",
      "icon": "mdi:chevron-double-down",
      "group": "tv"
    },
    "tv_down": {
      "id": "tv_down",
      "entity": "script.danieta_multimedia_tv_down",
      "label": "Abajo TV",
      "short": "↓",
      "icon": "mdi:chevron-down",
      "group": "tv"
    },
    "bar_volume_down": {
      "id": "bar_volume_down",
      "entity": "script.danieta_multimedia_bar_volume_down",
      "label": "Volumen −",
      "short": "Vol −",
      "icon": "mdi:volume-minus",
      "group": "audio"
    },
    "tv_back": {
      "id": "tv_back",
      "entity": "script.danieta_multimedia_tv_back",
      "label": "Atrás TV",
      "short": "Atrás",
      "icon": "mdi:arrow-u-left-top",
      "group": "tv"
    },
    "tv_home": {
      "id": "tv_home",
      "entity": "script.danieta_multimedia_tv_home",
      "label": "Inicio TV",
      "short": "Inicio",
      "icon": "mdi:home",
      "group": "tv"
    },
    "bar_mute": {
      "id": "bar_mute",
      "entity": "script.danieta_multimedia_bar_mute",
      "label": "Silenciar",
      "short": "Mute",
      "icon": "mdi:volume-off",
      "group": "audio"
    },
    "tv_netflix": {
      "id": "tv_netflix",
      "entity": "script.danieta_multimedia_tv_netflix",
      "label": "Netflix",
      "short": "Netflix",
      "icon": "mdi:netflix",
      "group": "tv"
    },
    "tv_disney": {
      "id": "tv_disney",
      "entity": "script.danieta_multimedia_tv_disney",
      "label": "Disney+",
      "short": "Disney+",
      "icon": "mdi:movie-open-outline",
      "group": "tv"
    },
    "tv_prime": {
      "id": "tv_prime",
      "entity": "script.danieta_multimedia_tv_prime",
      "label": "Prime Video",
      "short": "Prime Video",
      "icon": "mdi:play-box-outline",
      "group": "tv"
    },
    "box_power": {
      "id": "box_power",
      "entity": "script.danieta_multimedia_box_power",
      "label": "Encendido Android",
      "short": "Encender",
      "icon": "mdi:power",
      "group": "box"
    },
    "box_up": {
      "id": "box_up",
      "entity": "script.danieta_multimedia_box_up",
      "label": "Arriba Android",
      "short": "↑",
      "icon": "mdi:chevron-up",
      "group": "box"
    },
    "box_home": {
      "id": "box_home",
      "entity": "script.danieta_multimedia_box_home",
      "label": "Inicio Android",
      "short": "Inicio",
      "icon": "mdi:home",
      "group": "box"
    },
    "box_left": {
      "id": "box_left",
      "entity": "script.danieta_multimedia_box_left",
      "label": "Izquierda Android",
      "short": "←",
      "icon": "mdi:chevron-left",
      "group": "box"
    },
    "box_ok": {
      "id": "box_ok",
      "entity": "script.danieta_multimedia_box_ok",
      "label": "OK Android",
      "short": "OK",
      "icon": "mdi:check-circle-outline",
      "group": "box"
    },
    "box_right": {
      "id": "box_right",
      "entity": "script.danieta_multimedia_box_right",
      "label": "Derecha Android",
      "short": "→",
      "icon": "mdi:chevron-right",
      "group": "box"
    },
    "box_exit": {
      "id": "box_exit",
      "entity": "script.danieta_multimedia_box_exit",
      "label": "Salir Android",
      "short": "Salir",
      "icon": "mdi:arrow-u-left-top",
      "group": "box"
    },
    "box_down": {
      "id": "box_down",
      "entity": "script.danieta_multimedia_box_down",
      "label": "Abajo Android",
      "short": "↓",
      "icon": "mdi:chevron-down",
      "group": "box"
    }
  },
  "rows": [
    [
      "tv_power",
      "tv_source",
      "bar_power",
      "bar_source"
    ],
    [
      "tv_channel_up",
      "tv_up",
      "bar_volume_up"
    ],
    [
      "tv_left",
      "tv_ok",
      "tv_right"
    ],
    [
      "tv_channel_down",
      "tv_down",
      "bar_volume_down"
    ],
    [
      "tv_back",
      "tv_home",
      "bar_mute"
    ],
    [
      "tv_netflix",
      "tv_disney",
      "tv_prime"
    ],
    [
      "box_power",
      "box_up",
      "box_home"
    ],
    [
      "box_left",
      "box_ok",
      "box_right"
    ],
    [
      "box_exit",
      "box_down"
    ]
  ],
  "tv_entity": "media_player.salon_lg_webos_tv_nano81a6a",
  "remote_entity": "remote.salon_irdevice"
};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pretty=v=>String(v??'').replace(/_/g,' ').replace(/^./,c=>c.toUpperCase());
const errText=e=>e?.body?.message||e?.message||e?.error||String(e);
const css=`<style>
:host{display:block;color:var(--primary-text-color);font-family:var(--paper-font-body1_-_font-family,system-ui);--border:var(--divider-color,#d7dbe0);--secondary:var(--secondary-text-color,#777)}
*{box-sizing:border-box} .body{max-width:430px;margin:0 auto;padding:13px} .head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px} h2,h3{font-size:16px;margin:0;line-height:1.3}small{font-size:11px;color:var(--secondary)} .section{font-size:12px;color:var(--secondary);margin:14px 0 7px;display:flex;align-items:center;gap:7px}.section ha-icon{--mdc-icon-size:16px;color:#379f77}
.rows{display:grid;gap:5px}.keys{display:grid;gap:5px;grid-template-columns:repeat(3,minmax(0,1fr))}.keys.four{grid-template-columns:repeat(4,minmax(0,1fr))}button{font:inherit;min-width:0;border:1px solid transparent;border-radius:10px;padding:7px 3px;cursor:pointer;min-height:44px;background:var(--secondary-background-color,#eef1f4);color:inherit;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:3px;transition:opacity .15s,transform .12s}
button.tv{background:color-mix(in srgb,#2583d9 16%,var(--card-background-color,#fff));color:var(--primary-text-color)}button.box{background:color-mix(in srgb,#269e71 16%,var(--card-background-color,#fff));color:var(--primary-text-color)}button.audio{background:var(--secondary-background-color,#eef1f4)}button.tv ha-icon{color:#2b8de1}button.box ha-icon{color:#279568}button.audio ha-icon{color:var(--secondary-text-color)}button ha-icon{--mdc-icon-size:23px}button:hover:not(:disabled){border-color:var(--primary-color,#168cba)}button:active:not(:disabled){transform:scale(.97)}button:disabled{opacity:.42;cursor:default}button.pending{opacity:.75}button.ok{font-weight:750;min-height:46px;flex-direction:row}button.ok ha-icon{--mdc-icon-size:18px}button .caption{font-size:11px;line-height:1.15;text-align:center;overflow-wrap:anywhere}button.brand{min-height:36px;font-weight:650;flex-direction:row;gap:3px;font-size:12px}button.brand ha-icon{--mdc-icon-size:20px}.brand .caption{font-size:11px}.status{font-size:12px;line-height:1.4;margin-top:8px;color:var(--secondary);min-height:0;overflow-wrap:anywhere;white-space:normal}.status.error{color:var(--error-color,#c43c36)}.status:empty{display:none}.source{font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:55%}.fallback{margin-top:8px;font-size:12px;color:var(--secondary)}.fallback summary{cursor:pointer}.fallback select{width:100%;margin-top:6px;border:1px solid var(--border);background:var(--card-background-color);color:var(--primary-text-color);padding:7px;border-radius:8px}.fallback label{display:block;margin:4px 0}.header-icon{color:var(--primary-color);--mdc-icon-size:18px}.name{display:flex;align-items:center;gap:7px}.blank{border:0;min-height:44px}.shell{max-width:1200px;margin:auto;padding:16px}.layout{display:grid;grid-template-columns:minmax(0,420px) minmax(0,1fr);gap:16px;align-items:start}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:10px;margin-top:12px}.title{display:flex;align-items:center;justify-content:space-between;gap:10px}.refresh{display:flex;flex-direction:row;min-height:34px;padding:6px 10px;border:1px solid var(--border);font-size:12px}.hint{color:var(--secondary);font-size:13px;margin:9px 0}.group{margin-top:12px}.group summary{color:var(--secondary);font-size:13px;cursor:pointer}.no{font-size:12px;color:var(--secondary);margin-top:12px}
@media(max-width:740px){.layout{grid-template-columns:1fr}.shell{padding:10px}.body{max-width:none;padding:10px}}@media(max-width:330px){.keys{gap:3px}button .caption{font-size:10px}.body{padding:8px}}
${danietaVisual7}</style>`;
const nav=new Set(['tv_up','tv_left','tv_right','tv_down','tv_back','tv_home','box_up','box_left','box_right','box_down','box_exit','box_home','bar_volume_up','bar_volume_down','bar_mute']);
const apps=new Set(['tv_netflix','tv_disney','tv_prime']);
class DanietaMultimediaCard extends HTMLElement{
 constructor(){super();this.attachShadow({mode:'open'});this.pending=new Set();this.message='';this.error='';this.config={};this.drawn=false;}
 setConfig(c){this.config=c||{};if(this.isConnected)this.draw();}
 getCardSize(){return 8;}
 set hass(h){this.h=h;if(this.isConnected&&!this.drawn)this.draw();else this.update();}
 connectedCallback(){this.draw();}
 key(id){const b=SPEC.buttons[id];const extra=id.endsWith('_ok')?' ok':apps.has(id)?' brand':'';const hide=nav.has(id);const caption=id.endsWith('_ok')?'OK':b.short;return `<button class="${b.group}${extra}" data-key="${esc(id)}" aria-label="${esc(b.label)}" title="${esc(b.label)}"><ha-icon icon="${esc(b.icon)}"></ha-icon>${hide?'':`<span class="caption">${esc(caption)}</span>`}</button>`;}
 draw(){const root=this.shadowRoot;const row=(ids,i)=>`<div class="keys ${i===0?'four':''}">${ids.map(id=>this.key(id)).join('')}${ids.length===2?'<span class="blank" aria-hidden="true"></span>':''}</div>`;
 root.innerHTML=css+`<ha-card><div class="body"><div class="head"><div class="name"><ha-icon class="header-icon" icon="mdi:remote-tv"></ha-icon><h2>${esc(this.config.title||'TV LG y barra de sonido')}</h2></div><small class="source" id="tvstate"></small></div><div class="rows">${SPEC.rows.slice(0,6).map(row).join('')}</div><div class="section"><ha-icon icon="mdi:android"></ha-icon><b>Android TV Box</b></div><div class="rows">${SPEC.rows.slice(6).map((ids,i)=>row(ids,i+6)).join('')}</div><details class="fallback"><summary>Seleccionar entrada TV directamente</summary><label><select id="sources"><option value="">Elige una entrada</option></select></label></details><div role="status" aria-live="polite" class="status" id="status"></div></div></ha-card>`;
 root.querySelectorAll('[data-key]').forEach(el=>el.onclick=()=>this.send(el.dataset.key));
 root.querySelector('#sources').onchange=e=>{const value=e.target.value;if(value)this.selectSource(value);};
 this.drawn=true;this.update();}
 tvReady(){const state=this.h?.states?.[SPEC.tv_entity]?.state;return !!state&&!['off','standby','unavailable','unknown'].includes(state);}
 remoteReady(){return this.h?.states?.[SPEC.remote_entity]?.state==='on';}
 enabled(b){if(!this.h?.states?.[b.entity])return false;const state=this.h.states[b.entity].state;if(['unknown','unavailable'].includes(state))return false;
 if(b.group!=='tv'||b.id==='tv_power')return this.remoteReady();if(apps.has(b.id)){const sources=this.h.states[SPEC.tv_entity]?.attributes?.source_list||[];return this.tvReady()&&sources.includes(b.label);}return this.tvReady();}
 update(){if(!this.drawn)return;const root=this.shadowRoot;
 for(const el of root.querySelectorAll('[data-key]')){const b=SPEC.buttons[el.dataset.key];el.disabled=!this.enabled(b);el.classList.toggle('pending',this.pending.has(b.id));}
 const st=this.h?.states?.[SPEC.tv_entity];root.querySelector('#tvstate').textContent=this.tvReady()?(st?.attributes?.source||'TV encendida'):'TV no disponible / apagada';
 const status=root.querySelector('#status');status.textContent=this.error||this.message;status.className='status'+(this.error?' error':'');
 const sel=root.querySelector('#sources');const list=(st?.attributes?.source_list||[]).filter(s=>/^HDMI\b/i.test(s)||['live tv','tv','tdt','antena'].includes(s.toLowerCase()));const key=JSON.stringify(list);
 if(sel.dataset.list!==key){sel.innerHTML='<option value="">Elige una entrada</option>'+list.map(s=>`<option value="${esc(s)}">${esc(s)}</option>`).join('');sel.dataset.list=key;}
 sel.disabled=!this.tvReady()||!list.length;sel.value=list.includes(st?.attributes?.source)?st.attributes.source:'';
 }
 async send(id){const b=SPEC.buttons[id];if(!b||!this.enabled(b))return;this.error='';this.message='';this.pending.add(id);this.update();try{await this.h.callService('script',b.entity.split('.')[1],{});this.message='Orden enviada: '+b.label;}catch(e){this.error=errText(e)+(id==='tv_source'?' · Utiliza el selector directo de entradas.':'');}finally{this.pending.delete(id);this.update();}}
 async selectSource(source){this.error='';try{await this.h.callService('media_player','select_source',{entity_id:SPEC.tv_entity,source});this.message='Entrada solicitada: '+source;}catch(e){this.error=errText(e);}this.update();}
}

class DanietaMandosDashboard extends HTMLElement{
 constructor(){super();this.attachShadow({mode:'open'});this.catalogKey='';this.loading=false;this.hasData=false;this.error='';}
 setConfig(c){this.config=c||{};}
 getCardSize(){return 12;}
 set hass(h){this.h=h;for(const child of this.shadowRoot.querySelectorAll('danieta-multimedia-card,danieta-mando-card'))child.hass=h;if(this.isConnected&&!this.hasData&&!this.loading&&!this.attempted)this.load();}
 connectedCallback(){this.hasData=false;this.catalogKey='';this.draw();if(this.h&&!this.loading)this.load();this.timer=setInterval(()=>{if(this.h&&this.isConnected&&!this.loading&&!document.hidden)this.load();},15000);}
 disconnectedCallback(){clearInterval(this.timer);}
 draw(){this.shadowRoot.innerHTML=css+`<div class="shell"><div class="layout"><div id="unified"></div><ha-card><div style="padding:14px"><div class="title"><h2>Mandos individuales</h2><button class="refresh" id="refresh"><ha-icon icon="mdi:refresh"></ha-icon> Actualizar</button></div><p class="hint">Aparecen al aprender el primer comando de cada dispositivo.</p><div id="list"></div><div id="status" role="status" class="status"></div></div></ha-card></div></div>`;
 const unified=document.createElement('danieta-multimedia-card');unified.setConfig({});this.shadowRoot.querySelector('#unified').append(unified);if(this.h)unified.hass=this.h;
 this.shadowRoot.querySelector('#refresh').onclick=()=>this.load(true);}
 async load(force=false){if(!this.h||this.loading)return;this.loading=true;this.attempted=true;this.status('Actualizando…');try{const result=await this.h.callWS({type:'danieta_mandos/catalog'});if(!this.isConnected)return;const rows=(result.remotes||[]).flatMap(r=>(r.devices||[]).map(d=>({remote:r.entity_id,device:d.id,commands:d.commands.map(c=>c.id)})));
 const key=JSON.stringify(rows);if(force||!this.hasData||key!==this.catalogKey){await customElements.whenDefined('danieta-mando-card');if(!this.isConnected)return;this.catalogKey=key;this.build(rows);}this.hasData=true;const failures=(result.remotes||[]).filter(r=>r.error);this.status(failures.length?'Algún catálogo no está disponible. Revisa la pestaña Configuración → Mandos.':'');}catch(e){this.status(errText(e),true);}finally{this.loading=false;}}
 build(rows){const target=this.shadowRoot.querySelector('#list');target.replaceChildren();if(!rows.length){target.innerHTML='<p class="no">Aún no hay mandos aprendidos.</p>';return;}
 const container=document.createElement('div');container.className='cards';target.append(container);
 for(const row of rows){const card=document.createElement('danieta-mando-card');card.setConfig({remote:row.remote,device:row.device,title:pretty(row.device)});container.append(card);card.hass=this.h;}}
 status(message,error=false){const el=this.shadowRoot.querySelector('#status');if(el){el.textContent=message;el.className='status'+(error?' error':'');}}
}
if(!customElements.get('danieta-multimedia-card'))customElements.define('danieta-multimedia-card',DanietaMultimediaCard);
if(!customElements.get('danieta-mandos-dashboard'))customElements.define('danieta-mandos-dashboard',DanietaMandosDashboard);
window.customCards=window.customCards||[];
window.customCards.push({type:'danieta-multimedia-card',name:'Danieta · Mando multimedia',description:'TV LG, barra y Android TV Box.'},{type:'danieta-mandos-dashboard',name:'Danieta · Mandos automáticos',description:'Mando multimedia e inventario automático.'});
