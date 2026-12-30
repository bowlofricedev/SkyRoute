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
function editor(){
 $('date').value=trip.date
 $('stops').replaceChildren()
 trip.stops.forEach((s,i)=>{
 const d=document.createElement('div'),name=document.createElement('span'),count=document.createElement('input')
 d.className='line'; name.textContent=city(s)
 Object.assign(count,{type:'number',min:1,max:31,value:s[3]})
 count.setAttribute('aria-label',city(s)+t(' días',' days'))
 count.onchange=()=>{s[3]=Math.min(32-total()+s[3]-1,Math.max(1,Math.floor(+count.value)));refresh()}
 const remove=button('×',()=>{trip.stops.splice(i,1);trip.demo=false;refresh()})
 remove.setAttribute('aria-label',t('Eliminar ','Remove ')+city(s))
 d.append(name,count,remove);$('stops').append(d)
 })
}
function labels(){
 document.documentElement.lang=en?'en':'es'
 const labels={heading:t('Tu itinerario','Your itinerary'),reset:t('Nuevo','New'),start:t('Fecha de inicio','Start date'),places:t('Destinos · días de estancia','Stops · days per stay'),find:t('Añadir ciudad','Add city'),go:t('Buscar','Search'),add:t('Ver previsión','View forecast'),edit:t('Itinerario','Itinerary'),lang:en?'ES':'EN',png:t('Descargar PNG','Download PNG'),slogan:t('Todo tu viaje de un vistazo.','Your trip at a glance.')}
 for(const [id,v] of Object.entries(labels))$(id).textContent=v
}
async function json(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(12000)})
 if(!r.ok)throw Error(r.status)
 return r.json()
}
$('query').oninput=()=>{searchId++;$('choices').replaceChildren();$('error').textContent=''}
$('search').onsubmit=async e=>{
 e.preventDefault();const id=++searchId
 $('choices').replaceChildren();$('error').textContent=t('Buscando…','Searching…')
 try{
 const {results=[]}=await json('https://geocoding-api.open-meteo.com/v1/search?count=5&language='+t('es','en')+'&name='+encodeURIComponent($('query').value.trim()))
 if(id!==searchId)return
 $('error').textContent=results.length?'':t('Sin resultados','No results')
 for(const p of results)$('choices').append(button([p.name,p.admin1,p.country].filter(Boolean).join(', '),()=>{
 if(total()>=31){$('error').textContent=t('Máximo 31 días','31 days maximum');return}
 trip.demo=false;trip.stops.push([p.name,p.latitude,p.longitude,1]);$('query').value='';$('query').oninput();refresh()
 }))
 }catch{if(id===searchId)$('error').textContent=t('No se pudo buscar. Reintenta.','Search failed. Retry.')}
}
function weather(n){
 if(n==null)return '—'
 return n===0?'☀️':n<3?'🌤️':n===3?'☁️':n<50?'🌫️':n>=95?'⛈️':(n>=71&&n<=77)||n>=85?'🌨️':'🌧️'
}
function draw(){
 $('days').replaceChildren()
 for(const r of rows){
 const d=document.createElement('div');d.className='day'
 const parts=[fmt(r.day,'weekday'),r.name,r.icon,r.rain,r.temp]
 parts.forEach((v,i)=>{const a=document.createElement('span');a.className=['','city','weather','rain','temp'][i];a.textContent=v;a.title=v;d.append(a)})
 $('days').append(d)
 }
}
async function refresh(){
 const id=++version
 labels();editor()
 let saved=true
 try{localStorage.skyroute=JSON.stringify({...trip,en})}catch{saved=false}
 $('tag').textContent=(trip.demo?t('RUTA DE EJEMPLO','SAMPLE ROUTE'):'SKYROUTE')+'  /  '+total()+t(' DÍAS',' DAYS')
 $('title').textContent=trip.demo?t('Costa Este · EE. UU.','US East Coast'):t('Mi viaje','My trip')
 $('range').textContent=total()?fmt(trip.date,'month')+' – '+fmt(shift(trip.date,total()-1),'month')+'   ·   °C':t('Añade una ciudad','Add a city')
 $('banner').style.backgroundImage=trip.demo?'':'linear-gradient(115deg,#112a59,#11689b)'
 rows=[];$('png').disabled=true
 const jobs=new Map()
 for(const s of trip.stops){
 const key=s[1]+','+s[2]
 for(let i=0;i<s[3];i++){
 const day=shift(trip.date,rows.length)
 rows.push({day,name:city(s),key,icon:'…',rain:'',temp:''})
 }
 if(!jobs.has(key))jobs.set(key,json('https://api.open-meteo.com/v1/forecast?latitude='+s[1]+'&longitude='+s[2]+'&timezone=auto&forecast_days=16&daily=weather_code,temperature_2m_min,temperature_2m_max,precipitation_probability_max').then(x=>x.daily).catch(()=>null))
 }
 draw();$('status').textContent=t('Consultando…','Loading…')
 const data=new Map(await Promise.all([...jobs].map(async ([k,p])=>[k,await p])))
 if(id!==version)return
 for(const r of rows){
 const v=data.get(r.key),i=v?.time.indexOf(r.day)??-1
 r.icon='—';r.temp='—'
 if(i<0)continue
 const deg=x=>x==null?'—':Math.round(x)+'°'
 r.icon=weather(v.weather_code[i]);r.temp=deg(v.temperature_2m_min[i])+' / '+deg(v.temperature_2m_max[i])
 const p=v.precipitation_probability_max[i];r.rain=p==null?'—':p+'%'
 }
 draw();$('png').disabled=!rows.length
 $('status').textContent=(!saved?t('Sin guardar · ','Unsaved · '):'')+([...data.values()].includes(null)?t('Faltan datos. Pulsa Ver previsión para reintentar.','Missing data. Retry with View forecast.'):rows.some(r=>r.temp==='—')?t('— Sin previsión para esa fecha','— Outside forecast dates'):t('Lluvia · mín. / máx.','Rain · low / high'))
}
$('date').onchange=e=>{if(e.target.value)trip.date=e.target.value;refresh()}
$('reset').onclick=()=>{trip={date:now,stops:[],demo:false};refresh();$('query').focus()}
$('lang').onclick=()=>{$('query').oninput();en=!en;refresh()}
$('edit').onclick=()=>$('panel').classList.toggle('open')
$('add').onclick=()=>{if(!total())return $('query').focus();$('panel').classList.remove('open');refresh();window.scrollTo(0,0)}
$('png').onclick=()=>{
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
 ;[fmt(r.day,'weekday'),r.name,r.icon,r.rain,r.temp].forEach((v,j)=>text(v,[45,212,580,687,830][j],y+79,[34,40,58,35,39][j],j===3?'#1656a1':'#102748',[154,350,95,120,225][j]))
 })
 text(t('Lluvia · mín. / máx.','Rain · low / high')+'     /     '+t('Consulta','Checked')+' '+new Date().toLocaleDateString(en?'en-GB':'es-ES'),50,c.height-94,32)
 text('SkyRoute    ·    Open-Meteo.com (CC BY 4.0)    ·    — '+t('Sin datos','No data'),50,c.height-38,28)
 const a=document.createElement('a');a.download='SkyRoute-'+trip.date+'.png';a.href=c.toDataURL();a.click()
}
refresh()
