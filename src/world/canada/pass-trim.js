import {BufferAttribute,BufferGeometry} from 'three'
import gauge from './pass-gauge.json' with {type:'json'}
import bead from './pass-bead.json' with {type:'json'}
import ring from './pass-ring.json' with {type:'json'}

// Clamp the gauge above the wheel rim on each instrument hood. The feet
// extend through the surface to accommodate the different contours. Fuse trim before the depth and reflection views are
// created. This keeps material, shadow, wheel damage and motion blur intact.
function join(host,part,mount,radial=1){
  const geo=new BufferGeometry()
  const count=host.attributes.position.count,n=part.v.length/4
  for(const [key,attr] of Object.entries(host.attributes)){
    const total=new attr.array.constructor((count+n)*attr.itemSize)
    total.set(attr.array)
    geo.setAttribute(key,new BufferAttribute(total,attr.itemSize,attr.normalized))
  }
  const index=new host.index.array.constructor(host.index.count+part.i.length)
  if(index.BYTES_PER_ELEMENT===2&&count+n>65535)throw Error('Trim exceeds cabin index range')
  index.set(host.index.array)
  const trim=new BufferGeometry(),pos=new Float32Array(3*n)
  for(let i=0;i<n;i++){
    for(let a=0;a<3;a++)pos[i*3+a]=part.v[4*i+a]*.0001*(part===gauge&&a===0?.85:a?radial:1)+mount[a]
    const tag=part.v[i*4+3]
    if(part===gauge)geo.attributes.finish.setXYZ(count+i,tag,.95,0)
    else geo.attributes.finish.setXY(count+i,tag,252)
  }
  trim.setAttribute('position',new BufferAttribute(pos,3))
  trim.setIndex(part.i)
  trim.computeVertexNormals()
  const norm=trim.attributes.normal
  for(let i=0;i<n;i++){
    geo.attributes.position.setXYZ(count+i,pos[3*i],pos[3*i+1],pos[3*i+2])
    geo.attributes.normal.setXYZ(count+i,norm.getX(i),norm.getY(i),norm.getZ(i))
  }
  for(let i=0;i<part.i.length;i++)index[host.index.count+i]=part.i[i]+count
  geo.setIndex(new BufferAttribute(index,1))
  geo.computeBoundingSphere()
  return geo
}
// Face offset and radius measured at the metal/tire boundary. Do not
// move the physics contact patch or change the stock collision envelope.
const beadSeat=[[.145,.260],[.147,.272],[.128,.220]]
export function hubTrim(wheel,platform=0){
  const [face,radius]=beadSeat[platform]
  return join(join(wheel,ring,[0,0,0]),bead,[face,0,0],radius/.26)
}
export const boostMeter=(cabin,platform)=>join(cabin,gauge,[-.345,[.986,.975,.981][platform],-.562])
