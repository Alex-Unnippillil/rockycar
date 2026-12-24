// Verify the published rendering path, including crossings at simulation
// frequency, with the display and camera at a different sample time.
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const output=process.env.OUTPUT||'temp/ridge'
const hd=process.env.HD==='1'
const width=hd?1920:832,height=width*9/16
const selected=process.argv.slice(2)
await mkdir(output,{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({executablePath:process.env.CHROME,args:process.env.SWIFT?
  ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']:[]})
try{
  const page=await browser.newPage({viewport:{width,height}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,600));console.error(errors.at(-1))}})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.goto(server.resolvedUrls.local[0]+'?test=1&hud=1')
  await page.waitForFunction(()=>window.ready||document.getElementById('load').classList.contains('error'),null,{timeout:300000})
  assert.deepEqual(errors,[])
  const scenes=[
    ['radar',1,563,'afternoon',1,0],
    ['lift',0,185,'afternoon',3,0],
    ['coach',1,689,'afternoon',1,0,{azimuth:.82,pitch:.165,radius:5.28,fov:35,height:.71}],
    ['divide',3,14130,'afternoon',3,0],
    ['water',4,8998,'sunset',1,0],
    ['snow',2,13788,'afternoon',9,4],
    ['forest',5,6410,'afternoon',1,0],
    ['afterdark',1,1840,'night',1,0],
    ['crest',4,17852,'sunset',1,0,{azimuth:-.31,pitch:.21,radius:6.27,fov:42,height:.83}],
    ['canyon',3,17170,'afternoon',3,0]
  ]
  for(const scene of scenes){
    const name=scene[0]
    if(selected.length&&!selected.includes(name))continue
    const data=await page.evaluate(async ({scene:[name,car,d,sky,weather,view,orbit],hd,width,height})=>{
      if(game.car.data.slot!==car)await game.changeCar(car)
      app.prefs.quality=3
      app.prefs.dynamic=false
      app.prefs.weather=weather
      app.prefs.traffic=false
      app.prefs.highBeams=sky==='night'
      app.applyPrefs()
      state.select(car)
      state.weather=game.rig.weather
      state.reset(d)
      state.started=true
      state.vel=name==='afterdark'?30:25
      state.gear=3;state.rpm=4230;state.nitro.charge=.48
      state.time=1
      game.rig.style=sky;game.camIndex=view;game.force=true
      if(name==='lift'){
        game.wings.update(128,0,state,false)
        game.wings.update(154,.1,state,false)
        state.time=1.87
      }
      game.draw(state,state.time,orbit||null,true)
      if(hd)for(let i=1;i<=2;i++)game.refine(state,i)
      const gl=game.r.getContext()
      if(gl.getError()||!game.r.info.render.calls||!game.chunks.has(Math.floor(d/80)))throw Error('Invalid frame at '+d)
      if(game.mainTarget.width!==width||game.mainTarget.height!==height)throw Error('Unexpected internal resolution')
      if(view===4&&!game.cockpit.root.visible)throw Error('Cabin missing')
      if(name==='lift'&&!Number.isFinite(game.wings.verge.launch))throw Error('No flock response')
      if(name==='radar'||name==='afterdark'){
        app.hud.nextMap=0
        app.hud.update(state,performance.now(),0)
        const display=game.radar.material.uniforms.display.value
        const goal=document.getElementById('roadGoal')
        if(!game.radar.visible||display.x!==Math.round(state.kmh)||display.y!==Number(name==='radar')||
            !goal.textContent.includes(game.radar.site.target+' ±5 km/h'))throw Error('Board and HUD disagree')
      }
      return game.r.domElement.toDataURL('image/webp',.965)
    },{scene,hd,width,height})
    await writeFile(output+'/'+name+'.webp',Buffer.from(data.split(',')[1],'base64'))
    console.log('Captured',name,width,height)
    assert.deepEqual(errors,[])
  }
  const run=await page.evaluate(()=>{
    state.reset(572)
    state.nitro.charge=.42
    state.nitro.cooldown=1
    state.vel=25
    state.trafficEnabled=false
    for(let i=0;i<16;i++)state.tick()
    return [state.speedChecks.hits, state.nitro.charge, state.d]
  })
  assert.equal(run[0],1)
  assert.ok(run[1]>.56&&run[2]>574)
  assert.deepEqual(errors,[])
  console.log('Passed the first board and earned nitro')
}finally{await browser.close();server.httpServer.close()}
