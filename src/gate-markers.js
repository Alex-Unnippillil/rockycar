import {BufferGeometry,DoubleSide,Float32BufferAttribute,Group,Mesh,ShaderMaterial,Vector3} from 'three'
import {bank,heading,grade,roadPoint} from './route.js'
import {gateRadius} from './sprints.js'

// One indexed draw per gate. Each pair is virtual so the timing plane
// never adds collision bodies. +X is right and -Z points down the road.
function markers(finish){
  const xyz=[],uv=[],indices=[]
  function quad(a,b,c,d,ink){
    const k=xyz.length/3
    for(const v of [a,b,c,d]){xyz.push(...v);uv.push(ink,v[1])}
    indices.push(k,k+1,k+2,k+2,k+3,k)
  }
  const span=finish?4.05:gateRadius
  for(const side of [-1,1]){
    const pt=(x,h,z=0)=>[side*(span+x),h,z]
    function flag(a,b,low,high,ink,lean=0,z=0){
      quad(pt(a,low,z),pt(b,low+lean,z),pt(b,high+lean,z),pt(a,high,z),ink)
    }
    const top=finish?4.8:2.94
    flag(-.035,.035,0,top,0)
    flag(.035,.42,.74,top-.12,0,-.17)
    flag(.05,.39,.84,top-.24,1,-.17,.009)
    flag(-.029,.029,.11,top-.055,1,0,.012)
    for(let j=0;j<3;j++){
      const y=1.35+j*.375
      flag(.061,.225,y,y+.127,0,.125,.02)
      flag(.225,.38,y+.125,y+.252,0,-.125,.02)
    }
    flag(.065,.38,top-.47,top-.4,2,-.14,.021)
    if(!finish)for(let j=0;j<3;j++){
      const z=2.4+j*2.35
      quad([0,.042,z],[side*1.3,.042,z+1.19],[side*1.3,.042,z+1.76],[0,.042,z+.57],1)
    }
  }
  const n=finish?26:1
  for(let i=0;i<n;i++){
    const a=-span+2*span*i/n,b=-span+2*span*(i+1)/n
    for(let j=0;j<(finish?3:1);j++){
      const z=j*.312
      quad([a,.037,z],[b,.037,z],[b,.037,z+.31],[a,.037,z+.31],finish?(i+j)%2*2:1)
      if(finish)quad([a,4.8-z,0],[b,4.8-z,0],[b,4.488-z,0],[a,4.488-z,0],(i+j)%2*2)
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  return g
}
function material(){
  return new ShaderMaterial({side:DoubleSide,uniforms:{tint:{value:new Vector3()},strength:{value:1}},
    vertexShader:`
      varying vec2 mark;
      void main(){
        mark=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 mark;
      uniform vec3 tint;
      uniform float strength;
      void main(){
        vec3 ink=mark.x<.5?vec3(.026,.052,.065):mark.x<1.5?tint:vec3(1.);
        gl_FragColor=vec4(ink*strength,1.);
      }`})
}
export class GateMarkers extends Group{
  constructor(){
    super()
    this.name='Alpine sprint flags'
    this.visible=false
    const flags=markers(false)
    for(let i=0;i<4;i++){
      const mesh=new Mesh(i===3?markers(true):flags,material())
      mesh.layers.set(7)
      this.add(mesh)
    }
  }
  update(s){
    const run=s.sprint
    this.visible=!!run&&!s.finished
    if(!this.visible)return
    for(let i=0;i<this.children.length;i++){
      const m=this.children[i],gate=run.route.gates[run.index+i]
      const finish=i===3,d=finish?run.route.end:gate?.d
      m.visible=d!=null&&d-s.d<335
      if(!m.visible)continue
      const l=finish?0:gate.l
      roadPoint(d,l,-.00117*l*l,m.position)
      m.rotation.set(Math.atan(grade(d)),-heading(d),Math.atan(bank(d)-.00234*l),'YXZ')
      const {tint,strength}=m.material.uniforms
      if(gate?.speed)tint.value.set(1.32,.657,.108)
      else tint.value.set(.095,1.13,.887)
      strength.value=i===0||finish?1:.62
    }
  }
}
