// Run with Playwright Core and Chrome. No requests leave the browser.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')
async function test(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({viewport:{width:375,height:720}})
 p.setDefaultTimeout(5000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 let offline=false
 const daily={time:['2026-12-31','2027-01-01'],weather_code:[2,61],temperature_2m_min:[0,1],temperature_2m_max:[5,9],precipitation_probability_max:[0,75]}
 await p.route('https://**',r=>offline?r.abort():r.fulfill({json:{daily,timezone:'UTC',results:[{name:'Madrid',latitude:40,longitude:-3}]}}))
 await p.goto(pathToFileURL(resolve(__dirname,'index.html')).href)
 const ready=()=>p.waitForSelector('#update:enabled')
 await ready()
 assert.equal(await p.locator('.day').count(),7)
 assert.ok(await p.locator('.day').last().evaluate(d=>d.getBoundingClientRect().bottom<=innerHeight))
 await p.click('#edit')
 const dates=p.locator('#stops input')
 await dates.first().fill('2026-12-31')
 await ready()
 assert.match(await p.locator('.day').first().innerText(),/0%/)
 assert.match(await p.locator('#status').innerText(),/fuera/)
 await dates.nth(1).fill('2027-01-01')
 assert.equal(await dates.nth(2).inputValue(),'2027-01-02')
 await dates.nth(2).fill('2027-01-01')
 assert.equal(await dates.nth(1).inputValue(),'2026-12-31')
 await p.locator('[aria-label^="Bajar"]').first().click()
 await p.locator('[aria-label^="Cambiar"]').first().click()
 await p.fill('#query','Mad')
 await p.click('#choices button')
 await p.reload()
 await ready()
 assert.equal(await p.locator('.city').first().textContent(),'Madrid')
 await p.click('#lang')
 await ready()
 assert.match(await p.locator('#status').innerText(),/Outside/)
 offline=true
 await p.click('#update')
 await ready()
 assert.match(await p.locator('#status').innerText(),/Connection/)
 assert(await p.isDisabled('#png'))
 offline=false
 await p.click('#update')
 await ready()
 assert.deepEqual(errors,[])
 assert(!await p.isDisabled('#png'))
 console.log('OK')
 }finally{await browser.close()}
}
test()
