// Exercise cached Pages HTML and a missing entry script on a project path.
// This test only loads the HTML shell. verify:pass renders the actual game.
import assert from 'node:assert/strict'
import {readFile,access} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright'

const current=await readFile('dist/index.html','utf8')
assert.ok(current.includes('<style>')&&!current.includes('rel="stylesheet"'))
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()
let history=[]
try{history=git('log','-2','--format=%H','refs/remotes/origin/gh-pages','--','index.html').split('\n')}catch{}
for(const html of [current,...history.map(rev=>git('show',rev+':index.html'))]){
  const refs=Array.from(html.matchAll(/"\.\/((?:assets|models)\/[\w.-]+)"/g),m=>m[1])
  assert.ok(refs.some(name=>name.endsWith('.js')))
  assert.ok(refs.some(name=>name.includes('set-scenery-')))
  await Promise.all(refs.map(file=>access('dist/'+file)))
}
const browser=await chromium.launch({executablePath:process.env.CHROME})
try{
  for(const [width,height] of [[1536,864],[390,844]]){
    const p=await browser.newPage({viewport:{width,height}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.clock.install()
    let attempts=0
    await p.route('**/*',r=>{
      const req=r.request()
      if(req.resourceType()==='document')return r.fulfill({contentType:'text/html',body:current})
      if(req.resourceType()==='script'){
        attempts++
        if(attempts<=2)return r.fulfill({status:404,body:'Missing'})
        return r.fulfill({contentType:'text/javascript',body:'document.title="Recovered"'})
      }
      return r.abort()
    })
    await p.goto('https://game.invalid/rockycar/?room=sample#invite',{waitUntil:'commit'})
    const button=p.locator('#retryLoad')
    await button.waitFor({state:'visible',timeout:15000})
    assert.equal(attempts,2)
    const url=new URL(p.url())
    assert.equal(url.searchParams.get('room'),'sample')
    assert.equal(url.hash,'#invite')
    assert.equal(url.pathname,'/rockycar/')
    assert.deepEqual(await p.evaluate(()=>[getComputedStyle(document.querySelector('#load')).position,
      document.documentElement.scrollWidth,document.documentElement.scrollHeight]),['absolute',width,height])
    await button.click({timeout:8000})
    await p.waitForFunction(()=>document.title==='Recovered',null,{timeout:10000})
    assert.equal(attempts,3)
    // No progress after the script arrives. Only offer a manual reload,
    // then withdraw the prompt as soon as real progress resumes.
    await p.clock.fastForward(1500)
    await p.clock.fastForward(19000)
    assert.equal(await button.isVisible(),true)
    assert.equal(await p.locator('#loadAdvice').isVisible(),true)
    assert.equal(await p.evaluate(()=>document.getElementById('load').scrollWidth),width)
    await p.evaluate(()=>document.getElementById('bar').setAttribute('aria-valuenow','17'))
    await p.clock.fastForward(1100)
    assert.equal(await button.isVisible(),false)
    assert.equal(await p.locator('#loadAdvice').isVisible(),false)
    await p.context().setOffline(true)
    await p.clock.fastForward(1100)
    assert.match(await p.locator('#loadAdvice').textContent(),/Offline/)
    assert.equal(await button.isVisible(),true)
    await p.context().setOffline(false)
    await p.clock.fastForward(1100)
    assert.equal(await button.isVisible(),false)
    assert.equal(attempts,3)
    assert.deepEqual(errors,[])
    await p.close()
  }
  // Exercise the real entry point when the browser denies WebGL. A
  // permanent error must stay actionable even after the stall deadline.
  const blocked=await browser.newPage({viewport:{width:390,height:844}})
  await blocked.clock.install()
  await blocked.addInitScript(()=>{
    const context=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...options){
      return type.startsWith('webgl')?null:context.call(this,type,...options)
    }
  })
  const entry=current.match(/id="race-entry"[^>]*src="\.\/(assets\/[\w.-]+\.js)"/)?.[1]
  assert.ok(entry)
  await blocked.route('**/*',r=>{
    const req=r.request()
    if(req.resourceType()==='document')return r.fulfill({contentType:'text/html',body:current})
    if(req.url().endsWith('/'+entry))return r.fulfill({contentType:'text/javascript',path:'dist/'+entry})
    return r.abort()
  })
  await blocked.goto('https://game.invalid/rockycar/')
  await blocked.locator('#load.error #retryLoad').waitFor({state:'visible',timeout:15000})
  await blocked.clock.fastForward(20000)
  assert.match(await blocked.locator('#loadMessage').textContent(),/WebGL 2/)
  assert.equal(await blocked.locator('#retryLoad').isVisible(),true)
  assert.equal(await blocked.locator('#loadAdvice').isVisible(),false)
  assert.equal(await blocked.evaluate(()=>document.documentElement.scrollWidth),390)
  console.log('Verified cached entries, one automatic retry, stall and offline recovery, manual reload and WebGL errors')
}finally{await browser.close()}
