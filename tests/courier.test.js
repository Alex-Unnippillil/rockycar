import test from 'node:test'
import assert from 'node:assert/strict'
import {Drive,TICK} from '../src/drive.js'
import {Courier,lane,halfBay,serviceTime} from '../src/courier.js'
import {deliveries,depots} from '../src/world/canada/depots.js'
import {EventBook,SprintBook,medal} from '../src/sprints.js'
import {ranges,clamp,tunnels,bridges,heading,roadPoint,terrainHeight,altitude,bank,stationYard} from '../src/route.js'
import {canada} from '../src/world/world-registry.js'
import {lookouts,landmarkView} from '../src/lookouts.js'
import {roadData} from '../src/road.js'
import {reusePavement} from '../src/fidelity.js'
import {Journey} from '../src/journey.js'

const gas={turn:0,throttle:1,brake:0,hand:0}
const hold={turn:0,throttle:0,brake:1,hand:0}

test('Every courier route is drivable in every car using steering, throttle and brakes',()=>{
  const book=new EventBook(true,'courier')
  for(const route of deliveries)for(let id=0;id<6;id++){
    const s=new Drive()
    s.weather=0;s.select(id);s.reset(route.start,'courier')
    const run=s.courier
    assert.equal(book.best(route,s.car.id),0)
    assert.equal(book.finish(s),false)
    // Use the touring line, slowing at the two stations. No teleporting,
    // changes to velocity, artificial steering assists or skipped corners.
    for(let i=0;i<110/TICK&&!s.finished;i++){
      const input=s.pace(),distance=run.next-s.d
      const target=Math.min(48,Math.sqrt(Math.max(0,10*(distance-.1))))
      if(distance<1.3||run.dwell>0||target<s.vel+.9){
        input.throttle=0
        input.brake=distance<1.3||run.dwell>0?1:clamp(.48+(s.vel-target)*.32,.01,1)
      }else if(target>s.vel+1.8&&distance<20){input.throttle=.23;input.brake=0}
      s.tick(input)
    }
    const label=route.name+' '+s.car.name
    assert(s.finished&&!s.wrecked,label)
    assert.equal(s.penalty,0,label)
    assert.equal(run.stops.length,2,label)
    assert.equal(run.bonus,4,label)
    assert.notEqual(medal(route,run.result(s)),'Finished',label)
    assert(book.finish(s))
    const best=run.result(s)
    s.runTime+=1
    assert.equal(book.finish(s),false)
    assert.equal(book.best(route,s.car.id),best)
  }
})
test('Loading is consecutive, only in the right lane, independent of refresh and safe on held brake',()=>{
  const events=[]
  const s=new Drive(e=>events.push(e))
  s.reset(deliveries[0].start,'courier')
  s.tick(hold,1)
  assert.equal(s.runTime,0)
  assert.equal(s.nearby.length,0)
  assert.equal(s.toggleCruise(),false)
  s.tick(gas)
  s.select(2)
  assert.equal(s.vehicleId,0)
  s.d=s.courier.next
  s.l=-1.4
  s.tick({...hold,hand:1},1)
  assert.equal(s.courier.dwell,0)
  s.l=lane
  s.tick(hold,.27)
  assert.ok(s.courier.dwell>0)
  s.impact(1.7,1)
  s.tick(hold,.14)
  assert.equal(s.courier.dwell,0)
  s.hitTimer=0
  s.nitro.charge=0;s.nitro.cooldown=1
  s.tick(hold,serviceTime-.02)
  assert.equal(s.courier.stops.length,0)
  s.tick(hold,1)
  assert.equal(s.courier.stops.length,1)
  assert.equal(s.gear,1)
  assert.equal(s.reverseHold,0)
  assert.ok(s.nitro.charge>=.5)
  assert.equal(events.filter(n=>n==='pickup').length,1)
  s.tick(gas,.26)
  assert.equal(s.courier.holdBrake,false)
  assert.ok(s.vel>0)
})
test('Overshooting never counts as delivery. Recovery returns behind the current stop and clears partial progress',()=>{
  const s=new Drive()
  s.reset(deliveries[1].start,'courier')
  s.tick(gas,1)
  const run=s.courier
  s.d=run.route.end
  s.tick(hold,.3)
  assert(!s.finished)
  assert.match(run.cue(s),/Reverse/)
  s.recover()
  assert.equal(s.penalty,3)
  assert.equal(s.d,run.next-32)
  s.d=run.next-halfBay+1
  // Recovery retains some velocity. Brake to a stop before timing the dwell.
  s.tick(hold,1.5)
  assert.equal(run.stops.length,1)
  assert.equal(run.bonus,0)
  s.d=run.next;s.tick(hold,.25)
  assert(run.dwell>0)
  s.recover()
  assert.equal(run.dwell,0)
  s.tick(hold,1)
  assert(s.finished)
  assert.equal(s.sectorTimes.length,0)
  assert.equal(run.bonus,2)
  s.reset(s.d,'drive')
  assert.equal(s.courier,null)
  assert(s.nearby.length)
})
test('Courier times cannot overwrite free drive bookmarks or sprint records',()=>{
  const old=globalThis.localStorage
  const data=new Map()
  globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}
  try{
    const s=new Drive(),journey=new Journey()
    journey.begin(s)
    s.d=490;s.started=true;journey.checkpoint(s,true)
    assert.equal(journey.saved,490)
    s.reset(deliveries[2].start,'courier')
    journey.begin(s)
    s.tick(gas,1);s.d+=300
    journey.checkpoint(s,true)
    assert.equal(journey.option(s),0)
    s.finished=true
    journey.finish(s)
    assert.equal(journey.saved,490)
    const book=new EventBook(false,'courier')
    s.runTime=55
    assert(book.finish(s))
    assert.equal(new EventBook(false,'courier').best(s.courier.route,s.car.id),55)
    assert.equal(new SprintBook().best(s.courier.route,s.car.id),0)
  }finally{if(old)globalThis.localStorage=old;else delete globalThis.localStorage}
})
test('All six buildings and windsocks are in the road packets with safe approaches and landmark cameras',{skip:!canada},()=>{
  assert.equal(depots.length,new Set(depots).size)
  for(const d of depots){
    assert(!ranges(d,tunnels,30)&&!ranges(d,bridges,30))
    const site=lookouts.find(s=>s.d===d-20&&s.view==='depot')
    assert(site)
    const view=landmarkView(site)
    assert.equal(view.bearing,heading(d))
    assert(view.target.distanceTo(roadPoint(d))<19)
    const works=roadData(80*Math.floor(d/80)).find(v=>v.name==='hard').packet
    const p=roadPoint(d)
    let sleeve=0
    for(let i=0;i<works.uv.length;i+=2){
      if(works.uv[i]!==-5.5)continue
      sleeve++
      const j=i*1.5
      assert(works.position[j+1]>p.y+5)
    }
    assert.equal(sleeve,400)
    assert(works.far<works.index.length)
    assert(works.position.every(Number.isFinite))
    assert(works.index.every(i=>i*3<works.position.length))
  }
})
test('Station steps and platforms stay on cleared terrain without moving the high bank beyond the lot',{skip:!canada},()=>{
  for(const d of depots){
    const floor=altitude(d)+bank(d)*9+.12
    for(const offset of [-6,-3,0,3,6])for(const x of [6.24,7.19,8.35,13.43,20.64]){
      assert(Math.abs(terrainHeight(d+offset,x)-floor)<.001)
    }
    assert(stationYard(d,7.1))
    assert(!stationYard(d,-8)&&!stationYard(d,4)&&!stationYard(d+16,12))
  }
})
test('Road re-projection is sub-frame only and never spans camera cuts, rolls, drifts or skipped time',()=>{
  for(const fps of [90,120,144,240])assert(reusePavement(1/fps,.4,.01,.003,-1,.1))
  for(const dt of [1/60,1/30,0,-1,NaN])assert(!reusePavement(dt,.01,0,0,1,0))
  for(const change of [[1,0,0,1,0],[0,.14,0,1,0],[0,0,.03,1,0],[0,0,0,.99,0],[0,0,0,1,.5]]){
    assert(!reusePavement(.007,...change))
  }
})
test('Braking cues react to grip, approach speed and lane',()=>{
  const job=new Courier(deliveries[0].start)
  const s={vel:24,d:job.next-61,l:2.1,traction:1,wetness:0}
  assert.equal(job.cue(s),'Pick up')
  s.traction=.67;s.wetness=1
  assert.equal(job.cue(s),'Brake now')
  s.d=job.next;s.l=-1.7
  assert.equal(job.cue(s),'Move right')
})
