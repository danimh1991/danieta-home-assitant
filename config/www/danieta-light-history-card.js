const danietaVisual7="ha-card{--ha-card-border-radius:18px;--ha-card-box-shadow:none}ha-card h2{font-weight:650;letter-spacing:-.02em;line-height:1.25}ha-card h3{line-height:1.35;font-weight:600}ha-card :where(input:not([type=checkbox],[type=radio],[type=range],[type=color]),select,textarea){border-radius:11px;max-width:100%;box-sizing:border-box}ha-card :where(button.primary,button[type=submit]){border-radius:12px;min-height:42px;font-weight:600}:is(button,a[href],input,select,textarea,summary,[tabindex]):focus-visible{outline:3px solid var(--primary-color,#008980);outline-offset:2px}ha-card h2{font-size:20px}ha-card .muted{line-height:1.55}ha-card :is(time,td,output){font-variant-numeric:tabular-nums}:host{--d-sea:color-mix(in srgb,#139995 58%,var(--primary-text-color,#162d39));--d-paper:var(--card-background-color,#fff);--d-edge:var(--divider-color,#dce5eb);--d-tint:color-mix(in srgb,#17aba0 12%,var(--d-paper));--primary-color:var(--d-sea);--ha-card-border-radius:18px;--ha-card-box-shadow:none;--ha-card-border-color:var(--d-edge);}ha-card{border-radius:18px}ha-card h2,ha-card h3{letter-spacing:-.02em}ha-card h2{font-size:20px}ha-card :is(button.primary,button[type=submit]):not(:disabled){background:#096b67;color:white;border:1px solid transparent}ha-card :is(button.primary,button[type=submit]):not(:disabled):hover{background:#064f4c}ha-card input[type=checkbox]{accent-color:#08756e}ha-card :is(.panel,.row.card,article.card){border-radius:16px}ha-card :is(summary,.muted,small){line-height:1.45}";
/* Danieta · histórico de iluminación v1.1.0. Datos del Recorder, sin sondeo de dispositivos. */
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

  const HOUR = 3600000, DAY = 24 * HOUR;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const stateType = s => s === 'on' || s === 'off' ? s : 'unknown';
  const dateParts = (ms, tz) => Object.fromEntries(formatter('en-GB', {
    timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
  }).formatToParts(new Date(ms)).filter(p=>p.type!=='literal').map(p=>[p.type,+p.value]));
  const dateKey=(ms,tz)=>{const p=dateParts(ms,tz);return `${p.year}-${String(p.month).padStart(2,'0')}-${String(p.day).padStart(2,'0')}`;};
  function calendarMidnight(key,tz,offset=0){
    const [y,m,d]=key.split('-').map(Number),target=Date.UTC(y,m-1,d+offset);
    let t=target;
    for(let i=0;i<4;i++){const q=dateParts(t,tz);const diff=target-Date.UTC(q.year,q.month-1,q.day,q.hour,q.minute,q.second);if(!diff)break;t+=diff;}
    return t;
  }
  const dayStart=(ms,tz)=>calendarMidnight(dateKey(ms,tz),tz);
  function segments(events,start,end) {
    const points=events.map(x=>({t:Date.parse(x.last_changed ?? x.last_updated),s:stateType(x.state)})).filter(x=>Number.isFinite(x.t)&&x.t<=end).sort((a,b)=>a.t-b.t);
    const result=[]; let cursor=start, state='unknown';
    const add=(a,b,s)=>{if(b<=a)return;const last=result[result.length-1];if(last&&last.s===s&&last.b===a)last.b=b;else result.push({a,b,s});};
    for(const p of points){if(p.t<=start){state=p.s;continue;} add(cursor,p.t,state);cursor=p.t;state=p.s;}
    add(cursor,end,state);return result;
  }
  const duration=(row,s)=>row.segments.reduce((sum,x)=>sum+(x.s===s?x.b-x.a:0),0);
  function aggregate(rows,start,end){
    const changes=new Map([[start,[0,0]],[end,[0,0]]]);
    const change=(t,on,unknown)=>{const a=changes.get(t)||[0,0];a[0]+=on;a[1]+=unknown;changes.set(t,a);};
    for(const row of rows)for(const x of row.segments){const on=+(x.s==='on'),u=+(x.s==='unknown');change(x.a,on,u);change(x.b,-on,-u);}
    const points=[...changes.entries()].sort((a,b)=>a[0]-b[0]);let on=0,u=0;const out=[];
    for(let i=0;i<points.length-1;i++){const [a,d]=points[i];on+=d[0];u+=d[1];const b=points[i+1][0];if(b>a)out.push({a,b,on,unknown:u});}
    return out;
  }
  const durationText=ms=>{const sec=Math.round(ms/1000);if(sec<60)return `${sec} s`;const min=Math.floor(sec/60);return min<60?`${min} min`:`${Math.floor(min/60)} h ${String(min%60).padStart(2,'0')} min`;};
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
    const step=n=>choose(dateKey(calendarMidnight(key,tz,n),tz));
    prev.onclick=()=>step(-1);
    next.onclick=()=>step(1);
    now.onclick=()=>change('');
    input.onchange=()=>{if(input.value&&input.validity.valid)choose(input.value);else input.value=key;};
  }
  class DanietaLightHistoryCard extends HTMLElement {
    constructor(){super();this.attachShadow({mode:'open'});this.period='today';this.selectedDate='';this.area='';this.rows=[];this.request=0;this.loading=false;this.error='';this.key=null;}
    setConfig(config){this.config=config;this.sensor=config.entity||'sensor.casa_luces_encendidas';this.render();}
    set hass(hass){this._hass=hass;if(!this.isConnected||!this.config)return;const entities=this.entities();const key=entities===null?null:JSON.stringify(entities);if(key!==this.key){this.key=key;this.load(true);}else if(!this.start&&!this.loading&&!this.error){this.load();}}
    connectedCallback(){this.render();if(this._hass&&this.config){const e=this.entities();this.key=e===null?null:JSON.stringify(e);this.load(true);}watch(this);}
    disconnectedCallback(){this.stop?.();this.request++;this.loading=false;}
    getCardSize(){return 10;}
    entities(){
      if(this.config.valves)return this.config.entities.map(e=>({id:e.entity,name:e.name,area:''}));
      const list=this._hass?.states[this.sensor]?.attributes?.luces;if(!Array.isArray(list))return null;return [...new Map(list.filter(e=>e&&typeof e.entity_id==='string'&&/^(light|switch)\./.test(e.entity_id)).map(e=>[e.entity_id,{id:e.entity_id,name:String(e.nombre||e.entity_id),area:String(e.estancia||'Sin estancia')}])).values()].sort((a,b)=>a.area.localeCompare(b.area,'es')||a.name.localeCompare(b.name,'es')||a.id.localeCompare(b.id));}
    zone(){return this._hass?.config?.time_zone||Intl.DateTimeFormat().resolvedOptions().timeZone;}
    isLive(){return this.period!=='date'||this.selectedDate===dateKey(Date.now(),this.zone());}
    range(){const now=Date.now(),tz=this.zone(),today=dateKey(now,tz);
      if(this.period==='date'){
        const key=/^\d{4}-\d{2}-\d{2}$/.test(this.selectedDate)&&this.selectedDate<=today?this.selectedDate:today;
        this.selectedDate=key;
        return {start:calendarMidnight(key,tz),end:Math.min(now,calendarMidnight(key,tz,1)),tz};
      }
      return {end:now,start:this.period==='today'?dayStart(now,tz):now-Number(this.period)*DAY,tz};
    }
    async load(quiet=false){
      const token=++this.request, entities=this.entities();this.error='';
      if(!entities){this.rows=[];this.start=null;this.loading=false;this.render();return;}
      if(!entities.some(x=>x.area===this.area))this.area='';
      const {start,end,tz}=this.range();this.loading=true;if(!quiet||!this.start)this.render();
      try{
        const map=new Map(), part=plan(this,quiet,start,end,tz,entities.map(e=>e.id));
        // Batches keep URLs short and avoid requesting unrelated entities.
        for(let i=0;i<entities.length;i+=40){const ids=entities.slice(i,i+40).map(x=>x.id);const params=new URLSearchParams({filter_entity_id:ids.join(','),end_time:new Date(end).toISOString()});
          const path=`history/period/${new Date(part.from).toISOString()}?${params}&minimal_response&no_attributes&significant_changes_only`;
          const response=await this._hass.callApi('GET',path);if(!Array.isArray(response))throw Error('Respuesta histórica inesperada');
          for(const arr of response){if(Array.isArray(arr)&&arr[0]?.entity_id)map.set(arr[0].entity_id,arr);}
          if(token!==this.request||!this.isConnected)return;
        }
        if(token!==this.request||!this.isConnected)return;
        if(part.old && entities.some((e,i)=>!map.has(e.id)&&part.old[i].some(x=>x.s!=='unknown')))return this.load()
        this.rows=entities.map((e,i)=>({...e,segments:stitch(part.old?.[i],segments(map.get(e.id)||[],part.from,end),start,part.from,'s')}));
        part.save(this.rows.map(r=>r.segments));this.start=start;this.end=end;this.tz=tz;
      }catch(e){if(token!==this.request)return;this.error=e?.message||'No se pudo consultar el histórico.';this.rows=[];this.start=null;}
      if(token===this.request){this.loading=false;this.render();}
    }
    fmt(ms,short=false){const span=this.end-this.start;return formatter('es-ES',{timeZone:this.tz, ...(this.period==='date'?{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}:span>2*DAY?{day:'2-digit',month:'2-digit',...(short?{}:{hour:'2-digit',minute:'2-digit'})}:{...(span>DAY&&!short?{day:'2-digit',month:'2-digit'}:{}),hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}).format(new Date(ms));}
    detailed(ms){return formatter('es-ES',{timeZone:this.tz,day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date(ms));}
    chart(rows){const span=this.end-this.start;if(span<=0)return '';const pct=t=>100*(t-this.start)/span;const ticks=Array.from({length:5},(_,i)=>this.fmt(this.start+span*i/4,true));const axis=`<div class="axis">${ticks.map(t=>`<span>${esc(t)}</span>`).join('')}</div>`;
      const timeline=rows.map(r=>`<div class="timeline-row"><div class="label" title="${esc(r.id)}"><b>${esc(r.name)}</b><small>${esc(r.area)}</small></div><div class="track" aria-label="${esc(r.name)}">${r.segments.map(x=>`<div class="seg ${x.s}" style="left:${pct(x.a)}%;width:${pct(x.b)-pct(x.a)}%" title="${esc(`${x.s==='on'?'Encendida':x.s==='off'?'Apagada':'Sin datos'} · ${this.detailed(x.a)} – ${this.detailed(x.b)} · ${durationText(x.b-x.a)}`)}"></div>`).join('')}</div><div class="time">${duration(r,'unknown')>=span?'—':esc(durationText(duration(r,'on')))}</div></div>`).join('');
      if(this.config.valves)return `<div class="legend"><span><i class="on"></i>Activa</span><span><i class="off"></i>Inactiva</span><span><i class="unknown"></i>Sin datos</span></div><div class="timeline-row"><span></span>${axis}<small>Tiempo ON</small></div>${timeline}`;
      const pulse=rows.map(r=>{
        const pos=t=>pct(t)*10, level=s=>s==='on'?8:28;
        const desc=x=>esc(`${x.s==='on'?'Encendida':x.s==='off'?'Apagada':'Sin datos'} · ${this.detailed(x.a)} – ${this.detailed(x.b)} · ${durationText(x.b-x.a)}`);
        const marks=r.segments.map((x,i)=>{
          const a=pos(x.a),b=pos(x.b),prev=r.segments[i-1];
          if(x.s==='unknown')return `<rect x="${a}" y="2" width="${b-a}" height="32" class="pulse-missing"><title>${desc(x)}</title></rect>`;
          const y=level(x.s),transition=prev&&prev.s!=='unknown'&&prev.b===x.a&&prev.s!==x.s?`<path d="M ${a} ${level(prev.s)} V ${y}" class="pulse-edge"/>`:'';
          return `${transition}<path d="M ${a} ${y} H ${b}" class="pulse-${x.s}"/><rect x="${a}" y="0" width="${b-a}" height="36" fill="transparent"><title>${desc(x)}</title></rect>`;
        }).join('');
        return `<div class="timeline-row pulse-row"><div class="label" title="${esc(r.id)}"><b>${esc(r.name)}</b><small>${esc(r.area)}</small></div><svg class="pulse-plot" viewBox="0 0 1000 36" preserveAspectRatio="none" role="img" aria-label="${esc(r.name)}: diagrama de encendido y apagado"><path d="M0 8 H1000 M0 28 H1000 M250 0 V36 M500 0 V36 M750 0 V36" class="pulse-grid"/>${marks}</svg><div class="pulse-levels"><span>ON</span><span>OFF</span></div></div>`;
      }).join('');
      const agg=aggregate(rows,this.start,this.end);const max=Math.max(1,rows.length);const xx=t=>pct(t)*10;const yy=n=>110-n/max*100;const path=agg.map((x,i)=>`${i?'L':'M'} ${xx(x.a)} ${yy(x.on)} L ${xx(x.b)} ${yy(x.on)}`).join(' ');const peak=Math.max(0,...agg.map(x=>x.on));const anyKnown=rows.some(r=>duration(r,'unknown')<span);
      const rank=[...rows].sort((a,b)=>duration(b,'on')-duration(a,'on')||a.name.localeCompare(b.name,'es'));const high=Math.max(1,...rank.map(r=>duration(r,'on')));
      return `<div class="section"><h3>Histórico de encendido</h3><div class="legend"><span><i class="on"></i>Encendida</span><span><i class="off"></i>Apagada</span><span><i class="unknown"></i>Sin datos</span></div><div class="timeline"><div class="timeline-row"><span></span>${axis}<small class="time">Tiempo ON</small></div>${timeline}</div></div>
      <div class="section"><h3>Diagrama de pulsos</h3><p class="muted">Nivel alto: encendida · nivel bajo: apagada · discontinuidad sombreada: sin datos.</p><div class="timeline"><div class="timeline-row"><span></span>${axis}<small class="time">Estado</small></div>${pulse}</div></div>
      <div class="section"><h3>Luces encendidas simultáneamente</h3><p class="muted">Recuento confirmado de luces encendidas · máximo: ${anyKnown?peak:'—'} de ${rows.length}</p><div class="count"><div class="ylabels"><span>${max}</span><span>0</span></div><div class="countbody"><svg viewBox="0 0 1000 120" preserveAspectRatio="none" role="img" aria-label="Histórico del número de luces encendidas"><path d="M0 10 H1000 M0 110 H1000" class="gridline"/>${agg.filter(x=>x.unknown>0).map(x=>`<rect x="${xx(x.a)}" y="10" width="${xx(x.b)-xx(x.a)}" height="100" class="missing"><title>${x.unknown} sin datos</title></rect>`).join('')}${anyKnown?`<path d="${path}" class="countline"/>`:''}</svg>${axis}</div></div><p class="muted">Las franjas sombreadas indican que alguna luz no tiene datos; el recuento en ellas es un mínimo confirmado.</p></div>
      <div class="section"><h3>Comparativa de tiempo encendido</h3><div class="ranking">${rank.map(r=>{const on=duration(r,'on'),unknown=duration(r,'unknown');return `<div class="rank"><div class="label"><b>${esc(r.name)}</b><small>${esc(r.area)}</small></div><div class="ranktrack"><div style="width:${100*on/high}%"></div></div><div class="time">${unknown>=span?'Sin datos':esc(durationText(on))}${unknown>0&&unknown<span?'<small>Parcial</small>':''}</div></div>`;}).join('')}</div><p class="muted">Tiempo confirmado; los intervalos sin datos no se contabilizan como apagados ni como encendidos.</p></div>`;
    }
    render(){if(!this.shadowRoot||!this.config)return;const entities=this.entities(),areas=[...new Set((entities||[]).map(e=>e.area))].sort((a,b)=>a.localeCompare(b,'es'));const rows=this.rows.filter(r=>!this.area||r.area===this.area);
      this.shadowRoot.innerHTML=`<style>
      :host{display:block;color:var(--primary-text-color);--amber:#e6a323;--off:var(--divider-color,#d2d6dc);--missing:var(--secondary-text-color,#777)}*{box-sizing:border-box}ha-card{padding:18px}h2{font-size:21px;margin:0 0 5px}h3{font-size:16px;margin:0 0 12px}.muted,small{color:var(--secondary-text-color);font-size:12px}.muted{margin:6px 0 10px}.toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:end;margin:18px 0}label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--secondary-text-color)}select,button,input[type=date]{font:inherit;padding:8px 11px;border:1px solid var(--divider-color,#aaa);border-radius:8px;background:var(--card-background-color);color:var(--primary-text-color)}input[type=date]{min-width:0;max-width:100%;color-scheme:light dark}button{cursor:pointer}button:disabled{opacity:.5;cursor:default}.section{border-top:1px solid var(--divider-color,#ccc);padding-top:16px;margin-top:18px}.legend{display:flex;flex-wrap:wrap;gap:14px;font-size:12px;margin:0 0 10px}.legend span{display:flex;gap:6px;align-items:center}.legend i{width:13px;height:10px;border-radius:2px;display:inline-block}.on{background:var(--amber)}.off{background:var(--off)}.unknown{background:repeating-linear-gradient(135deg,transparent 0 3px,var(--missing) 3px 4px);opacity:.55}.timeline-row,.rank{display:grid;grid-template-columns:minmax(85px,150px) minmax(0,1fr) 83px;gap:9px;align-items:center;margin:8px 0}.label{min-width:0;overflow-wrap:anywhere;line-height:1.2;font-size:12px}.label small,.time small{display:block;margin-top:3px}.time{text-align:right;font-size:12px;font-variant-numeric:tabular-nums}.track{height:20px;position:relative;overflow:hidden;border-radius:4px;background:var(--secondary-background-color,#eee)}.seg{position:absolute;height:100%;top:0}.axis{display:flex;justify-content:space-between;font-size:10px;color:var(--secondary-text-color);gap:2px;white-space:nowrap}.pulse-plot{display:block;width:100%;height:36px;background:var(--secondary-background-color,transparent);border-radius:4px}.pulse-grid{stroke:var(--divider-color,#bbb);stroke-width:1;stroke-dasharray:3 3;fill:none;vector-effect:non-scaling-stroke}.pulse-on,.pulse-off,.pulse-edge{fill:none;stroke-width:2;vector-effect:non-scaling-stroke}.pulse-on,.pulse-edge{stroke:var(--amber)}.pulse-off{stroke:var(--secondary-text-color,#777)}.pulse-missing{fill:var(--missing);opacity:.2}.pulse-levels{display:flex;flex-direction:column;justify-content:space-between;height:32px;font-size:10px;color:var(--secondary-text-color);text-align:left}.pulse-levels span:first-child{color:var(--amber);font-weight:600}.count{display:flex;gap:8px}.ylabels{display:flex;flex-direction:column;justify-content:space-between;padding:10px 0 20px;font-size:11px;color:var(--secondary-text-color)}.countbody{flex:1;min-width:0}.count svg{display:block;width:100%;height:130px;overflow:visible}.gridline{stroke:var(--divider-color);fill:none;stroke-width:1;vector-effect:non-scaling-stroke}.countline{stroke:var(--amber);stroke-width:2.5;fill:none;vector-effect:non-scaling-stroke}.missing{fill:var(--missing);opacity:.12}.ranktrack{height:11px;border-radius:8px;background:var(--secondary-background-color,#eee);overflow:hidden}.ranktrack div{height:100%;background:var(--amber);border-radius:8px}.error{color:var(--error-color,#b00020)}@media(max-width:550px){ha-card{padding:12px}.timeline-row,.rank{grid-template-columns:minmax(65px,92px) minmax(0,1fr) 62px;gap:6px}.axis span:nth-child(2),.axis span:nth-child(4){visibility:hidden}.label,.time{font-size:11px}}
      ${danietaVisual7}</style><ha-card>${this.config.valves?'<h2>Estados de las válvulas</h2><p class="muted">Salida eléctrica por estancia</p>':'<h2>Histórico de iluminación</h2><p class="muted">Cambios de estado registrados por Home Assistant · etiqueta Iluminación</p>'}<div class="calendar"></div><div class="toolbar"><label>Periodo<select id="period">${[['today','Hoy'],['1','Últimas 24 h'],['7','Últimos 7 días'],['30','Últimos 30 días'],['date','Día concreto']].map(([v,n])=>`<option value="${v}" ${v===this.period?'selected':''}>${n}</option>`).join('')}</select></label><label style="${this.config.valves?'display:none':''}">Estancia<select id="area"><option value="">Toda la casa</option>${areas.map(a=>`<option value="${esc(a)}" ${a===this.area?'selected':''}>${esc(a)}</option>`).join('')}</select></label><button id="refresh" ${this.loading?'disabled':''}>Actualizar</button></div>${this.loading?'<p role="status">Consultando histórico…</p>':''}${this.error?`<p class="error" role="alert">${esc(this.error)}</p>`:!entities?'<p class="muted">Esperando la lista de luces del sensor. Comprueba que se ha actualizado la configuración de sensores.</p>':!entities.length?'<p>No hay dispositivos activos con la etiqueta Iluminación.</p>':this.start&&rows.length?`<p class="muted">${rows.length} dispositivos · ${this.period==='date'?`día ${esc(this.selectedDate.split('-').reverse().join('/'))}${this.isLive()?' · hasta ahora':''}`:`datos hasta ${esc(this.fmt(this.end))}`}</p>${rows.some(r=>r.segments.some(x=>x.s!=='unknown'))?this.chart(rows):'<p>Sin datos registrados en este periodo.</p>'}`:''}</ha-card>`;
      this.shadowRoot.querySelector('#period').onchange=e=>{this.period=e.target.value;if(this.period==='date'&&!this.selectedDate)this.selectedDate=dateKey(Date.now(),this.zone());this.start=null;this.rows=[];this.load();};dayControls(this,this.period==='date'?this.selectedDate:'',key=>{
        this.selectedDate=key;this.period=key?'date':'today';
        this.start=null;this.rows=[];this.load();
      });this.shadowRoot.querySelector('#area').onchange=e=>{this.area=e.target.value;this.render();};this.shadowRoot.querySelector('#refresh').onclick=()=>this.load();
    }
  }
// Allow Lovelace to create the original Plotly and Markdown cards only on demand.
class RoomHistory extends HTMLElement {
  constructor(){
    super()
    this.attachShadow({mode:'open'}).innerHTML=`<style>
      :host{display:block}details{border-radius:var(--ha-card-border-radius,14px);background:var(--ha-card-background,var(--card-background-color));border:1px solid var(--divider-color)}
      summary{padding:16px;cursor:pointer;font-size:17px;font-weight:500;list-style-position:inside}
      summary::marker{color:var(--primary-color)}section{padding:0 6px 6px}
      button{font:inherit;padding:8px}
    ${danietaVisual7}</style><details><summary></summary><section></section></details>`
    this.box=this.shadowRoot.querySelector('details')
    this.hostNode=this.shadowRoot.querySelector('section')
    this.box.ontoggle=()=>this.sync()
    this.serial=0
  }
  getCardSize(){return this.box.open?10:1}
  setConfig(c){
    this.reset()
    this.cfg=c
    this.box.querySelector('summary').textContent=c.title
    this.box.open=!!c.expanded
    this.sync()
  }
  set hass(v){
    this.h=v
    if(document.hidden)return
    if(this.stack)this.stack.hass=v
    else this.sync()
  }
  connectedCallback(){
    this.visibility=()=>{
      clearTimeout(this.sleepTimer)
      if(document.hidden){
        // Keep short tab changes cheap. Detach without discarding the plot's data.
        this.sleepTimer=setTimeout(()=>{
          if(!document.hidden||!this.isConnected||!this.stack)return
          this.hostNode.style.minHeight=this.hostNode.offsetHeight+'px'
          this.stack.remove()
        },30000)
      }else if(this.stack){
        this.stack.hass=this.h
        if(!this.stack.isConnected)this.hostNode.replaceChildren(this.stack)
        this.hostNode.style.minHeight=''
      }else this.sync()
    }
    document.addEventListener('visibilitychange',this.visibility)
    this.visibility()
  }
  disconnectedCallback(){
    document.removeEventListener('visibilitychange',this.visibility)
    clearTimeout(this.sleepTimer)
    this.reset()
  }
  reset(){
    this.hostNode.style.minHeight=''
    this.serial++
    this.loading=false
    this.failed=false
    this.stack=null
    this.hostNode.replaceChildren()
  }
  async sync(){
    if(!this.box.open){if(this.stack||this.loading||this.failed)this.reset();return}
    if(document.hidden||!this.cfg||!this.h||!this.isConnected||this.stack||this.loading||this.failed)return
    const seq=++this.serial
    this.loading=true
    this.hostNode.textContent='Cargando histórico…'
    try {
      const helpers=await window.loadCardHelpers()
      if(seq!==this.serial||!this.box.open||document.hidden)return
      const stack=await helpers.createCardElement({type:'vertical-stack',cards:structuredClone(this.cfg.cards)})
      if(seq!==this.serial||!this.box.open||document.hidden)return
      stack.hass=this.h
      this.hostNode.replaceChildren(stack)
      this.stack=stack
    }catch(e){
      if(seq!==this.serial)return
      this.failed=true
      const retry=document.createElement('button')
      retry.textContent='No se pudo cargar. Reintentar'
      retry.onclick=()=>{this.reset();this.sync()}
      this.hostNode.replaceChildren(retry)
    }finally{if(seq===this.serial)this.loading=false}
  }
}
if(!customElements.get('danieta-room-history'))customElements.define('danieta-room-history',RoomHistory)
// Secondary plots only. Keep the instance and its zoom when scrolling back.
class NearPlot extends HTMLElement {
  constructor(){
    super()
    this.attachShadow({mode:'open'})
    this.visible=()=>{if(!document.hidden&&this.near)this.mount()}
  }
  setConfig(c){
    this.cfg=c
    this.chart=null
    this.shadowRoot.replaceChildren()
    this.style.display='block'
    this.style.minHeight=(c.layout?.height||300)+'px'
    this.failed=false; if(this.isConnected){this.stop();this.connectedCallback()}
  }
  set hass(v){this.h=v;if(this.chart)this.chart.hass=v;else this.visible()}
  getCardSize(){return Math.ceil((this.cfg?.layout?.height||300)/50)}
  getGridOptions(){return {columns:12,rows:'auto'}}
  connectedCallback(){
    if(this.chart)return
    document.addEventListener('visibilitychange',this.visible)
    if(!window.IntersectionObserver){this.near=true;this.visible();return}
    this.observer=new IntersectionObserver(([entry])=>{
      this.near=entry.isIntersecting
      this.visible()
    },{rootMargin:'100px 0px'})
    this.observer.observe(this)
  }
  stop(){this.observer?.disconnect();document.removeEventListener('visibilitychange',this.visible)}
  disconnectedCallback(){this.stop();this.near=false}
  chartConfig(cfg){return {...structuredClone(cfg),type:'custom:plotly-graph'}}
  show(plot){this.shadowRoot.replaceChildren(plot)}
  async mount(){
    if(!this.isConnected||!this.h||!this.cfg||this.chart||this.failed||this.busy)return
    this.busy=true
    const cfg=this.cfg
    this.shadowRoot.textContent='Cargando gráfica…'
    try{
      const helpers=await window.loadCardHelpers()
      const plot=await helpers.createCardElement(this.chartConfig(cfg))
      if(!this.isConnected||cfg!==this.cfg||!this.near||document.hidden)return
      plot.hass=this.h
      this.show(plot)
      this.chart=plot
      this.stop()
    }catch(e){
      this.failed=true
      const retry=document.createElement('button')
      retry.textContent='No se pudo cargar la gráfica. Reintentar'
      retry.onclick=()=>{this.failed=false;this.near=true;this.mount()}
      this.shadowRoot.replaceChildren(retry)
    }finally{this.busy=false;if(cfg!==this.cfg)this.visible()}
  }
}
if(!customElements.get('danieta-near-plot'))customElements.define('danieta-near-plot',NearPlot)
class DailyEnergy extends NearPlot {
  get energy(){return true}
  setConfig(c){
    this.days=30
    super.setConfig(c)
  }
  chartConfig(cfg){
    return {type:'statistics-graph',title:cfg.title,period:'day',stat_types:['change'],chart_type:'bar-stack',
      days_to_show:this.days,entities:cfg.entities.map(({entity,name})=>({entity,name}))}
  }
  show(plot){
    const choices=document.createElement('div')
    choices.setAttribute('role','group')
    choices.setAttribute('aria-label','Periodo de energía diaria')
    choices.style.cssText='display:flex;gap:8px;padding:8px 0'
    for(const [days,label] of [[7,'Semana'],[30,'Mes'],[365,'Año']]){
      const btn=document.createElement('button')
      btn.textContent=label
      btn.title=days+' días'
      btn.setAttribute('aria-pressed',String(days===this.days))
      btn.style.cssText='font:inherit;min-height:44px;padding:6px 15px;border-radius:20px;border:1px solid var(--divider-color);color:var(--primary-text-color);background:'+(this.days===days?'color-mix(in srgb,var(--primary-color) 20%,var(--card-background-color))':'var(--card-background-color)')
      btn.onclick=()=>{
        if(this.days===days)return
        this.days=days;this.chart=null;this.near=true
        this.mount()
      }
      choices.append(btn)
    }
    this.shadowRoot.replaceChildren(choices,plot)
  }
}
if(!customElements.get('danieta-daily-energy'))customElements.define('danieta-daily-energy',DailyEnergy)
  class DayPlot extends HTMLElement {
    constructor(){super();this.attachShadow({mode:'open'});}
    zone(){return this._hass.config.time_zone||Intl.DateTimeFormat().resolvedOptions().timeZone;}
    setConfig(config){this.config=config;this.draw();}
    set hass(value){
      this._hass=value;
      if(this.plot)this.plot.hass=value;
      if(!this.plot||this.today!==dateKey(Date.now(),this.zone()))this.draw();
    }
    connectedCallback(){this.draw();}
    getCardSize(){return this.plot?.getCardSize?.()+1||6;}
    getGridOptions(){return {columns:12,rows:'auto'};}
    draw(){
      if(!this.isConnected||!this.config||!this._hass)return;
      const tz=this.zone();
      this.today=dateKey(Date.now(),tz);
      this.shadowRoot.innerHTML='<style>:host{display:block}.calendar{padding:0 10px}ha-card{--ha-card-border-radius:18px;--ha-card-box-shadow:none}ha-card h2{font-weight:650;letter-spacing:-.02em;line-height:1.25}ha-card h3{line-height:1.35;font-weight:600}ha-card :where(input:not([type=checkbox],[type=radio],[type=range],[type=color]),select,textarea){border-radius:11px;max-width:100%;box-sizing:border-box}ha-card :where(button.primary,button[type=submit]){border-radius:12px;min-height:42px;font-weight:600}:is(button,a[href],input,select,textarea,summary,[tabindex]):focus-visible{outline:3px solid var(--primary-color,#008980);outline-offset:2px}ha-card h2{font-size:20px}ha-card .muted{line-height:1.55}ha-card :is(time,td,output){font-variant-numeric:tabular-nums}</style><div class="calendar"></div><div class="graph"></div>';
      dayControls(this,this.day,key=>{this.day=key;this.draw();});
      const cfg={...this.config,type:'custom:plotly-graph'};
      if(this.day){
        cfg.visible_range=[calendarMidnight(this.day,tz),calendarMidnight(this.day,tz,1)-1];
        cfg.refresh_interval=0;
      }
      const plot=this.plot=document.createElement('plotly-graph');
      customElements.whenDefined('plotly-graph').then(()=>{
        if(plot!==this.plot)return;
        plot.setConfig(cfg);
        plot.hass=this._hass;
        this.shadowRoot.querySelector('.graph').append(plot);
      });
    }
  }
  if(!customElements.get('danieta-day-plot'))customElements.define('danieta-day-plot',DayPlot);
  if(!customElements.get('danieta-light-history-card'))customElements.define('danieta-light-history-card',DanietaLightHistoryCard);
  window.customCards=window.customCards||[];window.customCards.push({type:'danieta-light-history-card',name:'Danieta · Histórico de iluminación',description:'Encendido, actividad y tiempo por estancia a partir del histórico real.'});
})();
