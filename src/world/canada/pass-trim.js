import {BufferAttribute,BufferGeometry} from 'three'
import {makeButtons} from './brake-hardware.js'
import {rimRadius} from '../../rolling.js'
import gauge from './pass-gauge.json' with {type:'json'}
import bead from './pass-bead.json' with {type:'json'}
import ring from './pass-ring.json' with {type:'json'}

// Allocate the destination once per wheel or cabin. Preserve the authored
// normals and topology of the host, computing normals only for new parts.
function join(host,...pieces){
  const geo=new BufferGeometry()
  const n=pieces.reduce((total,[part])=>total+part.v.length/4,0)
  const count=host.attributes.position.count
  for(const [key,attr] of Object.entries(host.attributes)){
    const total=new attr.array.constructor((count+n)*attr.itemSize)
    total.set(attr.array)
    geo.setAttribute(key,new BufferAttribute(total,attr.itemSize,attr.normalized))
  }
  const length=pieces.reduce((total,[part])=>total+part.i.length,0)
  const index=new host.index.array.constructor(host.index.count+length)
  if(index.BYTES_PER_ELEMENT===2&&count+n>65535)throw Error('Trim exceeds index range')
  index.set(host.index.array)
  const trim=new BufferGeometry()
  const pos=geo.attributes.position.array.subarray(count*3)
  const sub=index.subarray(host.index.count)
  let cursor=0,write=0
  for(const [part,mount,radial=1] of pieces){
    for(const i of part.i)sub[write++]=cursor+i
    for(let i=0;i<part.v.length;i+=4,cursor++){
      const tag=part.v[i+3]
      pos[cursor*3]=part.v[i]*.0001*(part===gauge?.85:1)+mount[0]
      pos[cursor*3+1]=part.v[i+1]*.0001*radial+mount[1]
      pos[cursor*3+2]=part.v[i+2]*.0001*radial+mount[2]
      if(part===gauge)geo.attributes.finish.setXYZ(count+cursor,tag,.95,0)
      else geo.attributes.finish.setXY(count+cursor,tag,252)
    }
  }
  trim.setAttribute('position',new BufferAttribute(pos,3))
  trim.setIndex(new BufferAttribute(sub,1))
  trim.computeVertexNormals()
  const norm=trim.attributes.normal
  for(let i=0;i<n;i++)geo.attributes.normal.setXYZ(count+i,norm.getX(i),norm.getY(i),norm.getZ(i))
  for(let i=0;i<length;i++)sub[i]+=count
  geo.setIndex(new BufferAttribute(index,1))
  geo.computeBoundingSphere()
  return geo
}
// Face offset and radius measured at the metal/tire boundary. Do not
// move the physics contact patch or change the stock collision envelope.
const beadSeat=[[.145,.260],[.147,.272],[.128,.220]]
const buttons=beadSeat.map((_,platform)=>makeButtons(rimRadius(platform)))
export function hubTrim(wheel,platform=0){
  const [face,radius]=beadSeat[platform]
  return join(wheel,[buttons[platform],[0,0,0]],[ring,[0,0,0]],[bead,[face,0,0],radius/.26])
}
export const boostMeter=(cabin,platform)=>join(cabin,[gauge,[-.345,[.986,.975,.981][platform],-.562]])
