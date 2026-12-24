import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {Drive,TICK} from '../src/drive.js'
import {canada} from '../src/world/world-registry.js'
import {passSeconds,passCharge} from '../src/world/canada/slipstream.js'
import {packedModels} from '../src/asset.js'
import {download} from '../src/download.js'
import {vehicleData} from '../src/motor.js'
import {garage,proxyFor} from '../src/vehicles.js'
import {interiorFirst,photoView} from '../src/photo-views.js'
import die from '../src/alta.json' with {type:'json'}

const local={skip:!canada}
const quiet={brake:0,hand:0,throttle:.4,turn:0}
function lane(){
  const events=[]
  const s=new Drive((key,data)=>events.push([key,data]))
  s.started=true;s.vel=25;s.gear=3;s.d=40
  s.nitro.charge=.12;s.nitro.cooldown=10
  const t=s.nearby.find(t=>t.sign===1)
  s.l=t.l;t.speed=19;t.d=s.d+28
  s.nearby=[t]
  return {s,t,events}
}
function charge(s,hz=120){
  for(let n=0;n<Math.ceil(1.1*hz);n++)s.draft.advance(s,quiet,1/hz)
}

test('A slingshot pays only after the same vehicle is cleared, once, across refresh rates',local,()=>{
  for(const hz of [30,60,120,144,240]){
    const {s,t,events}=lane()
    charge(s,hz)
    assert.equal(s.draft.remaining,passSeconds)
    assert.equal(s.draft.strength,1)
    s.l=-1.5;s.d=t.d+.65
    s.updateTraffic(0)
    assert.equal(s.cleanPasses,1)
    assert(s.draft.alongside)
    s.draft.advance(s,quiet,TICK)
    assert.equal(s.draft.strength,0)
    assert.equal(s.nitro.charge,.12+.22)
    s.d=t.d+8
    for(let i=0;i<3;i++)s.draft.advance(s,quiet,TICK)
    assert.equal(s.nitro.charge,.12+.22+passCharge)
    assert.equal(events.filter(([e])=>e==='draftPass').length,1)
    assert.equal(s.draft.leader,null)
  }
})
test('No wake behind a wreck, very close or oncoming car, or in assisted and timed play',local,()=>{
  for(const props of [{sign:-1},{d:48},{d:101},{speed:0},{l:-2},{active:false},{wrecked:true},{remote:true},{passed:true}]){
    const {s,t}=lane();Object.assign(t,props);charge(s)
    assert.equal(s.draft.progress,0)
    assert.equal(s.draft.strength,0)
  }
  for(const props of [{autopilot:true},{mode:'trial'},{pair:{}},{goalsEnabled:false},{hitTimer:.1},{trafficEnabled:false},{gear:-1}]){
    const {s}=lane();charge(s);Object.assign(s,props);s.draft.advance(s,quiet,TICK)
    assert.equal(s.draft.leader,null)
  }
})
test('A missed window, wrong car, brake, repair, car swap or collision cancels the extra award',local,()=>{
  for(const action of ['expire','wrong','brake','recover','select','crash','cruise']){
    const {s,t,events}=lane();charge(s)
    s.draft.crossed(action==='wrong'?{}:t)
    if(action==='expire')for(let i=0;i<750;i++)s.draft.advance(s,quiet,TICK)
    if(action==='brake')s.draft.advance(s,{brake:1},TICK)
    if(action==='recover')s.recover()
    if(action==='select')s.select(1)
    if(action==='crash')s.notifyContact({other:t,traffic:true,force:.1,point:[0,0,0],deltaV:1,side:1,penalty:0})
    if(action==='cruise')s.toggleCruise()
    s.d=t.d+8;s.draft.advance(s,quiet,TICK)
    assert(!events.some(([e])=>e==='draftPass'),action)
  }
})
test('Body drag decreases in the wake, with no extra engine thrust',local,()=>{
  const {s}=lane(),{s:other}=lane()
  other.goalsEnabled=false
  for(const car of [s,other])car.tick(quiet,TICK)
  assert(s.ride.power.resistance<other.ride.power.resistance)
  assert.equal(s.ride.power.drive,other.ride.power.drive)
})
test('A cutoff or corrupt shared pack is retried once for all consumers, without reusing bad data',async()=>{
  const pack={files:{a:[0,0,2],b:[0,2,3]},groups:[['./bank.bin',5,2]]}
  for(const fault of ['response','gzip','length','hang','connection']){
    const calls=[]
    const fetcher=async (url,{signal})=>{
      calls.push(url)
      if(calls.length===2)return new Response(gzipSync('ABCDE'))
      if(fault==='connection')throw TypeError('connection closed')
      if(fault==='response')return new Response('slow',{status:503})
      if(fault==='hang')return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error('aborted'))))
      return new Response(fault==='gzip'?'corrupt':gzipSync('BAD'))
    }
    const get=packedModels(pack,fetcher,(url,read)=>download(url,read,{delay:0,timeout:fault==='hang'?250:5000}))
    assert.deepEqual(await Promise.all(['a','b','a'].map(k=>get(k).then(r=>r.text()))),['AB','CDE','AB'])
    assert.equal(calls.length,2)
    assert.match(calls[1],/^\.\/bank\.bin\?retry=\d+$/)
  }
})
test('A missing versioned asset fails after one retry and offline blob addresses are kept intact',async()=>{
  const calls=[]
  const get=packedModels({files:{},loose:{cabin:'./cab.bin?v=new'}},async url=>{
    calls.push(url)
    return new Response('offline',{status:404})
  },(url,read)=>download(url,read,{delay:0}))
  await assert.rejects(get('cabin'),/404/)
  assert.equal(calls.length,2)
  assert.match(calls[1],/^\.\/cab\.bin\?v=new&retry=/)
  assert.equal(await download('blob:local',v=>v),'blob:local')
})
test('All twelve sports car packets carry the two-tone rear crest and the six player cars have matching hub inserts',async t=>{
  const original=globalThis.fetch
  t.after(()=>globalThis.fetch=original)
  globalThis.fetch=async path=>new Response(await readFile(new URL('../public/'+path,import.meta.url)))
  assert.equal(die.length,3)
  for(const id of garage.keys()){
    const view=photoView(interiorFirst-1,id%3)
    assert(view.badge&&view.radius>3.8)
    for(const lite of [false,true]){
      const car=await vehicleData(lite?proxyFor(id):id,lite)
      const {position:p,finish:f}=car.body.attributes
      const points=new Set()
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
        if(z>1.69&&Math.abs(x)<.062&&Math.abs(y-.683)<.035)points.add(f.getX(i))
      }
      assert(points.has(11)&&points.has(16),car.label+' rear insert')
      if(!lite){
        const {position:p,finish:f}=car.wheel.attributes,colors=new Set()
        for(let i=0;i<p.count;i++){
          if(p.getX(i)>.138&&Math.hypot(p.getY(i),p.getZ(i))<.021)colors.add(f.getX(i))
        }
        assert(colors.has(11)&&colors.has(16),car.label+' hub')
      }
    }
  }
})
