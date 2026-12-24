// Build the production client first. Exercise real saves and the new menu
// through the same bindings used for keyboard, pointer and gamepad input.
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {world} from '../src/world/world-registry.js'
import {provinces} from '../src/registration.js'
import {garage,starter} from '../src/vehicles.js'

const server=await preview({base:'./',preview:{host:'127.0.0.1',port:4186}})
const url=server.resolvedUrls.local[0]+'?diagnostics=1'
const dir=process.env.OUTPUT??'temp/garage'
await mkdir(dir,{recursive:true})
const args=process.env.SWIFT?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]
const browser=await chromium.launch({executablePath:process.env.CHROME,args})
const page=await browser.newPage({viewport:{width:1280,height:720}})
page.setDefaultTimeout(180000)
const errors=[]
page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|WebGL: INVALID/.test(m.text()))errors.push(m.text())})
page.on('pageerror',e=>errors.push(String(e)))
const snap=async name=>{
  await page.evaluate(()=>{
    game.draw(state,state.time,app.menu.page?app.menu.orbit:null,true)
    if(!app.menu.page)app.hud.update(state,performance.now(),0)
    if(game.r.getContext().getError())throw Error('WebGL error in '+app.menu.page)
  })
  await page.screenshot({path:dir+'/'+name+'.jpg',quality:95})
  console.log(name)
}
const ready=async()=>{
  await page.waitForFunction(()=>window.ready&&document.getElementById('load').hidden,null,{timeout:150000})
  // Freeze the simulation between deterministic screenshots on software GL.
  await page.evaluate(()=>app.saving=true)
}
const info=()=>page.evaluate(()=>[state.vehicleId,game.car.params.registrationMap.value.name,!!game.car.frontPlate?.visible])
try{
  await page.addInitScript(key=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({vehicle:'retired',car:0,province:'invalid'}))
  },world.key+'-1')
  await page.goto(url)
  await ready()
  assert.deepEqual(await info(),[starter,'AB',false])
  await snap('day')
  await page.keyboard.press('Escape')
  await page.click('[data-action=garage]')
  await snap('garage')
  await page.click('[data-action=workshop]')
  await page.focus('[data-action=province]')
  for(const p of provinces){
    if(p.code!=='AB')await page.keyboard.press('ArrowRight')
    assert.deepEqual(await info(),[starter,p.code,p.front])
    assert.ok((await page.textContent('[data-action=province]')).includes(p.name))
    if(p.code==='NL')await snap('design')
  }
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  assert.deepEqual(await info(),[starter,'BC',true])
  await page.click('[data-action=frontPlate]')
  assert.deepEqual(await info(),[starter,'BC',false])
  await page.keyboard.press('Escape')
  for(const i of [0,1,2,3,4,5]){
    await page.click('[data-action=car-'+i+']')
    await page.waitForFunction(i=>state.vehicleId===i&&!app.menu.busy,i)
    assert.equal(await page.evaluate(()=>game.car.data.label),garage[i].name)
  }
  console.log('Before reload',await page.evaluate(key=>JSON.parse(localStorage.getItem(key))?.vehicle,world.key+'-1'))
  await page.reload()
  await ready()
  assert.deepEqual(await info(),[5,'BC',false])
  console.log('Saved registration, front override and car survived reload')
  await page.evaluate(()=>{
    app.prefs.sky=3
    app.applyPrefs()
    app.hud.root.hidden=false
  })
  await snap('night')
  for(const [width,height] of [[390,844],[844,390],[1024,576],[768,1024]]){
    await page.setViewportSize({width,height})
    await page.evaluate(()=>app.menu.show('garage',2))
    await snap('garage-'+width)
    await page.evaluate(()=>{app.menu.show('workshop',4);app.menu.act('province',3)})
    await snap('design-'+width)
    const overset=await page.evaluate(()=>[...document.querySelectorAll('.row')].filter(b=>b.scrollWidth>b.clientWidth+2).map(b=>b.dataset.action))
    assert.deepEqual(overset,[])
  }
  assert.deepEqual(errors,[])
  console.log('All ten regions, three car switches, default fallback and layout checks passed')
}finally{
  if(errors.length)console.error(errors.slice(0,3))
  await browser.close()
  await server.close()
}
