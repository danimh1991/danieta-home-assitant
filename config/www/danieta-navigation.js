const danietaVisual7="ha-card{--ha-card-border-radius:18px;--ha-card-box-shadow:none}ha-card h2{font-weight:650;letter-spacing:-.02em;line-height:1.25}ha-card h3{line-height:1.35;font-weight:600}ha-card :where(input:not([type=checkbox],[type=radio],[type=range],[type=color]),select,textarea){border-radius:11px;max-width:100%;box-sizing:border-box}ha-card :where(button.primary,button[type=submit]){border-radius:12px;min-height:42px;font-weight:600}:is(button,a[href],input,select,textarea,summary,[tabindex]):focus-visible{outline:3px solid var(--primary-color,#008980);outline-offset:2px}.row a{border-radius:13px;font-weight:600}.rail a[aria-current]{box-shadow:inset 0 -3px var(--primary-color)}.rail{padding:5px}.primary a{min-height:54px}.row a:focus-visible{outline-offset:-3px}.primary a ha-icon{display:grid;place-items:center;width:34px;height:34px;border-radius:11px;background:color-mix(in srgb,var(--primary-color) 12%,transparent)}.primary a{padding:8px 12px;background:var(--card-background-color)}.row a[aria-current]{background:color-mix(in srgb,var(--primary-color) 10%,var(--card-background-color));box-shadow:inset 0 -3px var(--primary-color)}.primary small{font-size:13px;font-variant-numeric:tabular-nums}@media(max-width:500px){.primary a{padding:6px;gap:6px;font-size:14px}.primary small{font-size:12px}.primary a ha-icon{width:26px;height:30px}}:host{--d-sea:color-mix(in srgb,#139995 58%,var(--primary-text-color,#162d39));--d-paper:var(--card-background-color,#fff);--d-edge:var(--divider-color,#dce5eb);--d-tint:color-mix(in srgb,#17aba0 12%,var(--d-paper));--primary-color:var(--d-sea);--ha-card-border-radius:18px;--ha-card-box-shadow:none;--ha-card-border-color:var(--d-edge);}ha-card{border-radius:18px}ha-card h2,ha-card h3{letter-spacing:-.02em}ha-card h2{font-size:20px}ha-card :is(button.primary,button[type=submit]):not(:disabled){background:#096b67;color:white;border:1px solid transparent}ha-card :is(button.primary,button[type=submit]):not(:disabled):hover{background:#064f4c}ha-card input[type=checkbox]{accent-color:#08756e}ha-card :is(.panel,.row.card,article.card){border-radius:16px}ha-card :is(summary,.muted,small){line-height:1.45}.danieta-title{position:relative;isolation:isolate;border-radius:18px;box-sizing:border-box;overflow:hidden;display:flex;align-items:center;margin:0 0 12px;padding:14px 20px;min-height:70px;color:#fff;background:linear-gradient(112deg,#103345,#136067 60%,#499a9b);font-weight:650;font-size:clamp(20px,2vw,26px);line-height:1.2;letter-spacing:-.025em}.danieta-title::after{content:\"\";position:absolute;inset:0 0 0 auto;width:min(55%,245px);z-index:-1;background:url(data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMTgwIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJ4TWF4WU1pZCBzbGljZSIgYXJpYS1oaWRkZW49InRydWUiPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImRhd24iIHgyPSIwIiB5Mj0iMSI+PHN0b3Agc3RvcC1jb2xvcj0iIzM3ODQ4ZiIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iI2ZmZTNhMiIvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPgo8cGF0aCBmaWxsPSJ1cmwoI2Rhd24pIiBkPSJNMCAwaDY0MHYxODBIMHoiLz4KPGNpcmNsZSBjeD0iNDY0IiBjeT0iODIiIHI9IjQ0IiBmaWxsPSIjZmZkZDk5Ii8+CjxwYXRoIGZpbGw9IiM2MjlkYTAiIGQ9Ik0wIDc4UTEyMCA5IDI1MCA3OFQ0ODAgMTAyTDY0MCA2MFYxODBIMCIvPgo8cGF0aCBmaWxsPSIjMzE3ODgyIiBkPSJNMCA4NFExMTAgMzUgMjMwIDk0TDMyOSAxMThIME00NjkgMTE0UTU0MSA4NiA1NzggODhMNjQwIDcwVjEzMFoiLz4KPHBhdGggZmlsbD0iIzI4ODU4YSIgZD0iTTAgMTEySDY0MFYxODBIMFoiLz4KPHBhdGggc3Ryb2tlPSIjYmNlNmNlIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgZD0iTTM5MSAxMTloOThtLTY3IDdoODZtLTc5IDloNDNtLTk3IDEzaDYzbS04OC0xOGg0MG0tNTkgMzJoOTJtMzAtMjFoNDEiLz4KPHBhdGggZmlsbD0iIzExNGY1ZCIgZD0iTTY0MCA4Nkw1OTAgMTA2IDU0NCAxMTAgNDkwIDE0MiA0NDkgMTUyIDM4NyAxODBINjQwWiIvPgo8cGF0aCBmaWxsPSIjZmZlZmQxIiBkPSJNNTUyIDExMkw1NTggNTdINTczTDU3OCAxMDdaIi8+CjxwYXRoIGZpbGw9IiNkOTZkNDgiIGQ9Ik01NTYgNzZINTc1TDU3NiA4N0g1NTVaIi8+CjxwYXRoIGZpbGw9IiMxMDNiNGMiIGQ9Ik01NTIgNTRINTc5VjYwSDU1MlpNNTU1IDUzVjM4SDU3NlY1NFpNNTUxIDM4TDU2NSAyOEw1ODAgMzhaTTU2MiAxMDhWOTZINTY5VjEwOFoiLz4KPHBhdGggZmlsbD0iI2ZmY2Q3OSIgZD0iTTU1OSA0Mkg1NzJWNTFINTU5WiIvPgo8cGF0aCBzdHJva2U9IiMxMzQ1NTMiIGZpbGw9Im5vbmUiIHN0cm9rZS13aWR0aD0iMi41IiBzdHJva2UtbGluZWNhcD0icm91bmQiIGQ9Ik0zNjUgNTJxOC0xIDEzIDYgMy05IDEyLTEwbS02MyAyNXE2IDAgOSA0IDMtNiAxMC03bTQ1LTQ0cTUgMSA3IDUgNC02IDEwLTYiLz4KPHBhdGggZmlsbD0iIzBjMzY0NSIgZD0iTTY0MCAxMDBMNjAwIDExOSA1NTcgMTI3IDUyOCAxNTAgNDU5IDE4MEg2NDBaIi8+PC9zdmc+DQo=) right center/auto 100% no-repeat;mask-image:linear-gradient(90deg,transparent,#0003 20%,black 65%)}.danieta-title > span{max-width:65%;overflow-wrap:anywhere;text-shadow:0 1px 5px #10334580}@media(max-width:680px){.danieta-title{min-height:56px;padding:12px 14px;font-size:19px;border-radius:15px}.danieta-title::after{width:44%;mask-image:linear-gradient(90deg,transparent,#0005 46%,black 78%)}}.danieta-title .trail a span{white-space:nowrap}.danieta-title .trail{margin:0 12px 0 0;flex:none}.danieta-title .trail a{background:#10334580;border:1px solid #ffffff57;color:white;font-size:13px;border-radius:22px;min-height:38px;letter-spacing:0;padding:0 12px}.danieta-title .trail ha-icon{color:white;--mdc-icon-size:18px}.danieta-title .trail a:hover{background:#103345}.danieta-title .trail a:focus-visible{outline-color:white}.row.primary a{background:var(--d-paper);border-radius:16px;box-shadow:none;border-color:var(--d-edge)}.row.primary a ha-icon{background:var(--d-tint)}.row a[aria-current],.row.primary a[aria-current]{background:var(--d-tint);border-color:var(--d-sea);box-shadow:none}.row:not(.primary) a{font-size:14px;min-height:44px}.row a:hover{border-color:var(--d-sea)}.row:not(.primary):not(.rail){display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr))}.rail{padding:1px 0 4px;gap:6px}h3{font-size:17px;letter-spacing:-.015em}@media(max-width:680px){.danieta-title .trail a{font-size:0;gap:0;min-height:40px;width:40px;padding:0;justify-content:center}.danieta-title:has(.trail){padding:8px 12px}.row:not(.primary):not(.rail){grid-template-columns:repeat(2,minmax(0,1fr))}.row:not(.primary) a{font-size:13px;gap:6px;padding:0 8px;overflow-wrap:anywhere}}";

function watchDanietaNavigationLink(card, link) {
  if(card.link===link)return;
  if(card.link && card.linkChanged){
    for(const ev of ['disconnected','ready'])card.link.removeEventListener?.(ev,card.linkChanged);
  }
  card.link=link;
  if(!link)return;
  card.linkChanged=()=>{if(card.isConnected && card.link===link)card.linkUpdate()};
  for(const ev of ['disconnected','ready'])link.addEventListener?.(ev,card.linkChanged)
}
// Danieta • navegación por tarea. No ejecuta servicios.
class DanietaNavigation extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'})}
  setConfig(config){this.cfg=config;this.key=null;if(this.h)this.draw()}
  set hass(h){this.h=h;if(this.isConnected)watchDanietaNavigationLink(this,h.connection);this.draw()}
  connectedCallback(){if(this.h){watchDanietaNavigationLink(this,this.h.connection);this.draw()}}
  disconnectedCallback(){watchDanietaNavigationLink(this,null)}
  linkUpdate(){this.draw()}
  getCardSize(){return 2}
  draw(){
    if(!this.cfg)return
    const h=this.h,mode=this.cfg.page,admin=!!h.user?.is_admin
    const summary=[h.states['sensor.casa_luces_encendidas'],h.states['sensor.casa_temperatura_media']]
    const offline=h.connection?.connected===false
    const key=JSON.stringify([offline,location.pathname,admin,h.user?.id,summary.map(x=>[x?.state,x?.attributes?.sin_confirmar])])
    if(key===this.key)return
    this.key=key
    const base='/mi-casa-yaml/',root=this.shadowRoot
    root.innerHTML=`<style>
    :host{display:block;color:var(--primary-text-color)}
    .row{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 12px}
    a{display:flex;align-items:center;gap:9px;min-height:46px;padding:0 12px;border:1px solid var(--divider-color);border-radius:16px;background:var(--card-background-color);text-decoration:none;color:inherit;font-weight:550;box-sizing:border-box}
    .primary a{flex:1;background:color-mix(in srgb,var(--primary-color) 9%,var(--card-background-color));min-width:132px}
    small{display:block;color:var(--secondary-text-color);font-weight:400}
    ha-icon{color:var(--primary-color);--mdc-icon-size:21px}
    a:hover,a:focus-visible,a[aria-current]{border-color:var(--primary-color);color:var(--primary-color)}
    h3{margin:12px 0 6px;font-size:16px;font-weight:600}
    .trail{display:flex;align-items:center;gap:12px;margin:0 0 8px;flex-wrap:wrap}
    .trail a{min-height:40px;border-radius:12px;color:var(--primary-color);font-size:14px}
    .rail{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:thin;padding:2px 0}
    .rail a{flex-shrink:0;min-height:42px;font-size:14px;border-radius:12px}
    .rail a[aria-current]{background:color-mix(in srgb,var(--primary-color) 12%,var(--card-background-color))}
    @media(max-width:600px){.rail a{font-size:13px;padding:0 10px;gap:5px}.rail ha-icon{--mdc-icon-size:17px}}
    ${danietaVisual7}</style>`

    const title=document.createElement('h2'),caption=document.createElement('span')
    title.className='danieta-title'
    caption.textContent=this.cfg.heading||({home:'Inicio',house:'Casa',stats:'Estadísticas',more:'Más'}[mode]||'Danieta')
    title.append(caption);root.append(title)
    if(mode==='legacy')return
    const group=(title,links,primary=false)=>{
      if(title){const heading=document.createElement('h3');heading.textContent=title;root.append(heading)}
      const div=document.createElement('div');div.className=primary?'row primary':'row';root.append(div)
      for(const [name,path,icon,info] of links){
        const a=document.createElement('a'),i=document.createElement('ha-icon'),text=document.createElement('span')
        a.href=path.startsWith('/')?path:base+path
        if(location.pathname===a.pathname)a.setAttribute('aria-current','page')
        i.setAttribute('icon','mdi:'+icon);text.textContent=name
        if(info){const sub=document.createElement('small');sub.textContent=info;text.append(sub)}
        a.append(i,text);div.append(a)
        a.onclick=e=>{
          if(e.button||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return
          e.preventDefault()
          if(location.pathname!==a.pathname){history.pushState({danietaFrom:location.pathname},'',a.pathname);window.dispatchEvent(new CustomEvent('location-changed'))}
        }
      }
    }
    const [light,temp]=summary
    const count=light?.state,unknown=light?.attributes?.sin_confirmar
    const quick=[['Luces','iluminacion','lightbulb-group',!/^\d+$/.test(count)||unknown==null||Number(unknown)<0?'Lectura parcial':count+' encendidas'+(Number(unknown)?' · '+unknown+' sin confirmar':'')],['Termostatos','climatizacion','thermostat',Number.isFinite(parseFloat(temp?.state))?Number(temp.state).toLocaleString('es-ES',{maximumFractionDigits:1})+' °C · media':'Sin lectura']]
    const rail=(links)=>{
      group('',links)
      const row=root.lastElementChild;row.classList.add('rail')
      const current=row.querySelector('[aria-current]')
      if(current)requestAnimationFrame(()=>{if(current.isConnected)row.scrollLeft=Math.max(0,current.offsetLeft-row.offsetLeft-30)})
    }
    const names={inicio:'Inicio',habitaciones:'Casa',estadisticas:'Estadísticas',mas:'Más',limpieza:'Limpieza','limpieza-mapas':'Mapas','limpieza-cuidados':'Cuidados',iluminacion:'Luces',climatizacion:'Termostatos',toldos:'Toldos',mandos:'Mandos',escenas:'Escenas',humedad:'Humedad',valvulas:'Válvulas','detalle-clima':'Por estancia','historico-luces':'Histórico de luces','historico-toldos':'Histórico de toldos','historico-extractor':'Extractor',consumo:'Energía',sistema:'Sistema',automatizaciones:'Automatizaciones'}
    if(this.cfg.parent){
      const from=history.state?.danietaFrom
      const prior=typeof from==='string'&&from.startsWith(base)?from.slice(base.length):''
      const source=Object.hasOwn(names,prior)&&prior!==this.cfg.here?prior:null
      const back=source||this.cfg.parent
      group('',[['Volver a '+names[back],back,'arrow-left']])
      const row=root.lastElementChild;row.className='trail';title.prepend(row)

      const link=row.firstElementChild;link.setAttribute('aria-label',link.textContent);link.title=link.textContent
      link.onclick=e=>{
        if(e.button||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return
        e.preventDefault()
        if(source&&history.length>1&&from===link.pathname&&history.state?.danietaFrom===from)history.back()
        else{history.replaceState(null,'',link.pathname);window.dispatchEvent(new CustomEvent('location-changed'))}
      }
    }
    if(offline){
      const alert=document.createElement('div')
      alert.setAttribute('role','status')
      alert.style.cssText='padding:10px 12px;border-left:3px solid var(--warning-color,#d99736);border-radius:8px;background:var(--secondary-background-color);line-height:1.45'
      alert.textContent='Sin conexión con Home Assistant. Espera a que vuelva y comprueba el estado antes de repetir una orden.'
      root.append(alert)
      for(const row of quick)row[3]='Sin actualizar'
    }
    group('',quick,true)
    const stats=[['Temperatura','estadisticas','thermometer'],['Humedad','humedad','water-percent'],['Válvulas','valvulas','valve'],['Por estancia','detalle-clima','chart-areaspline'],['Luces','historico-luces','lightbulb'],['Toldos','historico-toldos','awning'],['Extractor','historico-extractor','fan'],['Energía','consumo','lightning-bolt']]
    const home=[['Estancias','habitaciones','floor-plan'],['Toldos','toldos','awning'],['Mandos','mandos','remote'],['Limpieza','limpieza','robot-vacuum'],['Escenas','escenas','palette']]
    if(this.cfg.parent&&['lighting','covers','robot','climate','remote','house'].includes(mode))rail(home)
    if(mode==='robot')rail([['Mapas e historial','limpieza-mapas','map-clock'],['Cuidados','limpieza-cuidados','tools']])
    if(mode==='stats')group(this.cfg.parent?'Estadísticas':'',stats)
    if(mode==='home'){
      const actions=()=>group('Acciones',home.slice(1))
      if(!admin)actions()
      group('Evolución',[stats[0],stats[1],stats[4],stats[7]])
      if(admin)actions()
    }
    if(mode==='house'&&!this.cfg.parent)group('',home)
    if(mode==='more'){
      group('Organización',[['Automatizaciones','automatizaciones','calendar-clock'],['Vacaciones','/vacaciones-yaml/inicio','beach'],['Calendario','/calendar','calendar'],['Actividad','/logbook','history'],['Plano','/casa-3d-workspace/casa','floor-plan']])
      if(admin)group('Configuración',[['Admin','/danieta-admin/ajustes','cog'],['Sistema','sistema','server'],['Home Assistant','/config/dashboard','home-assistant']])
    }
    if(mode==='climate')group('Evolución',[...stats.slice(0,4),...(admin?[['Ajustes','/danieta-admin/clima','cog']]:[])])
    if(mode==='lighting')rail([['Histórico de luces',stats[4][1],'chart-line']])
    if(mode==='covers')rail([['Histórico de toldos',stats[5][1],'chart-line'],stats[6]])
  }
}
if(!customElements.get('danieta-navigation'))customElements.define('danieta-navigation',DanietaNavigation)

// Vista de consulta. No inicia acciones ni mantiene un sondeo periódico.
class DanietaAgenda extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'});this.generation=0}
  setConfig(){}
  set hass(h){
    const change=this.h?.connection!==h.connection||this.offline!==(h.connection?.connected===false)||this.v!==h.states['sensor.programador_vacaciones'];
    this.h=h;this.offline=h.connection?.connected===false;this.v=h.states['sensor.programador_vacaciones'];
    if(change&&this.isConnected)this.load();
  }
  connectedCallback(){
    this.shadowRoot.innerHTML=`<style>
      ha-card{display:block;padding:18px}header,.entry{display:flex;align-items:center;justify-content:space-between;gap:12px}
      h2{margin:0;font-size:19px}small,summary{color:var(--secondary-text-color);line-height:1.55}
      .entry{padding:11px 0;border-bottom:1px solid var(--divider-color)}.entry b{overflow-wrap:anywhere}
      .entry small{display:block}.entry time{font-weight:550;text-align:right;font-size:13px;color:var(--primary-color);min-width:76px}
      .next{border-left:3px solid var(--primary-color);padding-left:12px;background:color-mix(in srgb,var(--primary-color) 6%,transparent);padding-right:8px}
      summary,button{cursor:pointer;padding:12px 0}button{background:none;border:0;color:var(--primary-color);font-weight:bold;min-height:44px}
      p{margin:10px 0;line-height:1.5}details{margin-top:5px}
    ${danietaVisual7}</style><ha-card><header><h2>Agenda de la casa</h2><button>Actualizar</button></header><div role="status"></div><section></section></ha-card>`;
    this.shadowRoot.querySelector('button').onclick=()=>this.load();
    this.visible=()=>{if(!document.hidden)this.load()};
    document.addEventListener('visibilitychange',this.visible);
    this.load();
  }
  disconnectedCallback(){
    ++this.generation;
    document.removeEventListener('visibilitychange',this.visible);
    this.unsub?.();this.unsub=null;this.link=null;
  }
  async load(){
    if(!this.isConnected||!this.h)return;
    const token=++this.generation, root=this.shadowRoot, body=root.querySelector('section'),status=root.querySelector('[role=status]');
    if(!body)return;
    if(this.offline){body.replaceChildren();status.textContent='Sin conexión · Agenda sin actualizar';return}
    status.textContent='Consultando el programador…';
    const conn=this.h.connection;
    if(this.link!==conn){
      this.unsub?.();this.unsub=null;this.link=conn;
      if(conn?.subscribeEvents)Promise.resolve(conn.subscribeEvents(()=>{if(!document.hidden&&this.isConnected)this.load()},'programador_changed')).then(fn=>{
        if(this.link===conn&&this.isConnected)this.unsub=fn;else fn?.()
      }).catch(()=>{});
    }
    try{
      const d=await this.h.callWS({type:'programador/list'});
      if(token!==this.generation||!this.isConnected)return;
      this.paint(body,d);
      status.textContent='Actualizada a las '+new Date().toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
    }catch{
      if(token===this.generation){body.replaceChildren();status.textContent='No se ha podido consultar la agenda.'}
    }
  }
  nextClean(zone,now,start,end,r,done){
    if(!r.regular||!(r.days>0)||!r.hour||!Number.isFinite(start)||!Number.isFinite(end))return;
    const format=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
    const local=t=>Date.parse(format.format(t).replace(' ','T')+':00Z');
    const day=86400000, base=r.first_date?Date.parse(r.first_date+'T00:00:00Z'):Math.floor(local(start)/day)*day+r.days*day;
    const [h,m]=r.hour.split(':').map(Number);
    const limit=r.arrival?end-r.hours*3600000:end;
    if(r.arrival&&done['Roomba · regreso'])return;
    const step=r.days*day;
    let date=base+Math.max(0,Math.floor((local(now)-base)/step))*step;
    for(let i=0;i<4&&date<=local(limit);i++,date+=step){
      const target=date+(h*60+m)*60000;
      let due=target;
      for(let j=0;j<3;j++)due+=target-local(due);
      if(local(due-3600000)===target)due-=3600000;
      if(local(due)!==target||due<start||due<now||due>=limit)continue;
      if(r.arrival&&(Math.floor(local(limit)/day)===Math.floor(date/day)||limit-due<14400000))continue;
      if(!done['Roomba · '+new Date(date).toISOString().slice(0,10)])return due;
    }
  }
  paint(body,d){
    body.replaceChildren();
    const zone=this.h.config?.time_zone||'Europe/Madrid', now=Date.now();
    const fmt=new Intl.DateTimeFormat('es-ES',{timeZone:zone,day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
    const v=d.vacation||{}, c=v.config||{}, r=c.roomba||{}, start=Date.parse(c.start),end=Date.parse(c.end);
    const rows=[],paused=[],active=['preparing','active','returning'].includes(v.phase);
    const add=(when,title,note)=>{if(Number.isFinite(when)&&when>=now)rows.push({when,title,note})};
    const el=(parent,tag,text)=>{const a=document.createElement(tag);a.textContent=text;parent.append(a);return a};
    const row=(parent,name,note,when)=>{
      const box=el(parent,'div','');box.className='entry';
      const desc=el(box,'div','');el(desc,'b',name);el(desc,'small',note);
      if(when)el(box,'time',fmt.format(when));
      return box;
    };
    if(active||v.phase==='scheduled'){
      add(start,'Inicio de Vacaciones','Se aplicará el plan del viaje');
      add(end,'Regreso','Revisión y restauración según el plan');
      const pre=Date.parse(this.v?.attributes?.preparacion);
      if(pre<end)add(pre,'Preparar el clima','Antes del regreso');
      if(r.arrival&&!v.done?.['Roomba · regreso'])add(end-r.hours*3600000,'Roomba · regreso','Limpieza prevista por Vacaciones');
      add(this.nextClean(zone,now,start,end,r,v.done||{}),'Roomba · limpieza prevista','Sujeta a disponibilidad y pausa de horarios habituales');
      if(active){
        const info=['Vacaciones en curso'];
        if(c.climate)info.push('clima gestionado por el viaje');
        if(r.pause)info.push('horarios habituales de Roomba en pausa');
        if(r.regular)info.push('limpieza cada '+r.days+(r.days===1?' día':' días')+' a las '+r.hour);
        el(body,'p',info.join(' · '));
      }
    }
    for(const a of d.automations||[]){
      if(a.running)row(body,a.name,'En ejecución');
      if(!a.enabled)continue;
      const at=Date.parse(a.next_run);
      const trip=Number.isFinite(at)&&start<=at&&at<end&&(active||v.phase==='scheduled');
      const blocked=trip&&(a.scope==='normal'||c.suspended?.includes(a.id)||c.categories?.includes(a.category));
      if(blocked||(!trip&&a.scope==='vacation')||(!Number.isFinite(at)&&a.vacation_block)){
        paused.push([a.name,blocked?'Pausa por Vacaciones':a.vacation_block||'Solo durante el viaje',Number.isFinite(at)&&at>=now?at:null]);continue;
      }
      const fixed=trip&&(a.actions||[]).some(x=>(x.target?.entity_ids||[]).some(id=>c.devices?.some(dev=>dev.mode==='maintain'&&dev.entity===id)));
      const climate=trip&&c.climate&&(a.actions||[]).some(x=>x.type==='climate');
      add(at,a.name,fixed?'Hay destinos reservados por el viaje':climate?'Revisar prioridad del clima en Vacaciones':a.category||'Programador');
    }
    rows.sort((a,b)=>a.when-b.when);
    if(!rows.length)el(body,'p','Sin próximas acciones con hora confirmada.');
    for(const [i,x] of rows.entries()){
      const box=row(body,x.title,x.note,x.when);
      if(!i)box.classList.add('next');
    }
    if(paused.length){
      const list=el(body,'details','');el(list,'summary',paused.length+' en pausa · Ver motivos');
      for(const args of paused)row(list,...args);
    }
    el(body,'small','Horarios previstos de Danieta. El estado de la casa puede cambiar la ejecución.');
  }
}
if(!customElements.get('danieta-agenda'))customElements.define('danieta-agenda',DanietaAgenda);
