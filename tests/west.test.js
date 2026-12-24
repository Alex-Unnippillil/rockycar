import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PerspectiveCamera,Scene,Vector3,Box3} from 'three'
import {parseHTML} from 'linkedom'
import {fullCar} from '../tools/coach-lod.mjs'
import {rimRadius} from '../src/rolling.js'
import {makeButtons} from '../src/world/canada/brake-hardware.js'
import {meadowGeometry} from '../src/meadow.js'
import {canada} from '../src/world/world-registry.js'
import {decodeRanges,Valley} from '../src/world/canada/relief.js'
import {profiles} from '../src/fidelity.js'
import {roadPoint} from '../src/route.js'
import {showPlates} from '../src/plates.js'
import bead from '../src/world/canada/pass-bead.json' with {type:'json'}
import ring from '../src/world/canada/pass-ring.json' with {type:'json'}

test('The ten brake retainers remain in the bell and clear the wear surface on every chassis',{skip:!canada},async()=>{
  for(let id=0;id<6;id++){
    const car=await fullCar(id)
    const {position:p,normal:n}=car.wheel.attributes
    const lip=rimRadius(car.id),R=lip*.782,part=makeButtons(lip)
    const offset=p.count-(bead.v.length+ring.v.length+part.v.length)/4
    assert.equal(part.i.length/3,1080)
    assert.equal(part.v.length/4,610)
    const centers=[]
    for(let k=0;k<610;k++){
      const j=k+offset,r=Math.hypot(p.getY(j),p.getZ(j))
      assert(r>R*.38&&r<R*.486)
      assert(p.getX(j)>.045&&p.getX(j)<.054)
      assert(Math.abs(n.getX(j)**2+n.getY(j)**2+n.getZ(j)**2-1)<.001)
      if(k%61===60)centers.push(new Vector3().fromBufferAttribute(p,j))
    }
    assert.equal(centers.length,10)
    for(const [k,center] of centers.entries()){
      assert(Math.abs(Math.hypot(center.y,center.z)-R*.432)<1e-6)
      assert(Math.abs(center.distanceTo(centers[(k+1)%10])-2*R*.432*Math.sin(Math.PI/10))<1e-6)
    }
  }
})
test('Fireweed geometry uses the same wind weights at each stem and petal joint',()=>{
  const g=meadowGeometry(),a=g.attributes.anatomy,p=g.attributes.position
  const verts=[new Vector3(),new Vector3(),new Vector3()]
  let flowers=0
  for(let k=0;k<g.index.count;k+=3){
    const ids=[0,1,2].map(i=>g.index.getX(k+i))
    for(let j=0;j<3;j++)verts[j].fromBufferAttribute(p,ids[j])
    const [x,y,z]=verts
    assert(y.sub(x).cross(z.sub(x)).length()>1e-9)
    if(!ids.some(j=>a.getX(j)===5))continue
    assert(ids.every(j=>a.getY(j)===a.getY(ids[0])))
    flowers++
  }
  assert.equal(flowers,30)
})
test('Frustum trimming preserves the full extent of every visible fir on tight bends and in reverse',{skip:!canada},()=>{
  const bytes=readFileSync('public/models/ranges-ca.bin')
  const survey=decodeRanges(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length))
  const valley=new Valley(new Scene(),{},survey),trees=valley.firs,g=trees.geometry
  const camera=new PerspectiveCamera(52,16/9,.19,5700)
  const root=new Vector3(),box=new Box3(),extent=new Vector3(8.2,16.8,8.2)
  let omitted=0
  for(const d of [0,1580,5891,9427,14130,15653,17038,22197,24000])for(const dir of [-1,1]){
    roadPoint(d,1,1.9,camera.position)
    camera.lookAt(roadPoint(d+dir*12,1,1.3))
    camera.updateMatrixWorld()
    trees.update(d,profiles[5],true)
    const {start,count}=g.drawRange
    valley.update(d,camera,profiles[5],true)
    const {start:a,count:n}=g.drawRange
    assert(n<=count&&a>=start)
    for(let i=start;i<start+count;i+=6){
      if(i>=a&&i<a+n)continue
      root.fromBufferAttribute(g.attributes.position,g.index.getX(i))
      root.y+=8.4
      box.setFromCenterAndSize(root,extent)
      assert(!valley.view.frustum.intersectsBox(box))
      omitted++
    }
  }
  assert(omitted>500)
})
test('Canadian launcher ignores old carousel state, falls back to HD and releases the full picture after loading',{skip:!canada},()=>{
  const {document,window}=parseHTML(readFileSync('index.html','utf8'))
  const loader=document.getElementById('load'),image=loader.querySelector('#west img')
  const clean=showPlates(loader)
  assert.equal(loader.querySelectorAll('#west source').length,2)
  image.dispatchEvent(new window.Event('error'))
  assert.equal(loader.querySelectorAll('#west source').length,0)
  assert(image.getAttribute('src').endsWith('/west-hd.webp'))
  const saved=globalThis.setTimeout
  try{
    globalThis.setTimeout=fn=>fn()
    loader.hidden=true
    clean()
  }finally{globalThis.setTimeout=saved}
  assert(!loader.querySelector('#west'))
})
