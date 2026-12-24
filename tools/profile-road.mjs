// Replay a fixed 144 Hz camera path on a production build. Compare GPU work
// submitted, not host timing. SwiftShader isn't representative of a desktop.
import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({executablePath:process.env.CHROME,args:process.env.SWIFT?
  ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']:[]})
try{
  const p=await browser.newPage({viewport:{width:640,height:360}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  await p.goto(server.resolvedUrls.local[0]+'?test=1')
  await p.waitForFunction(()=>window.ready,null,{timeout:300000})
  for(const weather of [1,3]){
    const result=await p.evaluate(weather=>{
      app.prefs.quality=3
      app.prefs.dynamic=false
      app.prefs.weather=weather
      app.prefs.traffic=false
      app.applyPrefs()
      state.trafficEnabled=false
      show(718,'afternoon')
      const report={weather,damp:game.u.damp.value,frames:0,mirrors:0,draws:0,triangles:0}
      state.started=true;state.vel=25
      const gl=game.r.getContext()
      for(let i=1;i<=20;i++){
        state.time=1+i/144
        state.d=718+25*i/144
        const before=game.roadFrame
        game.draw(state,state.time,null,false)
        if(i<=4)continue
        report.frames++
        report.mirrors+=Number(game.roadFrame!==before)
        report.draws+=game.r.info.render.calls
        report.triangles+=game.r.info.render.triangles
      }
      gl.finish()
      if(gl.getError())throw Error('Rendering error')
      return report
    },weather)
    console.log(JSON.stringify(result))
    assert.ok(result.draws>0&&result.triangles>0)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();server.httpServer.close()}
