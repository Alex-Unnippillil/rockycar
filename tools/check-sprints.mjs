// Run after npm run portable. Render real WebGL frames, play the first
// sprint with keyboard controls and the speed planner, then retry and exit.
import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {monitorMode} from '../src/pacing.js'

const output=process.env.OUTPUT??'temp/sprints'
await mkdir(output,{recursive:true})
const args=process.env.SWIFT?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']:[]
const browser=await chromium.launch({executablePath:process.env.CHROME,args})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.setDefaultTimeout(180000)
  const errors=[]
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|WebGL: INVALID/.test(m.text()))errors.push(m.text())})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const url=pathToFileURL(resolve('play/Canadian-Rocky-Racer.html')).href
  await page.goto(url+'?test=1&hud=1')
  await page.waitForFunction(()=>window.ready)
  assert.equal(await page.evaluate(()=>app.prefs.frameLimit),monitorMode)
  const snap=async name=>{
    await page.evaluate(()=>{
      app.hud.update(state,performance.now(),0)
      game.force=true
      game.draw(state,state.time,app.menu.page?app.menu.orbit:null,true)
      game.refine(state,1)
      if(game.r.getContext().getError())throw Error('WebGL error on '+app.menu.page)
    })
    await page.screenshot({path:output+'/'+name+'.jpg',quality:94})
    console.log(name)
  }
  await snap('drive')
  await page.keyboard.press('Escape')
  await snap('pause')
  await page.click('[data-action=settings]')
  assert.match(await page.textContent('[data-action=set-frameLimit]'),/Monitor/)
  await snap('settings')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.click('#quickSprint')
  assert.equal(await page.locator('[data-action^="sprint-"]').count(),6)
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  assert.equal(await page.evaluate(()=>state.mode),'sprint')
  await page.keyboard.down('w')
  await page.evaluate(()=>{
    const input=app.input.read()
    if(!input.throttle)throw Error('No throttle')
    for(let i=0;i<600&&state.d<31;i++)state.tick(input)
    app.hud.nextMap=0
  })
  await page.keyboard.up('w')
  await snap('sprint')
  assert(await page.evaluate(()=>game.flags.visible&&state.started&&state.sprint.index===0))
  const result=await page.evaluate(()=>{
    const s=state,limit=(v,a,b)=>Math.max(a,Math.min(b,v))
    for(let i=0;i<10800&&!s.finished;i++){
      const c=s.pace(),g=s.sprint.next,x=g?.l??0
      const aim=x+(s.l-x)*limit(((g?.d??0)-s.d-12)/45,0,.9)
      c.turn=limit((aim-s.l)*.46-s.lat*.11,-.93,.93)
      s.tick(c)
    }
    return [app.menu.page,s.sprint.hits,app.record,app.sprints.best(s.sprint.route,s.car.id)]
  })
  assert.deepEqual(result.slice(0,3),['finish',8,true])
  assert(result[3]>10)
  await snap('medal')
  await page.keyboard.press('Enter')
  assert.equal(await page.evaluate(()=>state.sprint.route.start),5590)
  await page.keyboard.press('Escape')
  await page.click('[data-action=restartNow]')
  assert.deepEqual(await page.evaluate(()=>[state.d,state.runTime,state.sprint.index]),[5590,0,0])
  await page.keyboard.press('Escape')
  await page.click('[data-action=leaveSprint]')
  assert.equal(await page.evaluate(()=>state.mode),'drive')
  await page.keyboard.press('t')
  assert.equal(await page.evaluate(()=>app.menu.page),'sprints')
  assert.deepEqual(errors,[])
  console.log('Completed in',result[3],'s. Monitor, restart, next sprint, free drive, T and offline requests passed.')
}finally{await browser.close()}
