import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
import {passingSections,passingSection,widening,pavedHalfWidth,edgeLine,bridges,tunnels,towns,ranges,clamp,heading} from '../src/route.js'
import {roadWidth} from '../src/contact.js'
import {roadData} from '../src/road.js'
import {scanGeometries,scanLocations,Outcrops} from '../src/world/canada/outcrops.js'
import {highlineMaps} from '../src/world/canada/materials.js'
import {Freight} from '../src/world/canada/freight.js'
import {windpumps,floatDocks,trussSpans,railStations,fireTowers,granaries,marinas,landmarkClearing} from '../src/world/canada/route.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {LENGTH,STAGE,CHUNK,PAVE,RAIL,sections,finishName,roadPoint,altitude,curve,grade,bank,terrainHeight,channel} from '../src/route.js'
import {reaches,pads,crossings,sheds} from '../src/world/canada/route.js'
import {railway} from '../src/world/canada/structures.js'
import {Scene} from 'three'
import {summit,waterGrid,Valley} from '../src/world/canada/relief.js'
import {readScene,defaults} from '../src/world/inspector.js'
import {lookouts,landmarkView} from '../src/lookouts.js'
import {scatter,STRIDE} from '../src/scatter.js'
import {Drive} from '../src/drive.js'
import {roadSigns} from '../src/sign-sites.js'
import {faces} from '../src/sign-layout.js'
import {climate,weatherNames} from '../src/climate.js'
import {world} from '../src/world/world-registry.js'

test('The compressed corridor has six destinations and twenty-one travel points',()=>{
  assert.equal(world.id,'canada')
  assert.deepEqual([LENGTH,STAGE,CHUNK,PAVE,RAIL],[24000,4000,80,4.25,4.68])
  assert.deepEqual(sections.map(s=>s.start),[0,4000,8000,12000,16000,20000])
  assert.equal(finishName,'Revelstoke')
  assert.equal(lookouts.length,21)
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
  for(const [d,l] of [...granaries,...fireTowers,...windpumps])assert(landmarkClearing(d,l))
  for(const d of marinas){
    const water=channel(d)
    assert.equal(water.fade,1)
    assert(landmarkClearing(d-35,-12))
    assert(terrainHeight(d,water.right-17)<water.level)
    assert(Array.from({length:19},(_,i)=>terrainHeight(d,water.right+i)).some(h=>h>=water.level+.32))
  }
})

test('Both lanes gain 40 cm in the open and taper continuously to the fixed structures',()=>{
  assert.equal(passingSections.length,10)
  let widened=0,full=0
  for(let d=0;d<=LENGTH;d+=2){
    const w=widening(d)
    assert(w>=0&&w<=.400001)
    if(w>.39999)full+=2
    if(w>0)widened+=2
    assert(Math.abs(w-widening(d+2))<.02001)
    assert.equal(widening(d+1),.5*(w+widening(d+2)))
    if(ranges(d,bridges,26)||ranges(d,tunnels,16)||ranges(d,towns,8))assert.equal(w,0)
    if(w>0){
      assert(Math.abs(roadWidth(d,1)-4.385-w)<1e-6)
      assert(Math.abs(roadWidth(d,-1)-4.647-w)<1e-6)
    }
    if(passingSection(d))assert(w>.3999)
    // Interpolate actual bank vertices. Sampling the height function
    // inside a triangle can miss soil showing through the edge line.
    for(const side of [-1,1]){
      const x=4.35+w,left=x<4.54?4.235:4.54,right=x<4.54?4.54:4.97
      const t=(x-left)/(right-left)
      const height=terrainHeight(d,side*left)*(1-t)+terrainHeight(d,side*right)*t
      assert(height<altitude(d)+bank(d)*x*side-.00117*x*x-.012,'shoulder at '+d)
    }
  }
  assert(widened>14000&&full>10600)
  assert(Math.abs(pavedHalfWidth(0)*2-9.3)<1e-6)
  assert.equal(pavedHalfWidth(730)*2,8.5)
})

test('Pavement, paint and kerbs share the same survey over a chunk boundary',()=>{
  for(const start of [0,560,640,720,4720,4800,15920,23920]){
    const data=roadData(start)
    const road=data.find(p=>p.name==='road').packet
    const {uv,position}=road
    for(let row=0;row<=CHUNK/2;row++){
      const d=start+2*row
      for(const column of [0,1,5,6]){
        const s=column>3?1:-1,i=row*7+column,x=uv[i*2]
        const inset=column===0||column===6?.648:.023
        assert(Math.abs(s*x-edgeLine(d)-inset)<1e-5)
        assert(roadPoint(d,x,-.00117*x*x).distanceTo(new Vector3().fromArray(position,i*3))<.002)
      }
    }
  }
})

test('All six cars can overtake at the same time as oncoming traffic, then return to lane',()=>{
  for(let id=0;id<6;id++){
    const s=new Drive()
    s.select(id);s.reset(4770)
    s.l=2.06;s.vel=32
    const van=s.traffic.find(t=>t.sign>0&&t.d>s.d)
    const car=s.traffic.find(t=>t.sign<0&&t.d>s.d)
    Object.assign(van,{d:s.d+36,l:2.12,speed:15,desired:15})
    Object.assign(car,{d:s.d+110,l:-2.12,speed:18,desired:18})
    s.traffic=[car,van];s.updateTraffic(0)
    let simultaneous=false
    for(let i=0;i<590;i++){
      const target=i<390?0:2.07
      s.tick({turn:clamp((target-s.l)*.466-s.lat*.108,-.963,.963),
        throttle:clamp(.24+(32-s.vel)*.361,0,1),brake:0,hand:0})
      if(Math.abs(van.d-s.d)<4.8&&Math.abs(car.d-s.d)<4.8){
        simultaneous=true
        assert(van.l-s.l>2.35&&s.l-car.l>2.35)
      }
      assert.equal(s.hitHistory.size,0)
    }
    assert(simultaneous&&s.l>1.73&&s.l<2.3&&van.d<s.d&&car.d<s.d)
    assert.equal(s.bestPasses,1)
    s.recover()
    assert.equal(s.cleanPasses,0)
    assert.equal(s.bestPasses,1)
  }
})

test('Photogrammetry meshes clear the barriers even at their widest vertex',()=>{
  const buffer=readFileSync('public/models/highline.bin')
  const data=buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.length)
  const models=scanGeometries(data),locations=scanLocations(),p=new Vector3()
  assert.equal(models.length,4)
  assert.throws(()=>scanGeometries(data.slice(0,-4)),/Incomplete/)
  for(const file of highlineMaps)assert.equal(readFileSync('public/surface/'+file).toString('ascii',8,12),'WEBP')
  for(const [id,g] of models.entries()){
    assert(g.index.count>6000&&g.index.count<15000)
    assert(locations[id].length>85)
    const {position,normal,uv}=g.attributes
    assert.equal(position.count,uv.count)
    assert.equal(position.count,normal.count)
    assert(g.index.array.every(x=>x<position.count))
    for(const {matrix,d} of locations[id]){
      const o=roadPoint(d),a=heading(d),s=Math.sin(a),c=Math.cos(a)
      let margin=Infinity
      for(let j=0;j<position.count;j++){
        p.fromBufferAttribute(position,j).applyMatrix4(matrix).sub(o)
        const x=Math.abs(p.x*c+p.z*s),f=p.x*s-p.z*c
        margin=Math.min(margin,x-(RAIL+widening(d+f)+.01*f*f))
      }
      assert(margin>.6,'scan '+id+' at '+d)
    }
  }
  const scene=new Outcrops({},data)
  for(const handheld of [false,true])for(let d=0;d<=LENGTH;d+=32){
    scene.update(d,handheld)
    for(const mesh of scene.children)assert(mesh.count<=mesh.instanceMatrix.count)
  }
})

test('The landmark cameras use surveyed locations, trusses stay on the bridge and pontoons clear the shore',()=>{
  const sites=lookouts.filter(s=>s.view)
  assert.equal(sites.length,9)
  for(const site of sites){
    const orbit=landmarkView(site)
    assert(orbit.target.toArray().every(Number.isFinite))
    assert(orbit.radius>12&&Number.isFinite(orbit.bearing))
    assert(orbit.target.distanceTo(roadPoint(site.d))<100)
  }
  for(const [start,end] of trussSpans){
    assert(bridges.some(([a,b])=>start>=a&&end<=b))
    assert.equal((end-start)%8,0)
    for(let d=start;d<=end;d+=8)assert(widening(d)<.001)
  }
  for(const d of floatDocks){
    assert(marinas.includes(d))
    const water=channel(d)
    for(const x of [-1.5,1.5])for(const z of [-3,3]){
      const h=terrainHeight(d-21.62+z,water.right-19.59+x)
      assert(h<water.level,'Ground under float at '+d)
    }
  }
})
