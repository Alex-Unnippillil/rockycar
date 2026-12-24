import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {Scene,Texture} from 'three'
import {Drive} from '../src/drive.js'
import {speedSites,SpeedChecks,eligible,matches,nearbySite} from '../src/world/canada/radar.js'
import {SpeedBoard,boardSite} from '../src/world/canada/speed-board.js'
import {perches,VergeFlight} from '../src/world/canada/flight.js'
import {Valley,decodeRanges,ridgeHorizon} from '../src/world/canada/relief.js'
import {canada} from '../src/world/world-registry.js'
import {RAIL,widening,bridges,towns,tunnels,ranges} from '../src/route.js'
import {roadSigns} from '../src/sign-sites.js'
import {railKind} from '../src/rails.js'
import {profiles,screenScale,keepProbe,steadyReflection} from '../src/fidelity.js'
import {resolutionPlan,nextScale} from '../src/driving-resolution.js'
import {Nitro} from '../src/nitro.js'

test('All radar sites clear the rail, existing signs, bridge approaches and tunnel portals',{skip:!canada},()=>{
  const board=new SpeedBoard({},new Texture())
  assert.equal(speedSites.length,14)
  for(const site of speedSites){
    const {x,pos,yaw}=boardSite(site)
    assert(pos.toArray().every(Number.isFinite)&&Number.isFinite(yaw))
    assert(x-.714>RAIL+widening(site.d))
    assert(![bridges,towns,tunnels].some(v=>ranges(site.d,v,56)))
    assert(!roadSigns.some(sign=>sign.side===1&&Math.abs(sign.d-site.d)<20))
    assert.equal(nearbySite(site.d-181),site)
    const s={mode:'drive',d:site.d-30,started:true,goalsEnabled:true,kmh:site.target}
    board.update(s)
    assert(board.visible&&board.site===site)
    assert.equal(board.material.uniforms.display.value.y,1)
    board.update({...s,kmh:site.target+6})
    assert.equal(board.material.uniforms.display.value.y,0)
    assert(matches(site,site.target-5.4)&&!matches(site,site.target-5.6))
    assert(matches(site,site.target+5.4)&&!matches(site,site.target+5.6))
  }
})
test('A real 120 Hz crossing pays once and survives coasting back across the same line',{skip:!canada},()=>{
  const events=[]
  const s=new Drive((name,data)=>{if(name==='speedCheck')events.push(data)})
  s.trafficEnabled=false
  s.reset(573.8)
  s.vel=25
  s.nitro.charge=.31;s.nitro.cooldown=1
  for(let j=0;j<10;j++)s.tick()
  assert.equal(events.length,1)
  assert.equal(events[0].speed,90)
  assert.ok(Math.abs(s.nitro.charge-.56)<1e-6)
  const next=s.speedChecks.site
  s.d=573;s.speedChecks.advance(s,575)
  s.d=575;s.speedChecks.advance(s,573)
  assert.equal(events.length,1)
  s.recover()
  assert.equal(s.speedChecks.streak,0)
  assert.equal(s.speedChecks.site,next)
})
test('Targets grant exact or close bonuses, cap at a full tank, and skip disabled or non-driving modes',()=>{
  const hits=[]
  const trial=new SpeedChecks(0)
  const s={mode:'drive',started:true,goalsEnabled:true,vel:24,nitro:new Nitro(),event:(_,d)=>hits.push(d)}
  s.nitro.charge=.51
  for(const diff of [4,0,-3,19]){
    const {d,target}=trial.site
    s.d=d+.01;s.kmh=target+diff
    trial.advance(s,d-.04)
  }
  assert.deepEqual(hits.map(h=>[h.streak,Math.round(100*h.gain)]),[[1,15],[2,25],[3,9],[0,0]])
  assert.equal(trial.hits,3)
  for(const extra of [{autopilot:true},{pair:{}},{mode:'sprint'},{mode:'race'},{mode:'courier'},
      {goalsEnabled:false},{started:false},{finished:true},{wrecked:true}]){
    const {d,target}=trial.site
    const sample={...s,...extra,d,kmh:target}
    assert(!eligible(sample))
    trial.advance(sample,d-.2)
  }
  trial.advance({...s,d:24000},0)
  assert.equal(trial.site,undefined)
  assert.equal(hits.length,4)
})
test('Flocks launch from real posts, clear the lane before crossing it and react earlier to beams',{skip:!canada},()=>{
  for(const d of perches){
    const f=new VergeFlight()
    f.update(d-72,10,16,false)
    assert.equal(f.launch,Infinity)
    f.update(d-72,10,16,true)
    assert.equal(f.launch,10)
    for(let i=0;i<4;i++){
      const rest=f.pose(i,10,{})
      assert.equal(railKind(rest.d,1),1)
      assert.equal(rest.d%4,0)
      assert.equal(rest.fold,1)
      for(let step=0;step<70;step++){
        const p=f.pose(i,10+step/10,{})
        if(Math.abs(p.l)<4.68)assert(p.y>5)
        assert(p.scale>=0&&p.scale<=.83)
        assert(Object.values(p).every(Number.isFinite))
      }
    }
    f.update(d-74,1,0,false)
    assert.equal(f.launch,Infinity)
  }
})
test('Flock motion uses simulated seconds and is stable across display rates',()=>{
  const run=rate=>{
    const f=new VergeFlight()
    for(let i=0;i<=rate*2;i++)f.update(144+i*25/rate,i/rate,25,false)
    return f.pose(1,2,{})
  }
  const ref=run(60)
  for(const fps of [30,120,144,240]){
    const sample=run(fps)
    for(const key in ref)assert.ok(Math.abs(ref[key]-sample[key])<1e-7,key)
  }
})
test('Requested minimums protect a high-refresh drive within the display and profile budgets',()=>{
  for(const [w,h,dpr,index,minimum,want] of [[3840,2160,1,5,2,1080],[3840,2160,1,5,3,1440],
      [3840,2160,1,5,4,2160],[1920,1080,2,5,3,1440],[1080,1920,1,3,3,1080],
      [1280,720,1,3,3,720],[3840,2160,1,0,4,1086]]){
    const view=profiles[index],plan=resolutionPlan(view,w,h,dpr,240,minimum)
    const scale=nextScale(plan.floor,plan,{seconds:1,steady:10},240,65)
    const factor=screenScale(w,h,dpr,scale,view.pixels)
    assert(Math.abs(Math.min(w,h)*factor-want)<2)
    assert(plan.floor<=plan.initial&&plan.initial<=plan.maxScale)
    assert(factor*factor*w*h<view.pixels+1)
  }
})
test('Only steady high-refresh motion reuses a reflection across the extra interval',()=>{
  assert(keepProbe(1/144,.021,.53,.01))
  assert(steadyReflection(1/144,.021,.53,.01,0,1,0))
  for(const [dt,age,d,l] of [[0,.02,.4,.01],[1/60,.02,.32,.01],[1/144,.031,.4,0],[1/144,.021,1.3,0],[.004,.012,0,.11]]){
    assert(!keepProbe(dt,age,d,l))
    assert(!steadyReflection(dt,age,d,l,0,1,0))
  }
  for(const [a,b,c] of [[.011,1,0],[.001,.998,0],[0,1,.23]])assert(!steadyReflection(.006,.022,.5,0,a,b,c))
})
test('Baked sun horizons match a fresh slope trace and the fir belt is bounded',{skip:!canada},()=>{
  const bytes=readFileSync('public/models/ranges-ca.bin')
  const survey=decodeRanges(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length))
  for(const [i,side] of [-1,1].entries()){
    const slopes=ridgeHorizon(side,survey[i],1/16)
    assert.deepEqual(survey.horizons[i],slopes)
    assert(slopes.some(y=>y>198)&&slopes.some(y=>y===0))
  }
  const v=new Valley(new Scene(),{},survey)
  const belt=v.firs,geo=belt.geometry
  assert(geo.attributes.position.array.every(Number.isFinite))
  assert.equal(geo.index.count%6,0)
  assert(geo.index.count/6>20000)
  for(let d=0;d<=24000;d+=64){
    belt.update(d,profiles[5],true)
    const {start,count}=geo.drawRange
    assert(start>=0&&count>=0&&count%6===0&&start+count<=geo.index.count)
  }
})
