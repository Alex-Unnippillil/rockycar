import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Drive,TICK} from '../src/drive.js'
import {Nitro,RoadGoals,delay,fillTime,burnTime} from '../src/nitro.js'
import {garage,proxyFor} from '../src/vehicles.js'
import {vehicleData} from '../src/motor.js'
import {readFile} from 'node:fs/promises'
const full={throttle:1,nitro:1}
const ready={vel:35,gear:3}
test('Burn, lockout and passive recharge are independent of refresh rate',()=>{
  for(const hz of [30,60,120,144,240]){
    const n=new Nitro()
    for(let i=0;i<hz*burnTime;i++)n.step(ready,full,1/hz)
    assert.equal(n.charge,0)
    n.step(ready,full,delay)
    assert.equal(n.charge,0)
    n.step(ready,full,fillTime/2)
    assert(!n.active)
    assert(Math.abs(n.charge-.5)<1e-6)
    n.step(ready,{},fillTime/2)
    assert.equal(n.charge,1)
    n.step(ready,full,TICK)
    assert(n.active)
  }
})
test('Tap boost toggles on rising edges, cuts on braking and never fires in reverse or cruise',()=>{
  const n=new Nitro(),s={...ready,tapNitro:true}
  for(const nitro of [1,1,0,0,1,0,1]){
    n.step(s,{...full,nitro},TICK)
  }
  assert(n.active)
  n.step(s,{...full,brake:.5},TICK)
  assert(!n.active&&!n.latched&&!n.power)
  for(const stop of [{autopilot:true},{gear:-1},{wrecked:true},{finished:true},{vel:1}]){
    n.step(s,{},TICK)
    n.step({...s,...stop},full,TICK)
    assert(!n.active)
  }
})
test('Each of the six cars gets measurable extra acceleration, no free charge on repair or swap',()=>{
  for(const [i,model] of garage.entries()){
    const run=nitro=>{
      const s=new Drive()
      s.trafficEnabled=false
      s.select(i);s.reset()
      assert.equal(s.car.id,model.id)
      s.vel=39;s.wetness=0;s.setRatio(true)
      for(let j=0;j<135;j++)s.tick({throttle:1,nitro})
      return s
    }
    const boost=run(1),plain=run(0)
    assert(boost.vel>plain.vel+.35,model.id+' '+boost.vel+' vs '+plain.vel)
    const level=boost.nitro.charge
    boost.recover();boost.select((i+1)%garage.length)
    assert(level<.8&&boost.nitro.charge===level)
    assert(!boost.nitro.active)
  }
})
test('Road goals advance, reward charge, skip unavailable traffic and exclude assisted driving',()=>{
  const s=new Drive(),g=new RoadGoals()
  s.started=true;s.d=350;s.nitro.charge=0;s.autopilot=true
  g.advance(s,0,TICK)
  assert.equal(g.round,0)
  s.autopilot=false;g.advance(s,0,TICK)
  assert.equal(g.round,1);assert.equal(s.nitro.charge,.35)
  s.vel=35;g.advance(s,s.d,2.8);g.breakChain()
  assert.equal(g.progress,0)
  g.advance(s,s.d,3)
  assert.equal(g.kind,2)
  g.pass();g.advance(s,s.d,TICK)
  assert.equal(g.round,3);assert.equal(s.nitro.charge,1)
  s.trafficEnabled=false;g.next(s,2);assert.equal(g.kind,0)
})
test('Summit cars have independent detailed bodies, working caliper islands and reflection meshes',async()=>{
  const original=globalThis.fetch
  globalThis.fetch=async path=>new Response(await readFile(new URL('../public/'+path,import.meta.url)))
  try{
    for(const i of [3,4,5]){
      const [v,r,base]=await Promise.all([vehicleData(i),vehicleData(proxyFor(i),true),vehicleData(i-3)])
      assert.equal(v.label,garage[i].name);assert.equal(v.slot,i)
      assert.equal(r.label,v.label);assert.equal(r.id,v.id)
      assert(v.calipers&&v.body.index.count>300000)
      assert.notEqual(v.body.index.count,base.body.index.count)
      assert.notEqual(v.wheel.index.count,base.wheel.index.count)
      for(const dim of ['offset','frontRadius','front','radius','rear','tail'])assert.equal(v[dim],r[dim])
    }
  }finally{globalThis.fetch=original}
})
