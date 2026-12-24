// Isolate CPU time for both slopes and all waterways. Decode and construct
// the grid on every run. Network, shader compilation and upload are excluded.
import {readFileSync} from 'node:fs'
import {Scene} from 'three'
import {Valley,decodeRanges} from '../src/world/canada/relief.js'
import assert from 'node:assert/strict'
const data=readFileSync('public/models/ranges-ca.bin')
const bytes=data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)
assert.ok(decodeRanges(bytes))
const cold=[],packed=[]
function measure(load){
  const before=process.cpuUsage()
  const v=new Valley(new Scene(),{},load?decodeRanges(bytes):null)
  const {user,system}=process.cpuUsage(before)
  for(const mesh of [...v.sides,v.water])mesh.geometry.dispose()
  v.firs.geometry.dispose()
  v.firs.material.dispose()
  v.material.dispose()
  v.water.material.dispose()
  return (user+system)/1000
}
for(let i=0;i<6;i++){
  const order=i%2?[true,false]:[false,true]
  for(const load of order){
    const elapsed=measure(load)
    if(i)(load?packed:cold).push(elapsed)
  }
}
const median=data=>data.sort((a,b)=>a-b)[Math.floor(data.length/2)]
const a=median(cold),b=median(packed)
console.log(JSON.stringify({samples:cold.length,procedureCPUms:a,packedCPUms:b,reductionPercent:100*(1-b/a)}))
