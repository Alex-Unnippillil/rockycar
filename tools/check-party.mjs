import {testIce,testArgs} from './test-ice.mjs'
// Real WebRTC sessions in four isolated Chromium browser contexts.
// Optionally set VITE_PARTY_SERVER to a private PeerServer before starting.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:0},plugins:[{
  name:'party-check',configureServer(server){
    server.middlewares.use('/check.html',(_req,res)=>{res.setHeader('Content-Type','text/html');res.end('<!doctype html><body>Party integration check</body>')})
  }
}]})
await server.listen()
const browser=await chromium.launch({args:testArgs,executablePath:process.env.CHROME,proxy:process.env.PARTY_PROXY?{server:process.env.PARTY_PROXY,bypass:'127.0.0.1,localhost'}:undefined})
const errors=[]
try{
  async function player(name,code,car){
    const p=await browser.newPage({ignoreHTTPSErrors:!!process.env.PARTY_PROXY})
    p.on('pageerror',e=>{errors.push(e.message);console.log(name,e.message)})
    p.on('console',m=>{if(m.type()==='error'||m.text().startsWith('pc '))console.log(name,m.text().split('?')[0].slice(0,135))})
    p.setDefaultTimeout(60000)
    await testIce(p)
    if(process.env.DEBUG_PARTY)await p.addInitScript(()=>window.debugNet=true)
    await p.goto(server.resolvedUrls.local[0]+'check.html')
    await p.evaluate(async ([name,code,car])=>{
      const {PartyNet}=await import('/src/party-net.js')
      const {newTicket}=await import('/src/private-link.js')
      const {PartyRoad}=await import('/src/party-road.js')
      const {Drive}=await import('/src/drive.js')
      window.s=new Drive(()=>{})
      s.select(car);s.reset()
      window.seen=new Set()
      window.net=new PartyNet({code,profile:{name,car,key:newTicket()},setup:code?null:{mode:0,sector:0,weather:0,sky:0},
        events:{
          change(){},end(reason){window.ended=reason},
          roster(r){
            if(!r.start){s.pair=null;return}
            if(!s.pair){s.pair=new PartyRoad(net.seat,r);s.reset(30+net.seat*9,'pair')}
            else s.pair.sync(r)
          },
          frame:t=>s.pair?.frame(s,{designs:Array(6).fill([0,0,1]),paints:Array(6).fill(2)},t,false),
          receive(id,f){if(s.pair?.receive(id,f,net.clock))seen.add(id)}
        }})
      net.begin()
      if(window.debugNet){
        let last=''
        setInterval(()=>{
          const m=JSON.stringify([net.open,net.closed,net.broker?.disconnected,net.offline>0,window.ended,net.attempts,...[...net.all].map(c=>[c.open,c.peerConnection?.iceConnectionState,c.peerConnection?.signalingState,c.raven.verified,c.raven.proving,c.raven.request])])
          if(last!==m)console.log('pc '+(last=m))
        },500)
      }
    },[name,code,car])
    return p
  }
  const host=await player('Host','',4)
  await host.waitForFunction(()=>net.open||net.closed)
  assert.equal(await host.evaluate(()=>net.open),true)
  const code=await host.evaluate(()=>net.code)
  console.log('Host online')
  const players=[host]
  for(const [name,car] of [['Ridge',4],['West',3],['Fir',5]]){
    const p=await player(name,code,car)
    players.push(p)
    await host.waitForFunction(()=>net.pending.size===1)
    await host.evaluate(()=>net.action('admit',[...net.pending.keys()][0]))
    await p.waitForFunction(()=>net.seat>0)
    await p.evaluate(()=>net.action('ready',true))
    console.log(name,'admitted')
  }
  await host.waitForFunction(()=>net.roster.drivers.every(d=>d.ready))
  await host.evaluate(()=>net.action('start'))
  for(const p of players){
    await p.waitForFunction(()=>seen.size===3)
    const ids=await p.evaluate(()=>[s.vehicleId,...s.pair.peers.map(d=>d.vehicleId)].sort())
    assert.deepEqual(ids,[3,4,4,5])
  }
  console.log('All four drivers received validated frames for all three other cars')
  const guest=players[2]
  await guest.evaluate(()=>{seen.clear();net.upstream.close()})
  await host.waitForFunction(()=>net.roster.drivers[2]?.online===false)
  await host.waitForFunction(()=>net.roster.drivers[2]?.online)
  await guest.waitForFunction(()=>!net.offline&&seen.size===3)
  assert.equal(await guest.evaluate(()=>net.seat),2)
  console.log('Reconnected to seat 2')
  await host.evaluate(()=>{net.action('reset');net.action('remove',2);net.action('lock')})
  await guest.waitForFunction(()=>window.ended==='removed')
  await players[1].waitForFunction(()=>net.roster.locked&&!net.running&&net.roster.drivers.length===3)
  await host.evaluate(()=>net.close())
  await players[1].waitForFunction(()=>window.ended==='ended')
  assert.deepEqual(errors,[])
  console.log('Rematch, removal, lock and disband verified')
}finally{await browser.close();await server.close()}
