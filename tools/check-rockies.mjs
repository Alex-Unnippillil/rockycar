import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {writeFile,stat,readFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox',...(process.env.SWIFT?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']:[])]})
const target=process.env.OUTPUT||'temp/inspection'
await mkdir(target,{recursive:true})
const url=pathToFileURL(resolve('play/Canadian-Rocky-Racer.html')).href
const errors=[]
async function open(live){
  const page=await browser.newPage({viewport:{width:960,height:540},acceptDownloads:true})
  page.setDefaultTimeout(180000)
  page.on('pageerror',e=>{errors.push(e);console.log('Error',e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,480))}})
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const begin=Date.now()
  await page.goto(url+(live?'?diagnostics=1':'?test=1'))
  await page.waitForFunction(()=>window.ready===true)
  console.log('Ready',live?'live':'studio',Date.now()-begin,'ms',browser.version())
  return page
}
const snap=(page,name)=>page.screenshot({path:target+'/'+name+'.jpg',type:'jpeg',quality:93})
try{
  if(!process.argv.includes('--live')){
    const page=await open(false)
    if(!process.argv.includes('--controls')){
      let end=null
      for(let i=0;i<3;i++){
        for(const d of [0,4000,8000,12000,14000,16000,20000,23960]){
          const info=await page.evaluate(({d,capture})=>{
            show(d)
            const r=game.r.info
            const status=[d,r.render.calls,r.render.triangles,r.memory.geometries,r.memory.textures,game.chunks.size,game.landscape.next.length]
            if(!Number.isFinite(state.d+state.l)||state.d!==d||!game.r.capabilities.isWebGL2)throw Error('Invalid state')
            const data=capture?game.r.domElement.toDataURL('image/webp',.94):null
            return {status,data}
          },{d,capture:i===0})
          console.log('Lap',i+1,...info.status)
          assert(info.status[5]<=40&&info.status[6]<=90)
          if(info.data){
            const image=Buffer.from(info.data.split(',')[1],'base64')
            assert(image.length>30000)
            await writeFile(target+'/after-'+d+'.webp',image)
          }
          if(d===23960){
            const now=info.status.slice(3,6)
            if(end)assert(now[0]<=end[0]+3&&now[1]<=end[1]+1&&now[2]===end[2])
            end=now
          }
        }
      }
    }
    if(!process.argv.includes('--laps')){
      await page.evaluate(()=>show(0))
      await page.keyboard.down('w')
      const delta=await page.evaluate(()=>{for(let i=0;i<145;i++)state.tick(app.input.read());return state.d})
      await page.keyboard.up('w');assert(delta>1)
      await page.waitForFunction(()=>app.audio.ac?.state==='running'&&app.audio.motor)
      console.log('Throttle',delta,'metres in 145 ticks. AudioWorklet running')
      await page.keyboard.press('F8')
      await page.waitForSelector('#rockies-tools')
      await page.selectOption('#rockies-tools select[aria-label="Scenic starts"]','13996')
      await page.fill('#rockies-tools input[name=seed]','73')
      await page.locator('#rockies-tools input[name=seed]').dispatchEvent('change')
      await page.selectOption('#rockies-tools select[name=season]','2')
      const download=await Promise.all([page.waitForEvent('download'),page.getByText('Export JSON',{exact:true}).click()]).then(r=>r[0])
      const file=await download.path(),obj=JSON.parse(await readFile(file,'utf8'))
      assert.equal(obj.values.seed,73);assert.equal(obj.values.season,2);assert.equal(obj.values.distance,13996)
      await page.getByText('Reset',{exact:true}).click()
      await page.setInputFiles('#rockies-tools input[type=file]',file)
      await page.waitForFunction(()=>app.inspector.scene().values.seed===73&&game.rig.season===2)
      await snap(page,'inspector')
      console.log('F8 and scene round trip passed')
      await page.keyboard.press('F8')
      await page.waitForFunction(()=>!app.inspector.open)
      await page.evaluate(()=>{show(14232);app.menu.show('photo')})
      const photo=await Promise.all([page.waitForEvent('download'),page.evaluate(()=>app.photo())]).then(r=>r[0])
      const size=(await stat(await photo.path())).size
      assert(size>100000);console.log('Photo PNG',size,'bytes')
    }
    await page.close()
  }else{
    const page=await open(true)
    await page.keyboard.down('w')
    await page.waitForFunction(()=>state.d>1)
    await page.keyboard.up('w')
    await page.keyboard.press('Escape')
    await page.click('[data-action=route]')
    await page.click('[data-action=lookouts]')
    await page.getByText('Wildlife crossing',{exact:true}).click()
    await page.click('[data-action=siteNow]')
    await page.waitForFunction(()=>state.d>=9412&&state.d<9422&&!app.menu.page)
    await page.keyboard.press('c')
    await page.waitForFunction(()=>game.camIndex===1)
    console.log('Live road, scenic travel and camera',await page.evaluate(()=>[state.d,state.sector,game.camIndex]))
    await snap(page,'drive')
    await page.keyboard.press('Escape');await page.click('[data-action=settings]')
    await snap(page,'settings')
  }
  assert.deepEqual(errors,[])
  console.log('No page errors or external HTTP requests')
}finally{await browser.close()}
