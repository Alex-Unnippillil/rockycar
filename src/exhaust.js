import {BufferGeometry,Float32BufferAttribute,Mesh,Uint8BufferAttribute} from 'three'

// Right-side outlet centres and bore radii in millimetres, measured on
// the STR1 shells. The Aster pipes follow the swept rear valance.
export const outlets=[
  [[498.5,207,2235,35],[589.5,207,2223,35]],
  [[484,474,2368,64]],
  [[459,195,2190,40],[577,195,2185,40]]
]

// A single batch of rolled lips and recessed inner tubes. The inner
// rings catch very little sky. Keep the centres open to the real bores.
function sleeves(id){
  const positions=[],finish=[],indices=[],anchors=[]
  const segments=id===1?32:20
  const rake=id===0?.128:0
  // The wider V10 tips use a double return with a recess behind the lip.
  // Both profiles stay within the original 640 triangle draw budget.
  const profile=id===1?
    [[1.074,-7,71],[1.071,1,148],[1.012,4.6,252],[.947,2.7,165],[.944,-1,89],[.905,-11,33]]:
    [[1.072,-6,81],[1.068,1.1,193],[1,3.6,251],[.93,1,157],[.905,-9,36]]
  for(const [x,y,z,radius] of outlets[id])for(const side of [-1,1]){
    anchors.push([x*side,y+radius,z])
    for(let k=0;k<profile.length;k++){
      const [scale,depth,ao]=profile[k],start=positions.length/3
      for(let j=0;j<segments;j++){
        const a=2*Math.PI*j/segments
        const dx=radius*scale*Math.cos(a)
        positions.push((x*side+dx)*.001,(y+radius*scale*Math.sin(a))*.001,(z+depth-side*rake*dx)*.001)
        finish.push(21,ao)
        if(k){
          const i=start+j,next=start+(j+1)%segments
          indices.push(i-segments,next-segments,i,i,next-segments,next)
        }
      }
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  g.setAttribute('finish',new Uint8BufferAttribute(finish,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return {g,anchors}
}

const hardware=new WeakMap()
export function attachExhaust(car){
  if(car.data.lite)return
  const {body,id}=car.data
  let kit=hardware.get(body)
  if(!kit){
    const {g,anchors}=sleeves(id)
    const p=body.attributes.position,tag=body.attributes.finish
    // Use only nearby steel vertices. A side or front impact should
    // not remove the rings from an undamaged bumper.
    const seats=anchors.map(([x,y,z])=>{
      let best=-1,distance=Infinity
      for(let i=0;i<p.count;i++){
        if(tag.getX(i)!==(id===0?17:4))continue
        const d=(p.getX(i)-x*.001)**2+(p.getY(i)-y*.001)**2+(p.getZ(i)-z*.001)**2
        if(d<distance){best=i;distance=d}
      }
      return best
    })
    kit={g,seats}
    hardware.set(body,kit)
  }
  const trim=new Mesh(kit.g,car.material)
  trim.name='Rolled exhaust liners'
  car.shell.add(trim)
  // If a strike moves an outlet out of its seat, expose the original
  // deformable tailpipe. Repair restores the detail automatically.
  return ()=>{
    const p=car.shell.geometry.attributes.position,rest=body.attributes.position
    trim.visible=true
    if(p===rest)return
    for(const i of kit.seats){
      if((p.getX(i)-rest.getX(i))**2+(p.getY(i)-rest.getY(i))**2+
          (p.getZ(i)-rest.getZ(i))**2>.006**2){
        trim.visible=false
        break
      }
    }
  }
}
