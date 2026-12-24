// Delay the model requests in a production build so the real loader can
// finish a lap of its gallery. No changes to the application or its clock.
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {plates} from '../src/plates.js'

const dir=resolve('temp',process.argv[2]||'plates-test')
await mkdir(dir,{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:4255}})
const args=process.env.SWIFT?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]
const browser=await chromium.launch({executablePath:process.env.CHROME,args})
try{
  const page=await browser.newPage({viewport:{width:1440,height:810}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/models/**',()=>{})
  await page.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>Number(document.querySelector('#bar').ariaValueNow)>3)
  const snap=async(name,width,height)=>{
    await page.setViewportSize({width,height})
    assert.equal(await page.evaluate(()=>document.querySelector('#load').scrollWidth-innerWidth),0)
    await page.screenshot({path:resolve(dir,name+'.jpg'),quality:94})
  }
  const ids=new Set()
  for(const [k,[id,name,region]] of plates.entries()){
    await page.waitForFunction(place=>document.getElementById('platePlace').textContent===place,region)
    const frame=await page.evaluate(async()=>{
      const image=document.querySelector('.plate.visible')
      await image.decode()
      const progress=Number(document.getElementById('load').style.getPropertyValue('--loaded'))
      return [image.naturalWidth,image.naturalHeight,image.src.split('/').pop(),Math.round(progress*100),document.querySelector('[role=progressbar]').getAttribute('aria-valuenow')]
    })
    assert.deepEqual(frame.slice(0,3),[1600,900,'ca-'+id+'.webp'])
    assert.equal(frame[4],String(frame[3]))
    assert.equal(await page.textContent('#plateIndex'),String(k+1).padStart(2,'0')+' / 09')
    assert.equal(await page.textContent('#plateName'),name)
    ids.add(frame[2])
    if(k<3){
      await page.evaluate(()=>Promise.allSettled(document.getAnimations().map(a=>a.finished)))
      if(k===0)await snap('loading',1440,810)
      if(k===1)await snap('portrait',390,844)
      if(k===2)await snap('landscape',844,390)
    }
  }
  assert.equal(ids.size,9)
  assert.deepEqual(errors,[])
  console.log('All nine images, captions, counters and loading layouts passed.')
}finally{
  await browser.close()
  await server.close()
}
