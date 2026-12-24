import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3,Box3} from 'three'
import {waterGrid} from '../src/world/canada/relief.js'
import {stripBounds,StripView} from '../src/strip-view.js'
import {reaches} from '../src/world/canada/route.js'
import {roadPoint} from '../src/route.js'

test('Water indices terminate at each of the 17 banks, including short end rows',()=>{
  const g=waterGrid(),ids=g.index.array
  let first=0,offset=0
  for(const [a,b] of reaches){
    const rows=Math.floor((b-a)/4)+1
    const end=offset+(rows-1)*8*6
    for(;offset<end;offset++)assert.ok(ids[offset]>=first&&ids[offset]<first+rows*9)
    first+=rows*9
  }
  assert.equal(offset,ids.length)
  assert.equal(first,g.attributes.position.count)
})

test('Strip culling preserves every potentially visible triangle after cuts and reversals',()=>{
  const g=waterGrid(),tiles=stripBounds(g,384),view=new StripView()
  const camera=new PerspectiveCamera(54,16/9,.22,6600)
  const v=new Vector3(),bounds=new Box3(),ids=g.index.array
  for(const d of [69,24000,14306,1125,9412])for(const sign of [-1,1]){
    camera.position.copy(roadPoint(d,0,4))
    camera.lookAt(roadPoint(d+sign*40))
    camera.updateMatrixWorld()
    view.set(camera)
    view.clip(g,tiles)
    const {start,count}=g.drawRange
    assert.ok(count<ids.length/2)
    for(let i=0;i<ids.length;i+=3){
      if(i>=start&&i<start+count)continue
      bounds.makeEmpty()
      for(let j=i;j<i+3;j++)bounds.expandByPoint(v.fromBufferAttribute(g.attributes.position,ids[j]))
      assert.ok(!view.frustum.intersectsBox(bounds))
    }
  }
  view.clip(g,tiles,120,120)
  assert.equal(g.drawRange.count,0)
})
