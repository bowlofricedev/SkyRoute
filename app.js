const $=id=>document.getElementById(id)
const today=new Date()
const iso=d=>d.toISOString().slice(0,10)
const now=iso(new Date(+today-today.getTimezoneOffset()*60000))
const shift=(day,n)=>iso(new Date(Date.parse(day)+86400000*n))
let trip={date:now,stops:[['Nueva York',40.71,-74,3],['Filadelfia',39.95,-75.16,2],['Washington',38.9,-77.04,2]],demo:true}
try{trip=JSON.parse(localStorage.skyroute||'null')||trip}catch{}
let en=trip.en||false, rows=[], version=0,searchId=0
const t=(a,b)=>en?b:a
const city=s=>en&&trip.demo?({'Nueva York':'New York',Filadelfia:'Philadelphia'}[s[0]]||s[0]):s[0]
const fmt=(day,mode)=>new Date(day+'T12:00Z').toLocaleDateString(en?'en-GB':'es-ES',{timeZone:'UTC',day:'numeric',[mode]:'short'}).replace('.','')
const total=()=>trip.stops.reduce((a,s)=>a+s[3],0)
function button(text,action){
 const b=document.createElement('button');b.textContent=text;b.className='flat';b.onclick=action;return b
}
let editing=-1,timer,updated,cache=new Map()
function el(tag,txt='',cls=''){
 const e=document.createElement(tag);e.textContent=txt;e.className=cls;return e
}
function change(){
 editing=-1;clearSearch();trip.demo=false;refresh()
}
function dateInput(name,value,min,max,apply){
 const label=el('label',name),input=el('input')
 Object.assign(input,{type:'date',value,min,max})
 input.onchange=()=>{
 if(!input.value||!input.validity.valid){
 input.value=value;$('warning').textContent=t('Fecha fuera de rango. Máximo 31 días.','Invalid date. Maximum 31 days.');return
 }
 apply(input.value);change()
 }
 label.append(input);return label
}
const paths={
 '↑':'M12 19V5m-6 6 6-6 6 6',
 '↓':'M12 5v14m-6-6 6 6 6-6',
 '✎':'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',
 '×':'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15M10 10v7m4-7v7',
 moon:'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1 1m14 14 1 1M4 20l1-1M19 5l1-1',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
 refresh:'M20 11a8 8 0 1 0-2 6M20 4v7h-7',
 drop:'M12 2Q5 11 5 15a7 7 0 1 0 14 0q0-4-7-13Z',
 more:'M6 9l6 6 6-6'
}
function glyph(key){
 const node=el('span','','glyph')
 node.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>'
 return node
}
let dark=matchMedia('(prefers-color-scheme: dark)').matches
try{if(localStorage.skytheme)dark=localStorage.skytheme==='dark'}catch{}
function theme(){
 document.documentElement.dataset.theme=dark?'dark':'light'
 $('theme').replaceChildren(glyph(dark?'sun':'moon'))
 $('theme').setAttribute('aria-label',dark?t('Modo claro','Light mode'):t('Modo oscuro','Dark mode'))
}
$('theme').onclick=()=>{
 dark=!dark;theme()
 try{localStorage.skytheme=dark?'dark':'light'}catch{}
}
$('rename').onclick=()=>{
 $('custom').value=trip.name||''
 $('custom').placeholder=$('title').textContent
 $('naming').showModal()
}
$('nameform').onsubmit=e=>{
 e.preventDefault();trip.name=$('custom').value.trim();$('naming').close();refresh()
}
$('close').onclick=()=>$('naming').close()
$('cancel').onclick=()=>{editing=-1;clearSearch();labels()}
function editor(){
 $('warning').textContent=''
 $('stops').replaceChildren()
 let day=trip.date
 const first=()=>dateInput(t('Desde','From'),trip.date,'1900-01-01','9999-11-30',v=>trip.date=v)
 if(!total())$('stops').append(first())
 trip.stops.forEach((s,i)=>{
 const start=day,end=shift(start,s[3]-1)
 const wrap=el('div'),line=el('div','','line'),dates=el('div','','line')
 const name=el('span',city(s)+' · '+s[3]+' d')
 line.append(el('b',i+1,'number'),name)
 function action(icon,title,fn,disabled=false){
 const b=button("",fn);b.append(glyph(icon));b.title=title;b.setAttribute('aria-label',title+' '+city(s));b.disabled=disabled;line.append(b)
 }
 function move(j){trip.stops.splice(j,0,...trip.stops.splice(i,1));change()}
 action('↑',t('Subir','Move up'),()=>move(i-1),!i)
 action('↓',t('Bajar','Move down'),()=>move(i+1),i===trip.stops.length-1)
 action('✎',t('Cambiar ciudad','Replace city'),()=>{clearSearch();editing=i;labels();$('query').focus()})
 action('×',t('Eliminar','Remove'),()=>{trip.stops.splice(i,1);change()})
 const diff=(a,b)=>(Date.parse(a)-Date.parse(b))/86400000
 // A shared boundary adjusts both adjacent stays, preserving their combined length.
 dates.append(i===0?first():dateInput(t('Desde','From'),start,shift(start,1-trip.stops[i-1][3]),end,v=>{
 const delta=diff(v,start);trip.stops[i-1][3]+=delta;s[3]-=delta
 }),dateInput(t('Hasta','Through'),end,start,shift(end,31-total()),v=>s[3]=diff(v,start)+1))
 wrap.append(line,dates);$('stops').append(wrap);day=shift(end,1)
 })
}
function labels(){
 document.documentElement.lang=en?'en':'es'
 theme()
 $('rename').replaceChildren(glyph('✎'))
 $('rename').setAttribute('aria-label',t('Cambiar nombre del viaje','Rename trip'))
 $('cancel').hidden=editing<0
 const labels={namelabel:t('Nombre del viaje','Trip name'),close:t('Cancelar','Cancel'),save:t('Guardar','Save'),cancel:t('Cancelar cambio','Cancel change'),heading:t('Tu itinerario','Your itinerary'),reset:t('Nuevo','New'),find:editing<0?t('Añadir ciudad','Add city'):t('Sustituir ','Replace ')+city(trip.stops[editing]),go:t('Buscar','Search'),add:t('Ver previsión','View forecast'),edit:t('Itinerario','Itinerary'),lang:en?'ES':'EN',update:t('Actualizar','Refresh'),png:t('Descargar PNG','Download PNG'),slogan:t('Todo tu viaje de un vistazo.','Your trip at a glance.')}
 for(const [id,v] of Object.entries(labels))$(id).textContent=v
 $('png').prepend(glyph('download'))
 $('update').prepend(glyph('refresh'))
 $('columns').replaceChildren(...t(['Día','Destino','','Lluvia','Mín.','Máx.',''],['Day','Stop','','Rain','Low','High','']).map(x=>el('span',x)))
}
async function json(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(12000)})
 if(!r.ok)throw Error(r.status)
 return r.json()
}
function clearSearch(){
 clearTimeout(timer);searchId++;$('query').value='';$('choices').replaceChildren();$('error').textContent=''
}
$('query').onkeydown=e=>{if(e.key==='Escape'){editing=-1;clearSearch();labels()}}
$('query').oninput=()=>{
 clearTimeout(timer);searchId++;$('choices').replaceChildren();$('error').textContent=''
 if($('query').value.trim().length>=2)timer=setTimeout(search,300)
}
$('search').onsubmit=e=>{e.preventDefault();clearTimeout(timer);search()}
async function search(){
 const id=++searchId
 $('choices').replaceChildren();$('error').textContent=t('Buscando…','Searching…')
 try{
 const {results=[]}=await json('https://geocoding-api.open-meteo.com/v1/search?count=5&language='+t('es','en')+'&name='+encodeURIComponent($('query').value.trim()))
 if(id!==searchId)return
 $('error').textContent=results.length?'':t('Sin resultados','No results')
 for(const p of results)$('choices').append(button([p.name,p.admin1,p.country].filter(Boolean).join(', '),()=>{
 if(editing<0&&total()>=31){$('error').textContent=t('Máximo 31 días','31 days maximum');return}
 const stop=[p.name,p.latitude,p.longitude,1]
 if(editing>=0){stop[3]=trip.stops[editing][3];trip.stops[editing]=stop}
 else trip.stops.push(stop)
 change()
 }))
 }catch{if(id===searchId)$('error').textContent=t('No se pudo buscar. Reintenta.','Search failed. Retry.')}
}
function icon(code,night=false){
 if(code==null)return ''
 const snow=(code>=71&&code<=77)||code===85||code===86
 const label=code<2?t('Despejado','Clear'):code<4?t('Nubes','Clouds'):code<50?t('Niebla','Fog'):snow?t('Nieve','Snow'):code>=95?t('Tormenta','Storm'):t('Lluvia','Rain')
 let shapes=''
 if(code<3)shapes=night?'<path fill="#5368c6" d="M22 4A10 10 0 1 0 32 17Q18 19 22 4"/>':'<g stroke="#ed9100" stroke-width="2.3" stroke-linecap="round"><circle fill="#ffc344" cx="21" cy="16" r="7"/><path d="M21 3v2m0 22v2M8 16h2m22 0h2M12 7l1 1m16 16 1 1M12 25l1-1M29 8l1-1"/></g>'
 if(code>=2)shapes+='<path fill="#a2c4e6" stroke="#4778a8" stroke-width="1.5" d="M10 23a6 6 0 0 1 0-12 9 9 0 0 1 17 2 5 5 0 1 1 0 10Z"/>'
 if(code>=45)shapes+=code>=95?'<path fill="#d87900" d="M18 19h6l-4 6h5L13 36l3-8h-4Z"/>':'<path stroke="#177ccc" stroke-width="2.5" stroke-linecap="round" d="'+(code<50?'M8 27h20M12 32h12':snow?'M10 29h1m6 3h1m6-4h1':'M12 27l-2 4m9-4-2 5m9-5-2 4')+'"/>'
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 38 36" role="img" aria-label="'+label+'">'+shapes+'</svg>'
}
const unit=(v,u='°')=>v==null?'—':Math.round(v)+u
function detail(r){
 const box=el('div','','detail')
 if(!r.data){box.textContent=r.reason;return box}
 const {daily:d,hourly:h,timezone}=r.data,i=r.index
 const time=s=>s?.slice(11,16)||'—'
 box.append(el('b',r.name+' · '+timezone),el('div',t('Amanecer ','Sunrise ')+time(d.sunrise?.[i])+' · '+t('Atardecer ','Sunset ')+time(d.sunset?.[i])+' · UV '+unit(d.uv_index_max?.[i],'')))
 box.append(el('small',t('Hora local · Temperatura / sensación · Humedad · Viento','Local time · Temp / feels like · Humidity · Wind')))
 const hours=el('div','','hours');hours.tabIndex=0
 h?.time.forEach((v,j)=>{
 if(!v.startsWith(r.day))return
 const item=el('div'),image=el('span')
 image.innerHTML=icon(h.weather_code[j],h.is_day[j]===0)
 item.append(el('b',time(v)),image,el('div',unit(h.temperature_2m[j])+' / '+unit(h.apparent_temperature[j])),el('div',unit(h.relative_humidity_2m[j],'%')),el('small',unit(h.wind_speed_10m[j],' km/h')))
 hours.append(item)
 })
 box.append(hours.children.length?hours:el('p',t('Sin datos horarios','No hourly data')))
 return box
}
function draw(){
 $('days').replaceChildren()
 for(const r of rows){
 const d=el('button','','day grid')
 const image=el('span','','weather');image.innerHTML=r.icon||'—'
 const arrow=glyph('more'),name=el('span',r.name,'city')
 name.title=r.name
 const rain=el('span',r.rain,'rain')
 if(r.rain.endsWith('%'))rain.prepend(glyph('drop'))
 const date=el('span',fmt(r.day,'weekday'),'weekday')
 d.append(date,name,image,rain,el('span',r.low,'low'),el('b',r.high),arrow)
 d.disabled=!r.reason&&!r.data
 d.setAttribute('aria-expanded','false')
 d.onclick=()=>{
 const open=d.getAttribute('aria-expanded')==='true'
 if(open)d.nextElementSibling.remove();else d.after(detail(r))
 d.setAttribute('aria-expanded',String(!open))
 }
 $('days').append(d)
 }
}
const fields='&daily=weather_code,temperature_2m_min,temperature_2m_max,precipitation_probability_max,sunrise,sunset,uv_index_max&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day'
async function forecast(s,key,force){
 const old=cache.get(key)
 if(!force&&old&&Date.now()-old.at<300000)return old
 try{
 const data=await json('https://api.open-meteo.com/v1/forecast?latitude='+s[1]+'&longitude='+s[2]+'&timezone=auto&forecast_days=16'+fields)
 if(!Array.isArray(data.daily?.time))throw Error()
 const entry={data,at:Date.now()};cache.set(key,entry);return entry
 }catch{return null}
}
async function refresh(force=false){
 const id=++version
 labels();editor()
 let saved=true
 try{localStorage.skyroute=JSON.stringify({...trip,en})}catch{saved=false}
 $('tag').textContent=(trip.demo?t('RUTA DE EJEMPLO','SAMPLE ROUTE'):'SKYROUTE')+'  /  '+total()+(total()===1?t(' DÍA',' DAY'):t(' DÍAS',' DAYS'))
 $('title').textContent=trip.demo?t('Costa Este · EE. UU.','US East Coast'):t('Mi viaje','My trip')
 if(trip.name)$('title').textContent=trip.name
 $('title').title=$('title').textContent
 $('range').textContent=total()?fmt(trip.date,'month')+' – '+fmt(shift(trip.date,total()-1),'month')+'   ·   °C':t('Añade una ciudad','Add a city')
 $('banner').classList.toggle('custom',!trip.demo)
 rows=[];$('png').disabled=true;$('update').disabled=true
 const jobs=new Map()
 for(const s of trip.stops){
 const key=s[1]+','+s[2]
 for(let i=0;i<s[3];i++)rows.push({day:shift(trip.date,rows.length),name:city(s),key,rain:'…',low:'…',high:'…'})
 if(!jobs.has(key))jobs.set(key,forecast(s,key,force))
 }
 draw();$('status').textContent=t('Consultando…','Loading…')
 const data=new Map(await Promise.all([...jobs].map(async ([k,p])=>[k,await p])))
 if(id!==version)return
 const errors=new Set()
 const times=[]
 for(const r of rows){
 const entry=data.get(r.key),v=entry?.data.daily,i=v?.time.indexOf(r.day)??-1
 if(entry)times.push(entry.at)
 if(i<0){
 r.reason=entry?t('Fecha fuera de previsión','Outside forecast dates'):t('Error de conexión. Reintenta.','Connection failed. Retry.')
 errors.add(r.reason);r.rain=r.low=r.high='—';continue
 }
 r.data=entry.data;r.index=i;r.icon=icon(v.weather_code[i])
 r.low=unit(v.temperature_2m_min[i]);r.high=unit(v.temperature_2m_max[i])
 r.rain=unit(v.precipitation_probability_max[i],'%')
 }
 draw();$('png').disabled=!rows.some(r=>r.data);$('update').disabled=!rows.length
 updated=times.length?new Date(Math.min(...times)).toLocaleString(en?'en-GB':'es-ES',{dateStyle:'short',timeStyle:'short'}):''
 $('status').textContent=[!saved&&t('Sin guardar','Unsaved'),...errors,updated&&t('Actualizado ','Updated ')+updated].filter(Boolean).join(' · ')
}
$('update').onclick=()=>refresh(true)
$('reset').onclick=()=>{
 if(!trip.demo&&total()&&!confirm(t('¿Borrar la ruta actual?','Clear current route?')))return
 trip={date:now,stops:[],demo:false};change();$('query').focus()
}
$('lang').onclick=()=>{clearSearch();en=!en;refresh()}
$('edit').onclick=()=>$('panel').classList.toggle('open')
$('add').onclick=()=>{if(!total())return $('query').focus();$('panel').classList.remove('open');refresh();window.scrollTo(0,0)}
$('png').onclick=async()=>{
 const id=version
 const icons=await Promise.all(rows.map(async r=>{
 if(!r.icon)return null
 const img=new Image()
 img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(r.icon.replace('<svg ','<svg width="90" height="86" '))
 await img.decode();return img
 }))
 if(id!==version)return

 const c=document.createElement('canvas');c.width=1080;c.height=420+rows.length*128
 const x=c.getContext('2d')
 const fill=(color,y,h)=>{x.fillStyle=color;x.fillRect(0,y,1080,h)}
 function text(v,left,y,size,color='#102748',width=980){x.fillStyle=color;x.font='600 '+size+'px Segoe UI, sans-serif';x.fillText(v,left,y,width)}
 fill('white',0,c.height);fill('#123572',0,260)
 text('SkyRoute    /    '+$('tag').textContent,54,68,34,'#a9ddff')
 text($('title').textContent,54,151,64,'white')
 text($('range').textContent,54,219,38,'white')
 rows.forEach((r,i)=>{
 const y=260+i*128
 if(i%2===0)fill('#edf5ff',y,128)
 if(icons[i])x.drawImage(icons[i],580,y+21)
 ;[fmt(r.day,'weekday'),r.name,'',r.rain,r.low+' / '+r.high].forEach((v,j)=>text(v,[45,212,580,687,830][j],y+79,[34,40,58,35,39][j],j===3?'#1656a1':'#102748',[154,350,95,120,225][j]))
 })
 text(t('Lluvia · mín. / máx.','Rain · low / high')+'     /     '+t('Consulta','Checked')+' '+updated,50,c.height-94,32)
 text('SkyRoute    ·    Open-Meteo.com (CC BY 4.0)    ·    — '+t('Sin datos','No data'),50,c.height-38,28)
 const a=document.createElement('a');a.download='SkyRoute-'+trip.date+'.png';a.href=c.toDataURL();a.click()
}
refresh()
