// Smoke test the compressed Pages build in a real WebGL2 context.
// CHROME=/path/to/chromium SWIFT=1 node tools/check-summit.mjs
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const out=process.env.OUTPUT||'temp/summit'
await mkdir(out,{recursive:true})
const server=await preview({build:{outDir:process.env.DIST||'dist'},preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({executablePath:process.env.CHROME,args:process.env.SWIFT?
  ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']:[]})
try{
  const page=await browser.newPage({viewport:{width:1152,height:648}})
  page.setDefaultTimeout(300000)
  const errors=[]
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,500));errors.push(m.text())}})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.goto(server.resolvedUrls.local[0]+'?test=1&hud=1')
  await page.waitForFunction(()=>window.ready)
  console.log('Ready',browser.version())
  await page.keyboard.press('g')
  assert.equal(await page.locator('.vehiclePicker button').count(),6)
  await page.locator('button[data-action=car-4]').click()
  await page.waitForFunction(()=>state.vehicleId===4)
  await page.evaluate(()=>game.draw(state,state.time,app.menu.orbit))
  await page.screenshot({path:out+'/garage.jpg',quality:91})
  await page.keyboard.press('Escape')
  await page.keyboard.down('w')
  await page.keyboard.down('Shift')
  const check=await page.evaluate(()=>{
    game.rig.weather=3
    show(737,'afternoon',0)
    state.vel=36;state.setRatio(true)
    for(let i=0;i<72;i++)state.tick(app.input.read())
    app.hud.nextMap=0
    app.hud.update(state,performance.now(),60)
    game.draw(state,state.time)
    return [state.car.name,game.car.data.label,state.nitro.active,document.getElementById('charge').textContent]
  })
  console.log('Power',check)
  assert.deepEqual(check,['Vesta R','Vesta R',true,'85%'])
  await page.screenshot({path:out+'/boost.jpg',quality:92})
  await page.keyboard.up('Shift')
  await page.keyboard.up('w')
  await page.keyboard.press('j')
  assert.equal(await page.evaluate(()=>state.assist),'sport')
  const scenes=[
    ['vesta',747,4,-.47,.175,7.5,37],
    ['talon',43,5,.71,.215,7.2,38],
    ['avion',4812,3,.64,.193,7.54,38],

    ['truss',17920,3,0,0,0,0]
  ]
  for(const scene of scenes){
    if(process.env.ONLY&&!process.env.ONLY.split(',').includes(scene[0]))continue
    const shot=await page.evaluate(async([name,d,id,azimuth,pitch,radius,fov])=>{
      await app.select(id)
      game.rig.weather=3
      show(d,'afternoon',0,fov?{azimuth,pitch,radius,fov,height:.78,overlook:radius>30}:null)
      const gl=game.r.getContext()
      if(gl.getError()||game.car.data.slot!==id||state.vehicleId!==id||!game.r.info.render.calls)throw Error('Invalid draw '+name)
      return game.r.domElement.toDataURL('image/webp',.93)
    },scene)
    console.log('Capture',scene[0],shot.length)
    await writeFile(out+'/'+scene[0]+'.webp',Buffer.from(shot.split(',')[1],'base64'))
  }
  for(const [name,title] of [['dock','Columbia float dock'],['pump','Prairie windpump'],['span','Creek truss']]){
    if(process.env.ONLY&&!process.env.ONLY.split(',').includes(name))continue
    await page.evaluate(()=>app.menu.show('lookouts'))
    await page.getByText(title,{exact:true}).click()
    await page.locator('button[data-action=sitePhoto]').click()
    const data=await page.evaluate(()=>{
      if(!app.menu.orbit.target)throw Error('Missing landmark')
      game.rig.weather=3
      game.rig.style='afternoon'
      game.draw(state,0,app.menu.orbit)
      game.draw(state,0,app.menu.orbit)
      return game.r.domElement.toDataURL('image/webp',.94)
    })
    await writeFile(out+'/'+name+'.webp',Buffer.from(data.split(',')[1],'base64'))
    console.log('Landmark',name,data.length)
    await page.keyboard.press('Escape')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();server.httpServer.close()}
