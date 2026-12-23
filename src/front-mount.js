import {BufferGeometry,Float32BufferAttribute,Uint8BufferAttribute,Mesh} from 'three'

// One optional draw using the existing paint program. The frontmost bumper
// vertex under the backing sets the clearance and follows any panel damage.
export function frontMount(car){
  const rest=car.data.body.attributes.position
  const cy=car.params.plateY.value.y
  let anchor=-1
  for(let i=0;i<rest.count;i++){
    if(Math.abs(rest.getX(i))>.17||Math.abs(rest.getY(i)-cy)>.09)continue
    if(anchor<0||rest.getZ(i)<rest.getZ(anchor))anchor=i
  }
  if(anchor<0||rest.getZ(anchor)>-1.8)throw Error('Missing front bumper')
  const z=rest.getZ(anchor)-.011
  const vertices=[],finish=[],triangles=[]
  // Rings are clockwise when looking down +Z, so the face points -Z.
  function panel(x,y,w,h,r,depth,back,tag){
    const first=vertices.length/3,n=16
    for(const dz of [depth,back]){
      for(let j=0;j<n;j++){
        const k=Math.floor(j/4),a=-(k+(j%4)/3)*Math.PI/2
        vertices.push(x+(k===0||k===3?1:-1)*(w/2-r)+r*Math.cos(a),
                      y+(k<2?-1:1)*(h/2-r)+r*Math.sin(a),z+dz)
        finish.push(tag,246)
      }
    }
    for(let j=0;j<n;j++){
      const i=first+j,b=first+(j+1)%n
      triangles.push(i,i+n,b,b,i+n,b+n)
      if(j>0&&j<n-1)triangles.push(first,i,b,first+n,b+n,i+n)
    }
  }
  panel(0,cy,.329,.173,.012,.005,.073,2)
  panel(0,cy,.310,.158,.008,.001,.006,4)
  panel(0,cy,.3048,.1524,.006,0,.0015,12)
  for(const x of [-.0889,.0889])for(const y of [-.058,.058])
    panel(x,cy+y,.008,.008,.004,-.003,.0004,17)
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(vertices,3))
  g.setAttribute('finish',new Uint8BufferAttribute(finish,2))
  g.setIndex(triangles)
  const face=g.toNonIndexed()
  face.computeVertexNormals()
  const mount=new Mesh(face,car.material)
  mount.layers.mask=car.shell.layers.mask
  mount.name='Front registration'
  mount.userData.own=true
  mount.userData.follow=()=>{
    const p=car.shell.geometry.attributes.position
    mount.position.set(p.getX(anchor)-rest.getX(anchor),p.getY(anchor)-rest.getY(anchor),p.getZ(anchor)-rest.getZ(anchor))
  }
  car.shell.add(mount)
  return mount
}
