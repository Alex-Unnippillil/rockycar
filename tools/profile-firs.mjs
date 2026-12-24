// Compare the two submission windows on exactly the same surveyed trees.
// Count cards, not pixels or elapsed time. No browser or GL context required.
import {PerspectiveCamera,Scene} from 'three'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Valley,decodeRanges} from '../src/world/canada/relief.js'
import {roadPoint,CHUNK,LENGTH} from '../src/route.js'
import {profiles} from '../src/fidelity.js'

const bytes=readFileSync('public/models/ranges-ca.bin')
const survey=decodeRanges(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length))
assert(survey)
const valley=new Valley(new Scene(),{},survey)
const camera=new PerspectiveCamera(52,16/9,.19,5700)
const firs=valley.firs
console.log('Total trees',firs.geometry.index.count/6)
for(const view of profiles){
  let before=0,after=0,samples=0
  for(let d=0;d<LENGTH;d+=CHUNK){
    roadPoint(d,1,1.9,camera.position)
    camera.lookAt(roadPoint(d+12,1,1.3))
    camera.updateMatrixWorld()
    firs.update(d,view,false)
    const window=firs.geometry.drawRange.count/6
    valley.update(d,camera,view,false)
    const kept=firs.geometry.drawRange.count/6
    assert(kept>=0&&kept<=window)
    before+=window;after+=kept;samples++
  }
  console.log(JSON.stringify({preset:view.label,samples,before,after,percentSaved:+(100*(1-after/before)).toFixed(2)}))
}
