// Exercise the Pages output including the bridge hardware, cabin and slopes.
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const quick=process.env.QUICK==='1'
const output=process.env.OUTPUT||'temp/pass'
await mkdir(output,{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({executablePath:process.env.CHROME,args:process.env.SWIFT?
  ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']:[]})
try{
  const page=await browser.newPage({viewport:quick?{width:672,height:378}:{width:1088,height:612}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,190));console.error(errors.at(-1))}})
  await page.goto(server.resolvedUrls.local[0]+'?test=1')
  await page.waitForFunction(()=>window.ready||document.getElementById('load').classList.contains('error'),null,{timeout:300000})
  assert.deepEqual(errors,[])
  const scenes=[
    ['approach',1,690,'afternoon',1,0],
    ['boost',1,5886,'afternoon',3,4],
    ['divide',3,14130,'afternoon',3,0],
    ['bow',0,8970,'sunset',1,0],
    ['pass',2,17175,'afternoon',3,0],
    ['touring',0,22496,'afternoon',1,4],
    ['classic',2,17773,'sunset',3,4],
    ['night',1,693,'night',1,0],
    ['canyon',4,17880,'sunset',3,0],
    ['west',5,22562,'afternoon',3,0]
  ]
  for(const scene of scenes){
    const name=scene[0]
    if(process.argv[2]&&!process.argv.slice(2).includes(name))continue
    const shot=await page.evaluate(async ({scene:[name,car,d,sky,weather,view],quick})=>{
      if(game.car.data.slot!==car)await game.changeCar(car)
      app.prefs.quality=3
      app.prefs.dynamic=false
      app.prefs.weather=weather
      app.prefs.traffic=false
      app.prefs.highBeams=sky==='night'
      app.applyPrefs()
      game.cockpit.hands=true
      if(quick){
        state.select(car)
        state.weather=game.rig.weather
        state.reset(d)
        state.l=1.38
        game.rig.style=sky;game.camIndex=view;game.force=true
      }else show(d,sky,view)
      state.nitro.charge=.6
      state.gear=4;state.vel=32;state.rpm=5500
      game.draw(state,1,null,true)
      if(!quick)game.refine(state,1)
      const gl=game.r.getContext()
      if(gl.getError()||!game.r.info.render.calls||!game.chunks.has(Math.floor(d/80)))throw Error('Invalid frame at '+d)
      if(view===4&&!game.cockpit.root.visible)throw Error('Cabin missing')
      return game.r.domElement.toDataURL('image/webp',.95)
    },{scene,quick})
    await writeFile(output+'/'+name+'.webp',Buffer.from(shot.split(',')[1],'base64'))
    console.log('Captured',name)
    assert.deepEqual(errors,[])
  }
}finally{await browser.close();server.httpServer.close()}
