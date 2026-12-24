// Verify the public launch artwork before and during game startup. Hold
// downloads open so a fast machine cannot skip past the title on a cache hit.
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const dir=resolve('temp',process.argv[2]||'plates-test')
await mkdir(dir,{recursive:true})
const live=process.env.LIVE==='1'
const server=live?null:await preview({preview:{host:'127.0.0.1',port:0}})
const url=live?'https://alex-unnippillil.github.io/rockycar/':server.resolvedUrls.local[0]
const browser=await chromium.launch({executablePath:process.env.CHROME,
  proxy:live&&process.env.LIVE_PROXY?{server:process.env.LIVE_PROXY}:undefined,
  args:process.env.SWIFT?
  ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']:[]})
const sizes={'4k':[3840,2160],hd:[1920,1080],portrait:[1440,2880]}
try{
  for(const [name,w,h,dpr,expected] of [
    ['native',3840,2160,1,'4k'],['retina',1920,1080,2,'4k'],['loading',1920,1080,1,'hd'],
    ['wide',2560,1080,1,'4k'],['tablet',1024,768,2,'4k'],['portrait',390,844,3,'portrait'],
    ['landscape',844,390,1,'hd'],['compact',320,568,1,'portrait']
  ]){
    const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:dpr})
    const errors=[],posters=[]
    const active=name==='native'
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,280))})
    page.on('response',r=>{
      if(r.status()>=400)errors.push(r.url())
      if(r.url().includes('/plates/'))posters.push(new URL(r.url()).pathname.split('/').pop())
    })
    await page.route('**/*',r=>{
      const req=r.request()
      if(active?req.url().includes('/models/'):req.resourceType()==='script')return
      return r.continue()
    })
    await page.goto(url,{waitUntil:'commit',timeout:90000})
    await page.waitForSelector('#west img',{state:'visible'})
    if(active)await page.waitForFunction(()=>+document.getElementById('bar').getAttribute('aria-valuenow')>3,null,{timeout:90000})
    const metrics=await page.evaluate(async()=>{
      const img=document.querySelector('#west img')
      await Promise.all([img.decode(),document.fonts.ready])
      const frame=img.getBoundingClientRect()
      const nodes=['.bootBlock','.divideLabel','.loadMeter','#bar','.boarding'].map(q=>document.querySelector(q).getBoundingClientRect())
        .filter(rect=>rect.width>0)
      const out=nodes.some(rect=>rect.left<0||rect.top<0||rect.right>innerWidth+.5||rect.bottom>innerHeight+.5)
      const overlap=nodes.some((a,i)=>nodes.slice(i+1).some(b=>
        a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1))
      const line=document.querySelector('#bar').getBoundingClientRect()
      const pin=document.querySelector('.passPin').getBoundingClientRect()
      const mark=Math.round(100*((pin.left+pin.right)*.5-line.left)/line.width)
      return {out,overlap,mark,size:[img.naturalWidth,img.naturalHeight],box:[frame.width,frame.height],
        filter:getComputedStyle(img).filter,transform:getComputedStyle(img).transform,
        width:document.getElementById('load').scrollWidth,selected:new URL(img.currentSrc).pathname.split('/').pop(),
        progress:+document.getElementById('bar').getAttribute('aria-valuenow'),
        fraction:Math.round(100*Number(getComputedStyle(document.querySelector('#load')).getPropertyValue('--loaded')||.03))}
    })
    assert.deepEqual(metrics.size,sizes[expected],name)
    assert.equal(metrics.selected,'west-'+expected+'.webp')
    assert.deepEqual(posters,[metrics.selected])
    assert.equal(metrics.progress,metrics.fraction)
    assert.equal(metrics.progress,metrics.mark)
    assert.deepEqual(metrics.box,[w,h])
    assert.equal(metrics.filter,'none')
    assert.equal(metrics.transform,'none')
    assert.equal(metrics.width,w)
    assert.equal(metrics.out||metrics.overlap,false,'Invalid layout at '+name)
    assert.deepEqual(errors,[])
    await page.waitForTimeout(360)
    await page.screenshot({path:resolve(dir,name+'.jpg'),quality:96,timeout:90000})
    console.log(name,metrics.size.join(' × '),metrics.selected,metrics.progress+'%')
    await page.close()
  }
}finally{await browser.close();server?.httpServer.close()}
