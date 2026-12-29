const danietaVisual7="ha-card{--ha-card-border-radius:18px;--ha-card-box-shadow:none}ha-card h2{font-weight:650;letter-spacing:-.02em;line-height:1.25}ha-card h3{line-height:1.35;font-weight:600}ha-card :where(input:not([type=checkbox],[type=radio],[type=range],[type=color]),select,textarea){border-radius:11px;max-width:100%;box-sizing:border-box}ha-card :where(button.primary,button[type=submit]){border-radius:12px;min-height:42px;font-weight:600}:is(button,a[href],input,select,textarea,summary,[tabindex]):focus-visible{outline:3px solid var(--primary-color,#008980);outline-offset:2px}ha-card h2{font-size:20px}ha-card .muted{line-height:1.55}ha-card :is(time,td,output){font-variant-numeric:tabular-nums}:host{--d-sea:color-mix(in srgb,#139995 58%,var(--primary-text-color,#162d39));--d-paper:var(--card-background-color,#fff);--d-edge:var(--divider-color,#dce5eb);--d-tint:color-mix(in srgb,#17aba0 12%,var(--d-paper));--primary-color:var(--d-sea);--ha-card-border-radius:18px;--ha-card-box-shadow:none;--ha-card-border-color:var(--d-edge);}ha-card{border-radius:18px}ha-card h2,ha-card h3{letter-spacing:-.02em}ha-card h2{font-size:20px}ha-card :is(button.primary,button[type=submit]):not(:disabled){background:#096b67;color:white;border:1px solid transparent}ha-card :is(button.primary,button[type=submit]):not(:disabled):hover{background:#064f4c}ha-card input[type=checkbox]{accent-color:#08756e}ha-card :is(.panel,.row.card,article.card){border-radius:16px}ha-card :is(summary,.muted,small){line-height:1.45}";
/* Danieta · Histórico de apertura: porcentajes reales registrados. */
(() => {
// Cache only compact segments. Never store HA payloads, user IDs or historical data on disk.
const sessions = new WeakMap()
function plan(card, quiet, start, end, tz, identity) {
  const h=card._hass, owner=h.connection||h
  let cache=sessions.get(owner)
  if(!cache)sessions.set(owner,cache=new Map())
  const key=JSON.stringify([h.user?.id, tz, card.period, identity])
  const prev=cache.get(key)
  // Re-read five minutes to allow late Recorder writes. Rebase periodically.
  const reuse=quiet && prev && prev.start<=start && prev.end<=end &&
    end-prev.end<=30*60000 && end-prev.base<3600000
  const from=reuse?Math.max(start,prev.end-300000):start
  const partial=from>start
  const old=partial?prev.series:null
  const stamp=Symbol()
  card.historyStamp=stamp
  return {from,old,save(series){
    if(card.historyStamp!==stamp||!card.isConnected)return
    const newer=cache.get(key)
    if(newer && newer!==prev && newer.end>end)return
    cache.delete(key)
    if(series.reduce((a,s)=>a+s.length,0)>20000)return
    if(cache.size>=4)cache.delete(cache.keys().next().value)
    cache.set(key,{start,end,series,base:partial?prev.base:end})
  }}
}
function stitch(old,tail,start,cut,field){
  if(!old)return tail
  const prefix=old.filter(x=>x.b>start&&x.a<cut).map(x=>({...x,a:Math.max(start,x.a),b:Math.min(cut,x.b)}))
  if(prefix.length && tail.length && prefix.at(-1)[field]===tail[0][field] && prefix.at(-1).b===tail[0].a){
    prefix.at(-1).b=tail[0].b
    return prefix.concat(tail.slice(1))
  }
  return prefix.concat(tail)
}
function watch(card){
  card.stop?.()
  const resume=()=>{
    if(!card.isConnected||document.hidden||!card.config||!card._hass||card.loading)return
    if(card.shadowRoot.activeElement?.matches('input,select'))return
    if(card.isLive() && (!card.end || Date.now()-card.end>=55000))card.load(true)
  }
  const timer=setInterval(resume,60000)
  document.addEventListener('visibilitychange',resume)
  card.stop=()=>{clearInterval(timer);document.removeEventListener('visibilitychange',resume)}
}
const formats=new Map()
function formatter(lang,opts){
 const key=JSON.stringify([lang,opts])
 if(!formats.has(key)){
   if(formats.size>=16)formats.clear()
   formats.set(key,Intl.DateTimeFormat(lang,opts))
 }
 return formats.get(key)
}

  const DAY = 86400000;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const parts = (ms, tz) => Object.fromEntries(formatter('en-GB', {timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ms)).filter(p=>p.type!=='literal').map(p=>[p.type,+p.value]));
  const dateKey = (ms,tz) => {const p=parts(ms,tz);return `${p.year}-${String(p.month).padStart(2,'0')}-${String(p.day).padStart(2,'0')}`;};
  function midnight(key,tz,offset=0){const [y,m,d]=key.split('-').map(Number),target=Date.UTC(y,m-1,d+offset);let t=target;for(let i=0;i<5;i++){const p=parts(t,tz),delta=target-Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second);if(!delta)break;t+=delta;}return t;}
  function position(s, attribute) {
    if(!s || ['unknown','unavailable'].includes(s.state)) return null;
    const raw=attribute===null?s.state:s.attributes?.[attribute];
    if(raw===null||raw===undefined||raw===''||typeof raw==='boolean')return null;
    const num=Number(raw);return Number.isFinite(num)&&num>=0&&num<=100?num:null;
  }
  function segments(events,start,end,attribute){
    const pts=events.map(s=>({t:Date.parse(s.last_updated??s.last_changed),p:position(s,attribute)})).filter(s=>Number.isFinite(s.t)&&s.t<=end).sort((a,b)=>a.t-b.t);
    let cursor=start,p=null;const out=[];
    const add=(a,b,p)=>{if(b<=a)return;const last=out.at(-1);if(last&&last.p===p&&last.b===a)last.b=b;else out.push({a,b,p});};
    for(const s of pts){if(s.t<=start){p=s.p;continue;}add(cursor,s.t,p);cursor=s.t;p=s.p;}
    add(cursor,end,p);return out;
  }
  function dayControls(card, selected, change) {
    const host=card.shadowRoot.querySelector('.calendar'), tz=card.zone();
    const today=dateKey(Date.now(),tz), key=selected||today;
    host.innerHTML=`<style>
      .calendar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:10px 0}
      .calendar button,.calendar input[type=date]{box-sizing:border-box;height:40px;padding:0 8px;font:inherit;font-size:14px;color:var(--primary-text-color);background:var(--card-background-color);border:1px solid var(--divider-color,#aaa);border-radius:9px}
      .calendar button{min-width:38px;cursor:pointer}
      .calendar button:disabled{opacity:.4;cursor:default}
      .calendar input[type=date]{flex:1 1 124px;min-width:0;max-width:175px;color-scheme:light dark}
      .calendar button:last-child{color:var(--primary-color)}
    ${danietaVisual7}</style>
    <button aria-label="Día anterior">◀</button>
    <input aria-label="Fecha" type="date" lang="es" max="${today}" value="${key}">
    <button aria-label="Día siguiente" ${key>=today?'disabled':''}>▶</button>
    <button>Hoy</button>`;
    const [prev,next,now]=host.querySelectorAll('button'),input=host.querySelector('input');
    const choose=value=>change(value===dateKey(Date.now(),tz)?'':value);
    const step=n=>choose(dateKey(midnight(key,tz,n),tz));
    prev.onclick=()=>step(-1);
    next.onclick=()=>step(1);
    now.onclick=()=>change('');
    input.onchange=()=>{if(input.value&&input.validity.valid)choose(input.value);else input.value=key;};
  }
  class PositionHistory extends HTMLElement{
    constructor(){super();this.attachShadow({mode:'open'});this.period='today';this.date='';this.rows=[];this.request=0;this.loading=false;this.error='';}
    setConfig(c){if(!Array.isArray(c.entities)||!c.entities.length)throw Error('Configura al menos una entidad.');this.config=c;this.entities=c.entities.map((v,i)=>{const e=typeof v==='string'?{entity:v}:v;if(!e.entity)throw Error('Falta entity.');return {...e,attribute:e.attribute===undefined?'current_position':e.attribute,color:/^#[0-9a-f]{6}$/i.test(e.color||'')?e.color:['#e58a35','#3489cf','#42a584'][i%3]};});this.render();if(this._hass&&this.isConnected)this.load();}
    set hass(h){const first=!this._hass;this._hass=h;if(first&&this.config&&this.isConnected)this.load(true);}
    connectedCallback(){this.render();if(this.config&&this._hass)this.load(true);watch(this);}
    disconnectedCallback(){this.stop?.();this.request++;this.loading=false;}
    getCardSize(){return 2+3*(this.entities?.length||1);}
    zone(){return this._hass?.config?.time_zone||Intl.DateTimeFormat().resolvedOptions().timeZone;}
    isLive(){return this.period!=='date'||this.date===dateKey(Date.now(),this.zone());}
    range(){const now=Date.now(),tz=this.zone(),today=dateKey(now,tz);if(this.period==='date'){this.date=this.date&&this.date<=today?this.date:today;return{start:midnight(this.date,tz),end:Math.min(now,midnight(this.date,tz,1)),tz};}return{start:this.period==='today'?midnight(today,tz):now-Number(this.period)*DAY,end:now,tz};}
    async load(quiet=false){if(!this._hass||!this.config)return;const token=++this.request,{start,end,tz}=this.range();this.loading=true;this.error='';if(!quiet||!this.start)this.render();try{
      const part=plan(this,quiet,start,end,tz,this.entities.map(e=>[e.entity,e.attribute]));
      const params=new URLSearchParams({filter_entity_id:[...new Set(this.entities.map(e=>e.entity))].join(','),end_time:new Date(end).toISOString(),significant_changes_only:'0'});
      const response=await this._hass.callApi('GET',`history/period/${new Date(part.from).toISOString()}?${params}`);
      if(!Array.isArray(response))throw Error('Respuesta histórica inesperada.');if(token!==this.request||!this.isConnected)return;
      const data=new Map(response.filter(a=>Array.isArray(a)&&a[0]?.entity_id).map(a=>[a[0].entity_id,a]));
      if(part.old && this.entities.some((e,i)=>!data.has(e.entity)&&part.old[i].some(x=>x.p!==null)))return this.load()
      this.rows=this.entities.map((e,i)=>({...e,name:e.name||this._hass.states[e.entity]?.attributes?.friendly_name||e.entity,segments:stitch(part.old?.[i],segments(data.get(e.entity)||[],part.from,end,e.attribute),start,part.from,'p')}));
      part.save(this.rows.map(r=>r.segments));this.start=start;this.end=end;this.tz=tz;
    }catch(error){if(token!==this.request)return;this.error=error?.message||'No se pudo consultar el histórico.';this.rows=[];this.start=null;}
    if(token===this.request){this.loading=false;this.render();}}
    fmt(t,detail=false){const span=this.end-this.start;return formatter('es-ES',{timeZone:this.tz,...(span>DAY||detail?{day:'2-digit',month:'2-digit'}:{}),...((span<=2*DAY||detail)?{hour:'2-digit',minute:'2-digit',...(detail?{second:'2-digit'}:{}),hourCycle:'h23'}:{})}).format(new Date(t));}
    chart(r,i){const span=this.end-this.start;if(span<=0)return '';const X=t=>(t-this.start)*1000/span,Y=p=>105-p;const grids=[0,25,50,75,100].map(p=>`M0 ${Y(p)} H1000`).join(' ');const ticks=Array.from({length:5},(_,j)=>this.fmt(this.start+span*j/4));const marks=r.segments.map((x,j)=>{const a=X(x.a),b=X(x.b),prev=r.segments[j-1];const label=`${x.p===null?'Sin datos':`${x.p} %`} · ${this.fmt(x.a,true)} – ${this.fmt(x.b,true)}`;if(x.p===null)return `<rect class="missing" x="${a}" y="5" width="${b-a}" height="100"><title>${esc(label)}</title></rect>`;const y=Y(x.p),edge=prev&&prev.p!==null&&prev.b===x.a&&prev.p!==x.p?`<path class="pulse" d="M${a} ${Y(prev.p)} V${y}"/>`:'';return `<rect class="area" x="${a}" y="${y}" width="${b-a}" height="${105-y}"/>${edge}<path class="pulse" d="M${a} ${y} H${b}"/><rect x="${a}" y="0" width="${b-a}" height="110" fill="transparent"><title>${esc(label)}</title></rect>`;}).join('');const last=r.segments.at(-1)?.p;const hasData=r.segments.some(x=>x.p!==null);return `<div class="row" style="--series:${r.color}"><div class="rowtop"><b>${esc(r.name)}</b><span>${hasData?(last==null?'Sin datos al final':`${last} % al final del periodo`):'Sin datos'}</span></div><div class="chart"><div class="ylabels">${[100,75,50,25,0].map(p=>`<span>${p}%</span>`).join('')}</div><div class="plot"><svg data-index="${i}" viewBox="0 0 1000 110" preserveAspectRatio="none" role="img" aria-label="${esc(r.name)}: histórico real de apertura del 0 al 100 por ciento"><path class="grid" d="${grids} M250 5 V105 M500 5 V105 M750 5 V105"/>${marks}</svg><div class="axis">${ticks.map(t=>`<span>${esc(t)}</span>`).join('')}</div></div></div><div class="detail" id="detail-${i}" aria-live="polite">${hasData?'Toca o pasa el cursor por la gráfica para consultar el porcentaje y la hora.':'No se han encontrado posiciones registradas en este periodo.'}</div></div>`;}
    render(){if(!this.config)return;const today=dateKey(Date.now(),this.zone());this.shadowRoot.innerHTML=`<style>:host{display:block;color:var(--primary-text-color)}*{box-sizing:border-box}ha-card{padding:18px}h2{font-size:21px;margin:0 0 10px}.toolbar{display:flex;flex-wrap:wrap;align-items:end;gap:8px;margin:12px 0 18px}label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--secondary-text-color)}button,select,input{font:inherit;padding:8px;border:1px solid var(--divider-color,#aaa);border-radius:8px;background:var(--card-background-color);color:var(--primary-text-color)}button{cursor:pointer}button:disabled{opacity:.5}.row{margin-top:16px;border-top:1px solid var(--divider-color,#ccc);padding-top:14px}.rowtop{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:8px}.rowtop b{color:var(--series);font-size:15px}.rowtop span,.detail,.status{font-size:12px;color:var(--secondary-text-color)}.chart{display:flex;gap:7px}.plot{flex:1;min-width:0}.ylabels{display:flex;flex-direction:column;justify-content:space-between;height:110px;padding:1px 0 2px;font-size:10px;text-align:right;color:var(--secondary-text-color)}svg{display:block;width:100%;height:110px;background:var(--secondary-background-color,transparent);border-radius:4px;touch-action:pan-y}.grid{stroke:var(--divider-color,#aaa);stroke-width:1;stroke-dasharray:3 3;fill:none;vector-effect:non-scaling-stroke}.pulse{stroke:var(--series);stroke-width:2.5;fill:none;vector-effect:non-scaling-stroke}.area{fill:var(--series);opacity:.19}.missing{fill:var(--secondary-text-color,#777);opacity:.20}.axis{display:flex;justify-content:space-between;gap:3px;white-space:nowrap;font-size:10px;color:var(--secondary-text-color);margin-top:3px}.detail{margin-top:7px;min-height:18px}.error{color:var(--error-color,#b00020)}@media(max-width:550px){ha-card{padding:12px}.axis span:nth-child(2),.axis span:nth-child(4){display:none}.rowtop{flex-wrap:wrap}}${danietaVisual7}</style><ha-card><h2>${esc(this.config.title||'Histórico de apertura')}</h2><div class="calendar"></div><div class="toolbar"><label>Periodo<select id="period">${[['today','Hoy'],['1','Últimas 24 h'],['7','Últimos 7 días'],['30','Últimos 30 días'],['date','Día concreto']].map(([v,n])=>`<option value="${v}" ${v===this.period?'selected':''}>${n}</option>`).join('')}</select></label><button id="refresh" ${this.loading?'disabled':''}>Actualizar</button></div>${this.loading?'<p class="status" role="status">Consultando histórico…</p>':''}${this.error?`<p class="error" role="alert">${esc(this.error)}</p>`:''}${this.start!=null?this.rows.map((r,i)=>this.chart(r,i)).join(''):''}<p class="status">Escalones: apertura registrada · Gris: sin datos.</p></ha-card>`;
      this.shadowRoot.querySelector('#period').onchange=e=>{this.period=e.target.value;this.start=null;this.rows=[];this.load();};dayControls(this,this.period==='date'?this.date:'',key=>{
        this.date=key;this.period=key?'date':'today';
        this.start=null;this.rows=[];this.load();
      });this.shadowRoot.querySelector('#refresh').onclick=()=>this.load();
      this.shadowRoot.querySelectorAll('svg[data-index]').forEach(svg=>{const show=e=>{const rect=svg.getBoundingClientRect();const t=this.start+Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width))*(this.end-this.start);const i=Number(svg.dataset.index),segment=this.rows[i].segments.find(x=>t>=x.a&&(t<x.b||t===this.end&&x.b===this.end));if(segment)this.shadowRoot.querySelector(`#detail-${i}`).textContent=`${segment.p===null?'Sin datos':`${segment.p} %`} · ${this.fmt(t,true)} · ${this.fmt(segment.a,true)} – ${this.fmt(segment.b,true)}`;};svg.addEventListener('pointermove',show);svg.addEventListener('pointerdown',show);});
    }
  }
  if(!customElements.get('danieta-position-history-card'))customElements.define('danieta-position-history-card',PositionHistory);
  window.customCards=window.customCards||[];window.customCards.push({type:'danieta-position-history-card',name:'Danieta · Histórico de apertura',description:'Pulsos de posición real del 0 al 100 %.'});
})();
