// Exercise real decode failures on the local Pages build and inspect the
// same game, controls and WebGL output as a production player.
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const output=process.env.OUTPUT||'temp/alta'
const live=process.env.LIVE==='1'
const server=live?null:await preview({preview:{host:'127.0.0.1',port:0}})
const url=live?'https://alex-unnippillil.github.io/rockycar/':server.resolvedUrls.local[0]
const args=process.env.SWIFT?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']:[]
const proxy=live&&process.env.LIVE_PROXY?{server:process.env.LIVE_PROXY}:undefined
const browser=await chromium.launch({executablePath:process.env.CHROME,args,proxy})
try{
  await mkdir(output,{recursive:true})
  const page=await browser.newPage({viewport:{width:1152,height:648}})
  const errors=[],recovered=new Set(),broken=new Set()
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  if(!live)await page.route('**/*',route=>{
    const u=new URL(route.request().url())
    const target=u.pathname.includes('/models/set-start-')?'model':u.pathname.endsWith('/surface/fields.png')?'image':null
    if(target){
      if(!u.searchParams.has('retry')){
        broken.add(target)
        return route.fulfill({contentType:target==='model'?'application/octet-stream':'image/png',body:'Incomplete'})
      }
      recovered.add(target)
    }
    return route.continue()
  })
  await page.goto(url+'?test=1&hud=1',{timeout:90000})
  await page.waitForFunction(()=>window.ready||document.getElementById('load').classList.contains('error'),null,{timeout:300000})
  assert.deepEqual(errors,[])
  assert.ok(await page.evaluate(()=>window.ready),await page.locator('#loadMessage').textContent())
  if(!live){
    assert.deepEqual(broken,new Set(['model','image']))
    assert.deepEqual(recovered,broken)
    console.log('Recovered corrupt starter pack and texture without a page reload')
  }
  const result=await page.evaluate(async()=>{
    Object.assign(app.prefs,{quality:3,dynamic:false,traffic:true,weather:1,camera:0})
    app.applyPrefs()
    await game.changeCar(5)
    state.select(5)
    state.weather=game.rig.weather
    state.reset(100)
    state.started=state.trafficEnabled=state.goalsEnabled=true
    state.vel=25;state.gear=3
    const t=state.nearby.find(t=>t.sign===1)
    t.speed=19;t.d=state.d+28;state.l=t.l
    const hints=[]
    for(let j=0;j<2;j++){
      for(let i=0;i<72;i++)state.draft.advance(state,{brake:0,hand:0},1/120)
      app.hud.nextMap=0
      app.hud.update(state,performance.now(),0)
      const meter=document.querySelector('#draft')
      if(meter.hidden)throw Error('Missing slipstream meter')
      hints.push(meter.textContent)
    }
    state.reset(100)
    app.menu.show('garage',5)
    const title=document.querySelector('.specTitle')
    const name=title.querySelector('strong').textContent
    const dies=title.querySelectorAll('.alta polygon').length
    app.menu.show('photo')
    for(let i=0;i<4;i++)await app.menu.act('front')
    const orbit=app.menu.orbit
    if(!orbit.badge||!app.menu.root.textContent.includes('ALTA emblem'))throw Error('Missing emblem camera')
    game.rig.style='afternoon';game.camIndex=0;game.force=true
    game.draw(state,0,orbit,true)
    const gl=game.r.getContext()
    if(gl.isContextLost()||gl.getError()||!game.r.info.render.calls)throw Error('Invalid emblem frame')
    return {name,dies,hints,data:game.r.domElement.toDataURL('image/webp',.965)}
  })
  assert.equal(result.name,'Alta Talon XR')
  assert.equal(result.dies,3)
  assert.match(result.hints[0],/Slipstream/)
  assert.match(result.hints[1],/Pass for extra nitro/)
  const bytes=Buffer.from(result.data.split(',')[1],'base64')
  assert.ok(bytes.length>12000)
  await writeFile(output+'/talon.webp',bytes)
  assert.deepEqual(errors,[])
  console.log(result.name,result.hints,'Garage, camera and WebGL frame verified')
}finally{await browser.close();server?.httpServer.close()}
