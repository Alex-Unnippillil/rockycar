// Test the normal public address in a new browser profile. No test route,
// cached response overrides, staging hooks or game state injection.
import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {chromium} from 'playwright'

const url='https://alex-unnippillil.github.io/rockycar/'
const output=process.env.OUTPUT||'temp/live'
const html=await readFile('dist/index.html','utf8')
const entry=html.match(/id="race-entry"[^>]*src="\.\/(assets\/[\w.-]+\.js)"/)?.[1]
assert(entry,'Run npm run build:pages first')
const expected=await readFile('dist/'+entry)
await mkdir(output,{recursive:true})
const browser=await chromium.launch({
  executablePath:process.env.CHROME,
  proxy:process.env.LIVE_PROXY?{server:process.env.LIVE_PROXY}:undefined,
  args:process.env.SWIFT?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']:[]
})
try{
  const page=await browser.newPage({viewport:{width:960,height:540}})
  const errors=[]
  let script
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  page.on('response',r=>{
    if(r.url()===url+entry)script=r
    if(r.status()>=400)errors.push(r.status()+' '+r.url())
  })
  page.on('requestfailed',r=>errors.push(r.url()+' '+r.failure()?.errorText))
  const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000})
  assert.equal(response.status(),200)
  assert.equal(await response.text()===html,true,'Live HTML differs from dist/index.html')
  assert(script&&(await script.body()).equals(expected),'Live entry module differs from '+entry)
  console.log('Verified',url,entry)
  await page.waitForFunction(()=>document.querySelector('#load')?.matches('[hidden],.error'),null,{timeout:300000})
  assert(await page.locator('#load').isHidden(),await page.locator('#loadMessage').textContent())
  await page.locator('#hud').waitFor({state:'visible'})
  const rect=await page.locator('#world').boundingBox()
  assert(rect&&rect.width===960&&rect.height===540,'Game canvas does not fill the viewport')
  assert.equal(await page.evaluate(()=>document.documentElement.scrollHeight),540)
  await page.keyboard.down('w')
  try{
    await page.waitForFunction(()=>Number(document.querySelector('#speed')?.textContent)>0,null,{timeout:90000})
    console.log('HUD active, speed after W',await page.locator('#speed').textContent())
    await page.screenshot({path:output+'/drive.jpg',timeout:90000,quality:94})
  }finally{await page.keyboard.up('w')}
  // Exercise pause and return to the game without changing saved preferences.
  await page.keyboard.press('Escape')
  const setting=page.locator('#overlay nav [data-action="settings"]')
  await setting.click({timeout:90000})
  const video=page.locator('#overlay .setList[aria-label="Video"]')
  await video.waitFor({state:'visible',timeout:90000})
  assert.match(await video.locator('[data-action="set-frameLimit"]').textContent(),/Monitor/)
  assert.equal(await video.locator('[data-action="set-minHeight"]').count(),1)
  await page.keyboard.press('Escape')
  await setting.waitFor({state:'visible'})
  await page.keyboard.press('Escape')
  await page.locator('#overlay').waitFor({state:'hidden',timeout:90000})
  await page.locator('#hud').waitFor({state:'visible'})
  assert.deepEqual(errors,[])
  console.log('Passed live launch, layout, acceleration, pause, video defaults, resume and resource checks')
}finally{await browser.close()}
