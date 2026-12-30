const assert=require('node:assert')
const els={},localStorage={}
let clicked=false
const element=()=>({style:{},append(){},replaceChildren(){},setAttribute(){},getContext:()=>({fillText(){},fillRect(){}}),toDataURL:()=>'',click(){clicked=true}})
const document={documentElement:{},getElementById:id=>els[id]??=element(),createElement:element}
let fetch=async()=>({ok:true,json:async()=>({daily:{time:Array.from({length:7},(_,i)=>new Date(Date.now()+86400000*i-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)),weather_code:Array(7).fill(0),temperature_2m_min:[10],temperature_2m_max:[25],precipitation_probability_max:[0]}})})
eval(require('fs').readFileSync('app.js','utf8')+`
;(async()=>{
await refresh()
assert.equal(rows.length,7)
assert.equal(rows[3].name,'Filadelfia')
assert.equal(rows[6].day,shift(now,6))
assert.equal(rows[0].rain,'0%')
$('png').onclick()
assert(clicked)
fetch=async()=>{throw Error()}
await refresh()
assert.equal(rows[0].temp,'—')
assert.equal(shift('2026-12-31',1),'2027-01-01')
console.log('OK')
})()`)

