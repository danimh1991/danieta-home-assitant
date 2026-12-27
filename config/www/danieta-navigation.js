// Danieta • navegación por tarea. No ejecuta servicios.
class DanietaNavigation extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'})}
  setConfig(config){this.cfg=config;this.key=null;if(this.h)this.draw()}
  set hass(h){this.h=h;this.draw()}
  getCardSize(){return 2}
  draw(){
    if(!this.cfg)return
    const h=this.h,mode=this.cfg.page,admin=!!h.user?.is_admin
    const summary=[h.states['sensor.casa_luces_encendidas'],h.states['sensor.casa_temperatura_media']]
    const key=JSON.stringify([location.pathname,admin,h.user?.id,summary.map(x=>[x?.state,x?.attributes?.sin_confirmar])])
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
    </style>`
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
      const row=root.lastElementChild;row.className='trail'

      const link=row.firstElementChild
      link.onclick=e=>{
        if(e.button||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return
        e.preventDefault()
        if(source&&history.length>1&&from===link.pathname&&history.state?.danietaFrom===from)history.back()
        else{history.replaceState(null,'',link.pathname);window.dispatchEvent(new CustomEvent('location-changed'))}
      }
    }
    group('',quick,true)
    const stats=[['Temperatura','estadisticas','thermometer'],['Humedad','humedad','water-percent'],['Válvulas','valvulas','valve'],['Por estancia','detalle-clima','chart-areaspline'],['Luces','historico-luces','lightbulb'],['Toldos','historico-toldos','awning'],['Extractor','historico-extractor','fan'],['Energía','consumo','lightning-bolt']]
    const home=[['Estancias','habitaciones','floor-plan'],['Toldos','toldos','awning'],['Mandos','mandos','remote'],['Limpieza','limpieza','robot-vacuum'],['Escenas','escenas','palette']]
    if(this.cfg.parent&&['lighting','covers','robot','climate','remote','house'].includes(mode))rail(home)
    if(mode==='robot')rail([['Mapas e historial','limpieza-mapas','map-clock'],['Cuidados','limpieza-cuidados','tools']])
    if(mode==='stats')group('Estadísticas',stats)
    if(mode==='home'){
      const actions=()=>group('Acciones',home.slice(1))
      if(!admin)actions()
      group('Evolución',[stats[0],stats[1],stats[4],stats[7]])
      if(admin)actions()
    }
    if(mode==='house'&&!this.cfg.parent)group('Casa',home)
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
