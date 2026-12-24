// Exercise the compressed Pages client using real menus and WebRTC.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'
import {preview} from 'vite'
import {testArgs,testIce} from './test-ice.mjs'
const out=process.env.OUTPUT||'temp/party'
await mkdir(out,{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({executablePath:process.env.CHROME,
  proxy:process.env.PARTY_PROXY?{server:process.env.PARTY_PROXY,bypass:'127.0.0.1,localhost'}:undefined,
  args:[...testArgs,'--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
const errors=[]
const url=server.resolvedUrls.local[0]+'?diagnostics=1'
const click=(p,a)=>p.locator('[data-action="party-'+a+'"]').click()
const shot=(p,label)=>p.screenshot({path:out+'/'+label+'.jpg',quality:93})
const wait=(p,fn)=>p.waitForFunction(fn,null,{polling:250})
async function player(name,w,h){
  const p=await browser.newPage({viewport:{width:w,height:h},ignoreHTTPSErrors:!!process.env.PARTY_PROXY})
  await testIce(p)
  p.on('pageerror',e=>{errors.push(e.message);console.log(name,e.message.slice(0,200))})
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(name,m.text().split('?')[0].slice(0,260))}})
  p.setDefaultTimeout(240000)
  await p.goto(url)
  await wait(p,()=>window.ready)
  console.log(name,'loaded')
  return p
}
try{
  const host=await player('Host',process.env.FAST?800:1024,process.env.FAST?490:608)
  if(!process.env.FAST)await shot(host,'home')
  await host.locator('#quickOnline').click()
  await shot(host,'online')
  await host.locator('#partyName').fill('Ridge')
  if(process.env.HOST_ONLY){console.log('Layout check complete');await host.keyboard.press('Escape')}
  else{
    const guest=await player('Guest',390,810)
    await guest.keyboard.press('o')
    await guest.locator('#partyName').fill('West')
    if(!process.env.FAST)await shot(guest,'mobile')
    await click(host,'host')
    await wait(host,()=>app.party.net?.open||!!app.party.notice)
    const code=await host.evaluate(()=>app.party.net?.code)
    assert.ok(code)
    await guest.locator('#partyCode').fill(code)
    await click(guest,'join')
    await wait(host,()=>app.party.net.pending.size===1)
    if(!process.env.FAST)await shot(host,'admission')
    await host.locator('[data-action^="party-admit-"]').first().click()
    await click(guest,'ready')
    await wait(host,()=>app.party.net.roster.drivers[1]?.ready)
    await click(host,'mode')
    await wait(guest,()=>app.party.setup.mode===1&&!app.party.net.roster.drivers[1].ready)
    await click(guest,'ready')
    await wait(host,()=>app.party.net.roster.drivers[1].ready)
    await host.evaluate(()=>document.querySelector('.partyStack').scrollTop=0)
    if(!process.env.FAST)await shot(host,'party')
    if(!process.env.FAST)await shot(guest,'ready')
    await click(host,'start')
    await wait(host,()=>state.pair?.racing)
    await host.keyboard.down('w')
    await wait(guest,()=>state.pair?.racing&&!app.party.locked)
    await wait(host,()=>state.pair?.racing&&!app.party.locked)
    console.log('Shared countdown finished')
    await wait(guest,()=>state.pair.peer.active&&state.pair.peer.d>1)
    await host.keyboard.up('w')
    await wait(host,()=>game.trafficPool.size>0)
    await wait(guest,()=>game.trafficPool.size>0)
    console.log('Remote car positions',await guest.evaluate(()=>[state.d,state.pair.peer.d,game.trafficPool.size]))
    console.log('In-view labels',await host.locator('.partyTag').allTextContents())
    await shot(host,'drive')
    await host.keyboard.press('o')
    await click(host,'reset')
    await wait(guest,()=>!state.pair&&app.menu.page==='party')
    await click(host,'confirm')
    await click(host,'leave')
    await wait(guest,()=>!app.party.net)
    console.log('Back in lobby and disbanded')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
