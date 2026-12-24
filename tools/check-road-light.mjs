// Capture the actual WebGL framebuffer at fixed stations. No screenshot filters.
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const out=process.env.OUTPUT||'temp/road-light'
await mkdir(out,{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({executablePath:process.env.CHROME,args:process.env.SWIFT?
  ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']:[]})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.setDefaultTimeout(300000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,200));errors.push(m.text())}})
  await page.goto(server.resolvedUrls.local[0]+'?test=1&hud=1')
  await page.waitForFunction(()=>window.ready)
  const warning=await page.evaluate(()=>{
    state.ride.burstMask=10
    for(const i of [1,3]){
      state.tireDamage[i]=1
      const tire=state.ride.wheels[i]
      tire.pressure=0;tire.burst=true
    }
    app.hud.update(state,performance.now(),60)
    return document.getElementById('signal').getAttribute('aria-label')
  })
  assert.equal(warning,'2 tires burst. Press R to repair')
  console.log(warning)
  await page.locator('#signal').screenshot({path:out+'/tires.png'})
  await page.keyboard.press('r')
  await page.evaluate(()=>app.hud.update(state,performance.now(),60))
  assert.ok(await page.locator('#signal').isHidden())
  const shots=[
    ['rain',8,1,1,'afternoon',null],
    ['summit',17905,3,3,'afternoon',{azimuth:.36,pitch:.151,radius:7.7,fov:38,height:.72}],
    ['dusk',735,4,1,'sunset',{azimuth:-.49,pitch:.16,radius:7.5,fov:37,height:.75}]
  ]
  for(const scene of shots){
    const shot=await page.evaluate(async([name,station,car,weather,style,camera])=>{
      await app.select(car)
      app.prefs.quality=3;app.prefs.dynamic=false;app.applyPrefs()
      game.rig.weather=weather
      show(station,style,0,camera)
      game.refine(state,1)
      const ctx=game.r.getContext()
      if(ctx.getError()||game.car.data.slot!==car||!game.r.info.render.calls)throw Error('Invalid draw '+name)
      return game.r.domElement.toDataURL('image/webp',.951)
    },scene)
    await writeFile(out+'/'+scene[0]+'.webp',Buffer.from(shot.split(',')[1],'base64'))
    console.log('Captured',scene[0],shot.length)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();server.httpServer.close()}
