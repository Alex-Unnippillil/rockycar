// Exercise the actual packaged player with moving traffic and verify the
// four materials on a WebGL context. Run after npm run portable.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {monitorMode} from '../src/pacing.js'

const output=process.env.OUTPUT||'temp/highline/drive-through'
const args=process.env.SWIFT?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']:[]
const browser=await chromium.launch({executablePath:process.env.CHROME,args})
try{
  await mkdir(output,{recursive:true})
  const page=await browser.newPage({viewport:{width:1088,height:612}})
  const errors=[]
  page.setDefaultTimeout(300000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|WebGL: INVALID/.test(m.text()))errors.push(m.text().slice(0,220))})
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await page.goto(pathToFileURL(resolve('play/Canadian-Rocky-Racer.html')).href+'?test=1')
  await page.waitForFunction(()=>window.ready)
  assert.equal(await page.evaluate(()=>app.prefs.frameLimit),monitorMode)
  const result=await page.evaluate(()=>{
    const s=state,g=game,clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
    g.rig.weather=s.weather=3
    s.reset(4770)
    s.l=2.06;s.vel=32
    const front=s.traffic.find(t=>t.sign>0&&t.d>s.d)
    const other=s.traffic.find(t=>t.sign<0&&t.d>s.d)
    Object.assign(front,{d:s.d+36,l:2.12,speed:15,desired:15})
    Object.assign(other,{d:s.d+110,l:-2.12,speed:18,desired:18})
    s.traffic=[other,front];s.updateTraffic(0)
    let exposure,simultaneous=false
    for(let i=0;i<590;i++){
      const target=i<390?0:2.07
      s.tick({turn:clamp((target-s.l)*.466-s.lat*.108,-.963,.963),throttle:clamp(.24+(32-s.vel)*.361,0,1),brake:0,hand:0})
      if(i===211){
        g.force=true
        g.draw(s,s.time,null,true)
        exposure=g.r.domElement.toDataURL('image/webp',.91)
      }
      if(Math.abs(front.d-s.d)<4.8&&Math.abs(other.d-s.d)<4.8)simultaneous=true
      if(s.contact||s.hitHistory.size||s.wrecked)throw Error('Unexpected contact during pass')
    }
    const models=g.outcrops.children.map(m=>m.count)
    return {exposure,simultaneous,models,l:s.l,d:s.d,passes:s.cleanPasses,record:s.bestPasses,
      gl:g.r.getContext().getError()}
  })
  const {exposure,...status}=result
  console.log(status)
  assert(status.simultaneous&&status.gl===0&&status.l>1.73&&status.l<2.3)
  assert(status.passes===1&&status.record===1&&status.models.every(n=>n>0))
  await writeFile(output+'/pass.webp',Buffer.from(exposure.split(',')[1],'base64'))
  for(const [view,d] of [['bridge',812],['tunnel',1550]]){
    const info=await page.evaluate(d=>{
      app.prefs.quality=1;app.quality()
      state.reset(d)
      game.force=true
      game.draw(state,state.time,null,true)
      return [game.r.getContext().getError(),game.r.info.render.triangles,state.d]
    },d)
    assert(info[0]===0&&info[1]>500&&info[2]===d)
    console.log(view,info)
  }
  assert.deepEqual(errors,[])
  console.log('Offline pass, bridge, tunnel and asset requests verified')
}finally{await browser.close()}
