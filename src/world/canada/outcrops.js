// Roadside photogrammetry. Locations and matrices are built once. Each
// material draws a short moving window of instances, including behind the
// vehicle for the rear camera, paint probe, and direction changes.
import * as T from 'three'
import {binary} from '../../asset.js'
import {common} from '../../light.js'
import {LENGTH,TAU,altitude,bank,bridges,creeks,forests,groundPoint,heading,random,ranges,
  towns,tunnels,terrainHeight} from '../../route.js'
import {crossings,landmarkClearing,pads,sheds} from './route.js'
import {scans} from './materials.js'

export async function scanData(){
  const response=await binary('./models/highline.bin')
  if(!response.ok)throw Error('Unable to load the roadside survey')
  return response.arrayBuffer()
}

export function scanGeometries(buffer){
  let pos=0
  const models=scans.map(()=>{
    const [n,count]=new Uint32Array(buffer,pos,2)
    pos+=8
    if(!n||count%3||pos+n*32+count*4>buffer.byteLength)throw Error('Incomplete roadside scan')
    const packed=new T.InterleavedBuffer(new Float32Array(buffer,pos,n*8),8)
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.InterleavedBufferAttribute(packed,3,0))
    g.setAttribute('normal',new T.InterleavedBufferAttribute(packed,3,3))
    g.setAttribute('uv',new T.InterleavedBufferAttribute(packed,2,6))
    pos+=n*32
    g.setIndex(new T.BufferAttribute(new Uint32Array(buffer,pos,count),1))
    pos+=4*count
    return g
  })
  if(pos!==buffer.byteLength)throw Error('Unexpected survey version')
  return models
}

export function scanMaterial(u,id){
  return new T.ShaderMaterial({uniforms:{...u,scanColor:u[id+'Color'],scanDetail:u[id+'Normal'],
    scanArm:u[id+'Arm'],timber:{value:id===scans[3]?1:0}},
    vertexShader:/*glsl*/`
      varying vec3 P,N;
      varying vec2 st;
      varying float foot;
      void main(){
        mat4 pose=modelMatrix*instanceMatrix;
        P=(pose*vec4(position,1.)).xyz;
        N=mat3(pose)*normal;
        st=uv;
        foot=position.y*length(pose[1].xyz);
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
      }`,
    fragmentShader:common+/*glsl*/`
      varying vec3 P,N;
      varying vec2 st;
      varying float foot;
      uniform sampler2D scanColor,scanDetail,scanArm;
      uniform float damp,timber,lampsOn;
      void main(){
        vec3 n=safeNorm(N),v=safeNorm(cameraPosition-P);
        vec3 a=cross(dFdy(P),n),b=cross(n,dFdx(P));
        vec2 dx=dFdx(st),dy=dFdy(st);
        vec3 t=a*dx.x+b*dy.x,r=a*dx.y+b*dy.y;
        float k=inversesqrt(max(1.e-16,max(dot(t,t),dot(r,r))));
        vec3 detail=texture2D(scanDetail,st).xyz*2.-1.;
        vec3 face=safeNorm(n*detail.z+(t*detail.x+r*detail.y)*k*.79);
        vec3 base=texture2D(scanColor,st).rgb;
        vec2 arm=texture2D(scanArm,st).rg;
        float value=dot(base,vec3(.282,.576,.142));
        // Desaturate iron staining toward local limestone. Retain bark
        // and exposed heartwood on windfall. Snow follows upward facets.
        base=mix(mix(base,vec3(.96,1.,1.047)*value,.68),base,timber);
        float wet=damp*(.44+.35*arm.g);
        float snow=snowCover*smoothstep(.27,.85,face.y+.34*(arm.r-.77));
        base=mix(base*(1.-.242*wet),vec3(.804,.867,.928)*(.836+.261*arm.r),snow);
        float occlusion=(.36+.64*arm.r)*(.52+.48*smoothstep(.05,.67,foot));
        float sh=surfaceLight(P,n);
        vec3 lit=base*(ambientLight(face,P)*occlusion+keyLight*(.089+sat(dot(face,sun)))*sh);
        float rough=clamp(arm.g-.36*wet,.17,.98);
        float spec=pow(sat(dot(face,safeNorm(v+sun))),mix(117.,9.,rough));
        lit+=keyLight*sh*spec*(.034+.136*wet)*(1.-.75*rough);
        vec3 ray=P-playerPos;
        float cone=smoothstep(.87,.981,dot(safeNorm(ray),playerDir));
        lit+=base*cone*lampsOn*sat(-dot(face,playerDir))*vec3(.92,.891,.802)/(1.+dot(ray,ray)*.006);
        gl_FragColor=vec4(aerial(lit,P),1.);
      }`})
}
const near=(d,list,pad)=>list.some(at=>Math.abs(at-d)<pad)
export function scanLocations(){
  const rows=scans.map(()=>[]),rng=random(275812)
  function place(id,d,l,size,yaw,depth){
    if(ranges(d,towns,15)||ranges(d,bridges,35)||ranges(d,tunnels,28)||near(d,crossings,27)||
      near(d,sheds,77)||near(d,pads,16)||landmarkClearing(d,l)||l>0&&ranges(d,creeks,24))return
    const sign=Math.sign(l),face=id===1||id===2
    const point=groundPoint(d,l),inset=face?(id===1?1.34:.57):.24
    const toe=terrainHeight(d,l-sign*inset*size)
    const floor=altitude(d)+bank(d)*l
    if(point.y<floor-2.4||point.y>floor+size*(face?3.4:1.28))return
    point.y=Math.min(point.y,toe+.15*size)-depth*size
    const matrix=new T.Matrix4().makeRotationY(-heading(d)+yaw)
    matrix.scale(new T.Vector3(size,size,size)).setPosition(point)
    rows[id].push({d,l,size,matrix})
  }
  for(let d=17;d<LENGTH-35;d+=12.5+24*rng()){
    const side=rng()<.56?1:-1,woods=ranges(d,forests)
    const size=.67+rng()*.95
    place(0,d,side*(5.81+size*1.19+.86*rng()),size,rng()*TAU,.202)
    if(woods&&rng()<.62){
      // Fallen trunks follow the verge. Neither end can foul the guard.
      place(3,d+5.5,-side*(6.7+1.14*rng()),.7+.47*rng(),Math.PI*.5+.42*(rng()-.5),.28)
    }
    if(d<3660||rng()>.64)continue
    const id=rng()<.51?1:2
    const scale=id===1?1.05+.968*rng():1.1+1.18*rng()
    const lateral=5.64+(id===1?2.4:1.58)*scale
    place(id,d+8.5,lateral,scale,-Math.PI*.5+.31*(rng()-.5),.27)
  }
  return rows
}

export class Outcrops extends T.Group{
  constructor(u,data){
    super()
    this.name='Rock cuts and windfall'
    this.rows=scanLocations()
    const geometry=scanGeometries(data)
    for(let i=0;i<scans.length;i++){
      // A new group can start no more often than every 12.5 m.
      const mesh=new T.InstancedMesh(geometry[i],scanMaterial(u,scans[i]),52)
      mesh.name=scans[i]
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.frustumCulled=false
      mesh.count=0
      this.add(mesh)
    }
  }
  update(d,handheld=false){
    const tile=Math.floor(d/32)
    if(tile===this.tile&&handheld===this.handheld)return
    this.tile=tile
    this.handheld=handheld
    const radius=handheld?127:246
    for(let i=0;i<this.rows.length;i++){
      const mesh=this.children[i]
      let n=0
      for(const row of this.rows[i]){
        const delta=row.d-(tile*32+16)
        if(delta< -radius)continue
        if(delta>radius)break
        mesh.setMatrixAt(n++,row.matrix)
      }
      mesh.count=n
      mesh.visible=!!n
      mesh.instanceMatrix.needsUpdate=true
    }
  }
}
