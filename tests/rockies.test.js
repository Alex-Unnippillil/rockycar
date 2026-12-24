import {Freight} from '../src/world/canada/freight.js'
import {railStations,fireTowers,granaries,marinas,landmarkClearing} from '../src/world/canada/route.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {LENGTH,STAGE,CHUNK,PAVE,RAIL,sections,finishName,roadPoint,altitude,curve,grade,bank,terrainHeight,channel} from '../src/route.js'
import {reaches,pads,crossings,sheds} from '../src/world/canada/route.js'
import {railway} from '../src/world/canada/structures.js'
import {Scene} from 'three'
import {summit,waterGrid,Valley} from '../src/world/canada/relief.js'
import {readScene,defaults} from '../src/world/inspector.js'
import {lookouts} from '../src/lookouts.js'
import {scatter,STRIDE} from '../src/scatter.js'
import {Drive} from '../src/drive.js'
import {roadSigns} from '../src/sign-sites.js'
import {faces} from '../src/sign-layout.js'
import {climate,weatherNames} from '../src/climate.js'
import {world} from '../src/world/world-registry.js'

test('The compressed corridor has six destinations and twelve travel points',()=>{
  assert.equal(world.id,'canada')
  assert.deepEqual([LENGTH,STAGE,CHUNK,PAVE,RAIL],[24000,4000,80,4.25,4.68])
  assert.deepEqual(sections.map(s=>s.start),[0,4000,8000,12000,16000,20000])
  assert.equal(finishName,'Revelstoke')
  assert.equal(lookouts.length,12)
  for(const item of lookouts)assert(item.d>=0&&item.d<LENGTH&&item.section===sections[Math.floor(item.d/STAGE)].name)
})
test('Route and verge lines advance monotonically, with finite pitches and banking',()=>{
  let prev=roadPoint(-1)
  const last=[Infinity,Infinity]
  for(let d=0;d<=LENGTH;d++){
    const p=roadPoint(d)
    assert(p.z<prev.z&&Math.abs(p.distanceTo(prev)-1)<1e-6)
    assert(Math.abs(grade(d))<.125&&Math.abs(curve(d))<.018&&Math.abs(bank(d))<.06)
    for(const [i,x] of [-5.7,5.7].entries()){
      const q=roadPoint(d,x)
      assert(q.z<last[i]);last[i]=q.z
      assert(Number.isFinite(terrainHeight(d,x)))
    }
    prev=p
  }
})
test('Seventeen finite water bodies stay clear of the road and have submerged beds',()=>{
  assert.equal(reaches.length,17)
  for(const [a,b] of reaches)for(let d=a;d<=b;d++){
    const r=channel(d)
    assert(r.left<=r.right&&r.right<27)
    assert(altitude(d)-r.level>6)
    if(r.fade===1)assert(terrainHeight(d,-r.center)<r.level)
  }
  const g=waterGrid()
  assert(g.attributes.position.array.every(Number.isFinite))
  g.dispose()
})
test('Treelines and ridge relief remain reproducible on a return trip',()=>{
  for(const i of [0,62,114,169,230,289]){
    const first=scatter(i)
    scatter(54)
    assert(first.every(Number.isFinite))
    assert.deepEqual(scatter(i),first)
  }
  assert.equal(summit(6000,-810,83),summit(6000,-810,83))
  assert.notEqual(summit(6000,-810,83),summit(6000,-810,12))
})
test('Foundations seat below all four building corners',()=>{
  for(const d of pads)for(const z of [-5.45,5.45])for(const x of [11,20]){
    const base=altitude(d)+bank(d)*9+.12
    const y=terrainHeight(d+z,x)
    assert(y>=base-1.1&&y<=base+.3,'Foundation at '+d+' offset '+x+' gap '+(base-y))
  }
})
test('Structures clear the travel lanes and warning fixtures stay outside gallery walls',()=>{
  for(const d of [...crossings,...sheds]){
    const half=sheds.includes(d)?27:11
    assert(!roadSigns.some(s=>Math.abs(s.d-d)<half))
    for(let j=-half;j<half;j++)assert(altitude(d+j)+6.1-roadPoint(d+j+2,PAVE).y>5.3)
  }
  for(const d of [9124,17988]){
    const t=railway(d)
    assert(t.level>channel(d).level&&altitude(d)-t.level>=13)
    assert(t.left< -channel(d).center-channel(d).width)
  }
})
test('The Highway 1 board, provincial boundary and all six advance signs are present',()=>{
  const destinations=roadSigns.filter(s=>s.boards[0].kind==='direction')
  const signs=destinations.map(s=>faces[s.boards[0].cell].label)
  for(const title of ['WEST','BRITISH COLUMBIA','REVELSTOKE','CANMORE','ROGERS PASS'])assert(signs.includes(title))
  for(let i=0;i<6;i++){
    const s=destinations.find(s=>s.boards[0].cell===9+i)
    assert(s.d<(i+1)*STAGE&&s.d>(i+1)*STAGE-460)
  }
})
test('Recovery returns cars to the right lane in every streamed chunk',()=>{
  const s=new Drive()
  for(let i=0;i<300;i++){
    s.reset(i*80+40);s.l=-3.74;s.recover()
    assert(s.l>0&&s.l<PAVE&&s.d>=0&&s.d<=i*80+40&&Number.isFinite(s.vel))
  }
})
test('Weather fronts repeat, tunnels mask snow, and frozen stops take longer',()=>{
  assert.equal(weatherNames.length,13)
  for(let d=0;d<LENGTH;d+=173)for(let season=0;season<4;season++){
    const conditions=climate({season},0,d)
    assert.deepEqual(conditions,climate({season},0,d))
    assert(conditions.traction>.5&&conditions.traction<=1)
  }
  assert.equal(climate({season:2},11,16500).snow,0)
  const distances=[3,2,10,12].map(weather=>{
    const s=new Drive()
    s.weather=weather;s.trafficEnabled=false;s.reset(115);s.vel=23;s.rpm=Math.max(955,s.setRatio(true))
    while(s.vel>1&&s.time<6)s.tick({brake:1})
    assert(s.vel<=1)
    return +(s.d-115).toFixed(2)
  })
  console.log('Dry, rain, snow and freezing braking distances in metres',distances)
  assert(distances[0]<distances[1]&&distances[1]<distances[2]&&distances[2]<distances[3])
})
test('Scene files enforce the version, world and control bounds',()=>{
  const json={world:'canada',version:1,values:defaults()}
  assert.deepEqual(readScene(JSON.parse(JSON.stringify(json))),defaults())
  for(const changes of [{world:'unknown'},{version:2},{values:{...defaults(),distance:-2}},{values:{...defaults(),seed:Infinity}}])
    assert.throws(()=>readScene({...json,...changes}))
})

test('Both ranges keep their lee slopes, wet beds and reflected shores on the same survey',()=>{
  const scene=new Scene(),valley=new Valley(scene,{})
  const {shores,deck,position}=valley.water.geometry.attributes
  assert.equal(shores.count,position.count)
  assert.equal(deck.count,position.count)
  for(let i=0;i<position.count;i++){
    assert.ok(shores.getX(i)>0&&shores.getZ(i)>0&&shores.getY(i)>=6&&shores.getW(i)>=6)
    assert.ok(Math.abs(Math.hypot(deck.getX(i),deck.getY(i))-1)<1e-6)
    assert.ok(deck.getW(i)>=0)
  }
  for(const m of valley.sides){
    const {position,relief}=m.geometry.attributes
    assert.equal(position.count,relief.count)
    assert.ok(position.array.every(Number.isFinite))
    assert.ok(relief.array.some(v=>v>220))
    for(let i=0;i<relief.count;i++)assert.equal(relief.getX(i)*relief.getY(i),0)
  }
  const {position:p,mask}=valley.sides[0].geometry.attributes
  const {start,pitch,columns}=valley.sides[0].geometry.userData.survey
  for(let i=0;i<p.count;i++){
    const r=channel(start+pitch*Math.floor(i/columns))
    if(r?.fade===1&&-mask.getY(i)>=r.left&&-mask.getY(i)<=r.right)
      assert.ok(p.getY(i)<r.level)
  }
})

test('Firs across the Bow, Lake Louise and Kicking Horse stay out of the water and within budget',()=>{
  for(const chunk of [73,178,223,224,225,226,227,228]){
    const sites=scatter(chunk)
    let count=0
    for(let i=0;i<sites.length;i+=STRIDE){
      if(sites[i+19]!==17)continue
      const d=sites[i+15]
      if(sites[i+12]-roadPoint(d).x>=-50)continue
      const creek=channel(d)
      if(creek)assert.ok(sites[i+13]>creek.level+1.79)
      assert.ok(sites[i+7]>=12&&sites[i+7]<20)
      assert.equal(sites[i+11],1)
      count++
    }
    assert.ok(count>30&&count<=89)
  }
})

test('Freight stays on the rails across both spans, rewinds and leaves the view',()=>{
  const train=new Freight({})
  assert(train.geometry.attributes.position.array.every(Number.isFinite))
  assert(train.geometry.index.count/3<13000)
  for(const d of railStations){
    const {level,left,right}=railway(d)
    train.update(d,0)
    assert(train.visible)
    const p=train.position.clone(),edges=train.material.uniforms.mouths.value
    assert(Math.abs(edges.y-edges.x-(right-left))<.001)
    train.update(d,1)
    assert(Math.abs(train.position.distanceTo(p)-12.8)<.001)
    assert.equal(train.position.y,level+1.023)
    train.update(d,0)
    assert(train.position.equals(p))
  }
  train.update(0,4)
  assert(!train.visible)
})

test('Landmarks have cleared approaches and the docks sit in open water',()=>{
  for(const [d,l] of [...granaries,...fireTowers])assert(landmarkClearing(d,l))
  for(const d of marinas){
    const water=channel(d)
    assert.equal(water.fade,1)
    assert(landmarkClearing(d-35,-12))
    assert(terrainHeight(d,water.right-17)<water.level)
    assert(Array.from({length:19},(_,i)=>terrainHeight(d,water.right+i)).some(h=>h>=water.level+.32))
  }
})
