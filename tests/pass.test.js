import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {Scene} from 'three'
import {mountainRelief,bridges,roadPoint,CHUNK,altitude} from '../src/route.js'
import {decodeRanges,surveyRange,Valley} from '../src/world/canada/relief.js'
import {canada} from '../src/world/world-registry.js'
import {forestStand} from '../src/scatter.js'
import {LightRig} from '../src/light.js'
import {approachingChunk,railDetailDistance,profiles} from '../src/fidelity.js'
import {roadData} from '../src/road.js'
import {Landscape} from '../src/landscape.js'
import {pageShell} from '../tools/pages-cache.mjs'
import gauge from '../src/world/canada/pass-gauge.json' with {type:'json'}
import ring from '../src/world/canada/pass-ring.json' with {type:'json'}

test('Mountain survey matches both procedural slopes within half a vertical step',{skip:!canada},()=>{
  const buf=readFileSync('public/models/ranges-ca.bin')
  const bytes=buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)
  const cached=decodeRanges(bytes)
  assert.equal(cached.length,2)
  for(const [i,side] of [-1,1].entries()){
    const raw=surveyRange(side)
    assert.equal(cached[i].length,raw.length)
    for(let j=0;j<raw.length;j++)assert(Math.abs(raw[j]-cached[i][j]/16)<=.03125)
  }
  const valley=new Valley(new Scene(),{},cached)
  for(const [i,m] of valley.sides.entries()){
    const pos=m.geometry.attributes.position
    for(let k=0;k<pos.count;k+=131)assert.equal(pos.getY(k),cached[i][k]/16)
  }
  assert.equal(decodeRanges(bytes.slice(1)),null)
  new Uint16Array(bytes)[1]=11
  assert.equal(decodeRanges(bytes),null)
})
test('Regional profiles leave the drive and the prairie clear and lift the cirque headwall',()=>{
  for(let d=0;d<=24000;d+=7){
    for(const l of [-32,0,8,38])assert.equal(Math.abs(mountainRelief(d,l)),0)
    if(d<2100)assert.equal(mountainRelief(d,830),0)
  }
  for(const side of [-1,1]){
    assert(mountainRelief(14000,900*side)>mountainRelief(14000,430*side)+95)
  }
  assert(mountainRelief(17840,220)>mountainRelief(17840,-220))
})
test('Stand height responds to elevation without consuming random placement state',()=>{
  for(const d of [4900,6350,14678,17144,21220]){
    const low=forestStand(d,29,101,3),high=forestStand(d,29,360,3)
    assert(high.height<low.height)
    assert.deepEqual(high,forestStand(d,29,360,3))
    assert([3,4].includes(high.species))
  }
})
test('Valley lighting follows the car, clears through weather changes and removes alpenglow at night',{skip:!canada},()=>{
  const rig=new LightRig({})
  rig.style='sunset';rig.weather=1;rig.update(17780,112)
  const air=rig.u.valleyAir.value
  assert.equal(air.x,altitude(17780)+38)
  assert(air.y>0&&air.z>0)
  rig.style='night';rig.weather=3;rig.update(30,116)
  assert.equal(air.z,0)
  assert.equal(air.y,0)
})
test('All bridge hazard panels stay outside both lanes and survive the distance cutoff',{skip:!canada},()=>{
  for(const [a,b] of bridges)for(const d of [a-6,b+6]){
    const p=roadData(Math.floor(d/CHUNK)*CHUNK).find(row=>row.name==='hard').packet
    const center=roadPoint(d)
    const amber=new Set()
    for(let i=0;i<p.uv.length;i+=2)if(Math.abs(p.uv[i]-2.11)<.0001){
      const x=p.position[i*1.5]-center.x,z=p.position[i*1.5+2]-center.z
      if(Math.hypot(x,z)>7)continue
      assert(Math.hypot(x,z)>4.7)
      amber.add(i/2)
    }
    assert.equal(amber.size,24,'Amber panels at '+d)
    const far=new Set(p.contour??p.index.subarray(0,p.far))
    for(const i of amber)assert(far.has(i))
  }
})
test('Blender gauge has ten independent light pipes and the hub ring is distinct from the center lock',()=>{
  const tags=g=>new Set(g.v.filter((_,i)=>i%4===3))
  for(let i=81;i<=91;i++)assert(tags(gauge).has(i))
  assert(tags(ring).has(24)&&!tags(ring).has(16))
  for(const mesh of [ring,gauge]){
    assert.equal(mesh.i.length%3,0)
    assert(mesh.i.every(i=>i>=0&&i<mesh.v.length/4))
  }
})
test('Staging accounts for direction and speed, without changing viewing distance',()=>{
  for(const q of profiles){
    assert.equal(approachingChunk(109,0,80,q),null)
    assert.equal(approachingChunk(109,5,80,q),null)
    assert.equal(approachingChunk(109,80,80,q),2+q.road)
    assert.equal(approachingChunk(83,-7,80,q),-q.rear)
  }
  assert(railDetailDistance(2160,45)>railDetailDistance(720,45))
  assert(railDetailDistance(2160,31)>railDetailDistance(2160,63))
})
test('Warm worker caches request only missing edges, recover from a failed post and prune after travel',()=>{
  const world=new Landscape()
  world.configure(profiles[3]);world.warm(0)
  for(const {kind,index} of world.next)world[kind].set(index,true)
  world.warm(1)
  assert.deepEqual(world.next.map(j=>j.kind).sort(),['grove','road','soil'])
  assert(world.next.every(job=>job.index>1))
  let stopped=false
  world.worker={postMessage(){throw Error('offline')},terminate(){stopped=true}}
  world.advance()
  assert(stopped&&!world.busy)
  world.warm(183)
  assert.equal(world.road.size+world.soil.size+world.grove.size,0)
  assert(world.get('road',183).some(p=>p.name==='road'))
  world.warm(182)
  assert.equal(world.next[2].index,181)
})
test('Pages ships a self-styled document and a recoverable entry module',()=>{
  const html=pageShell('<script type="module" src="./assets/game.js"></script><link rel="stylesheet" href="ui.css"><span class="loadNumber"></span>','#world,#load{position:absolute}')
  assert(html.includes('<style>#world,#load{position:absolute}</style>'))
  assert(!html.includes('href="ui.css"'))
  assert(html.includes('id="race-entry"')&&html.includes('id="retryLoad"'))
  assert.throws(()=>pageShell(html,'#load{}'))
})
