// Exercise the released Pages bundle in studio mode. Camera cuts and
// physics ticks are deterministic, inputs go through the real menus.
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {deliveries} from '../src/world/canada/depots.js'
const output=process.env.OUTPUT||'temp/courier'
await mkdir(output,{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({executablePath:process.env.CHROME,args:process.env.SWIFT?
  ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']:[]})
try{
  const page=await browser.newPage({viewport:{width:1024,height:576}})
  page.setDefaultTimeout(300000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{
    if(m.type()==='error'||/GL_INVALID|WebGL: INVALID/.test(m.text()))errors.push(m.text().slice(0,200))
  })
  await page.goto(server.resolvedUrls.local[0]+'?test=1&hud=1')
  await page.waitForFunction(()=>window.ready)
  page.setDefaultTimeout(30000)
  const press=k=>page.keyboard.press(k)
  const click=id=>page.locator('[data-action="'+id+'"]').first().click()
  const snap=async name=>{
    await page.evaluate(()=>document.fonts.ready)
    await page.screenshot({path:output+'/'+name+'.jpg',quality:92})
    console.log(name)
  }
  await press('l')
  assert.equal(await page.evaluate(()=>app.prefs.highBeams&&game.highBeams),true)
  await press('l')
  await press('k')
  await click('job-0')
  await snap('dispatch')
  await click('startJob')
  assert.equal(await page.evaluate(()=>state.mode),'courier')
  await page.evaluate(()=>{
    app.prefs.weather=1;app.prefs.sky=1;app.prefs.quality=3;app.prefs.dynamic=false
    app.applyPrefs()
    state.d=state.courier.next-31
    state.started=true;state.runTime=11;state.vel=19;state.time=11
    state.l=2.1
    game.draw(state,state.time,null,true)
    game.refine(state,1)
    app.hud.update(state,performance.now(),0)
  })
  await snap('approach')
  assert.equal(await page.evaluate(()=>game.u.delivery.value.x),deliveries[0].pickup)
  await page.evaluate(()=>{
    state.vel=0;state.d=state.courier.next
    state.tick({turn:0,brake:1,throttle:0,hand:0},.78)
    app.hud.update(state,performance.now(),0)
  })
  assert.equal(await page.evaluate(()=>state.courier.stops.length),1)
  await press('Escape')
  await click('resume')
  await page.evaluate(()=>{
    state.d=state.courier.next
    state.runTime+=30
    state.tick({turn:0,brake:1,throttle:0,hand:0},.8)
    game.draw(state,state.time,app.menu.orbit,true)
  })
  assert.equal(await page.evaluate(()=>app.menu.page),'finish')
  await snap('delivered')
  await click('nextJob')
  assert.equal(await page.evaluate(()=>state.d),deliveries[1].start)
  await press('Escape')
  await click('leaveCourier')
  assert.equal(await page.evaluate(()=>state.mode),'drive')
  for(const [index,r] of deliveries.entries()){
    for(const name of [r.from,r.to]){
      if(!process.env.ALL_SITES&&name!==[r.from,r.from,r.to][index])continue
      console.log('Opening',name)
      await press('Escape')
      await click('route');await click('lookouts')
      await page.locator('#overlay button[data-action^=site-]').getByText(name,{exact:true}).click()
      await click('sitePhoto')
      const shot=await page.evaluate(index=>{
        if(!app.menu.orbit?.target)throw Error('Landmark view unavailable')
        game.rig.weather=index===1?1:3
        game.rig.style=index===1?'sunset':'afternoon'
        game.draw(state,0,app.menu.orbit,true)
        game.refine(state,1)
        if(game.r.getContext().getError()||!game.r.info.render.calls)throw Error('Invalid capture')
        return game.r.domElement.toDataURL('image/webp',.954)
      },index)
      await writeFile(output+'/'+name.toLowerCase().replaceAll(' ','-')+'.webp',Buffer.from(shot.split(',')[1],'base64'))
      console.log(name)
      await press('Escape')
    }
  }
  const lights=await page.evaluate(()=>{
    app.restart(241,'drive')
    game.rig.style='night';game.rig.weather=3
    const capture=()=>{
      game.draw(state,1,null,true)
      return game.r.domElement.toDataURL('image/webp',.93)
    }
    const auto=capture()
    app.action('beams')
    const high=capture()
    if(game.u.highBeam.value!==1||auto===high)throw Error('Headlights did not respond')
    return [auto,high]
  })
  for(const [i,shot] of lights.entries())
    await writeFile(output+'/'+['auto','beams'][i]+'.webp',Buffer.from(shot.split(',')[1],'base64'))
  console.log('Delivery, pause, next route, scenic travel and headlights verified')
  assert.deepEqual(errors,[])
}finally{await browser.close();server.httpServer.close()}
