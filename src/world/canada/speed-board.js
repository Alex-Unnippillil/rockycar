import {BufferAttribute,BufferGeometry,CanvasTexture,Mesh,ShaderMaterial,Vector3} from 'three'
import {Batch} from '../../road.js'
import {roadPoint,widening,smooth} from '../../route.js'
import {common} from '../../light.js'
import {socketHeight} from '../../verge-ground.js'
import {eligible,matches,nearbySite} from './radar.js'

// Static print in the upper half. Ten digits in two rows below. The radar
// only changes uniforms, even while the driver accelerates through a check.
function lettering(){
  const canvas=document.createElement('canvas')
  canvas.width=512; canvas.height=1024
  const c=canvas.getContext('2d')
  c.fillStyle='#fbd04d'
  c.fillRect(0,0,512,512)
  c.fillStyle='#161d20'
  c.fillRect(18,18,476,476)
  c.fillStyle='#ffd656'
  c.fillRect(24,24,464,464)
  c.fillStyle='#121a1e'
  c.textAlign='center'
  c.font='900 68px Arial, sans-serif'
  c.fillText('YOUR SPEED',256,97,434)
  c.fillRect(26,114,460,286)
  c.font='bold 76px Arial, sans-serif'
  c.fillText('km/h',256,473)
  const bars=[[19,16,62,16],[78,32,16,87],[78,137,16,87],[19,224,62,16],
    [6,137,16,87],[6,32,16,87],[19,120,62,16]]
  c.fillStyle='#090f13'
  c.fillRect(0,512,512,512)
  const digits=[63,6,91,79,102,109,125,7,127,111]
  for(let i=0;i<10;i++){
    c.fillStyle='white'
    bars.forEach(([x,y,w,h],j)=>{
      if(digits[i]&(1<<j))c.fillRect(102*(i%5)+x,512+256*Math.floor(i/5)+y,w,h)
    })
  }
  const map=new CanvasTexture(canvas)
  map.anisotropy=4
  return map
}
function assembly(){
  const b=new Batch()
  const steel=[.36,.397,.412],dark=[.062,.073,.083],bright=[.68,.71,.73]
  const box=(x,y,z,w,h,l,t,tag=0)=>b.box(new Vector3(x,y,z),w,h,l,0,t,tag)
  box(0,1.16,-.132,.119,3.57,.121,steel)
  box(0,.035,-.132,.241,.11,.249,dark)
  box(0,.104,-.132,.183,.037,.195,bright)
  box(0,1.988,-.017,1.313,1.56,.163,dark)
  for(const y of [1.424,2.493]){
    box(0,y,-.19,1.124,.074,.065,steel)
    for(const x of [-.086,.086])box(x,y,-.236,.039,.039,.048,bright)
  }
  box(0,2,.073,1.28,1.515,.023,bright,1)
  box(0,2.414,.158,1.165,.046,.182,dark)
  for(const side of [-1,1]){
    box(.576*side,1.993,.126,.023,.829,.117,dark)
    for(const h of [1.284,2.708])box(.588*side,h,.091,.033,.033,.026,steel)
  }
  // Cant the photovoltaic panel and its bus bars together around the mast.
  const start=b.pos.length
  box(0,3.02,-.103,1.194,.053,.708,bright)
  box(0,3.051,-.103,1.149,.023,.671,[.042,.092,.187])
  for(let i=-3;i<=3;i++)box(i*.145,3.065,-.103,.006,.006,.65,steel)
  for(let i=-1;i<=1;i++)box(0,3.065,-.103+i*.166,1.13,.006,.004,bright)
  for(let j=start;j<b.pos.length;j+=3){
    const y=b.pos[j+1]-3.02,z=b.pos[j+2]+.103
    b.pos[j+1]=3.02+y*.96-z*.28
    b.pos[j+2]=-.103+z*.96+y*.28
  }
  const parts=b.packet(),g=new BufferGeometry()
  for(const name of ['position','normal','tone','uv'])g.setAttribute(name,new BufferAttribute(parts[name],name==='uv'?2:3))
  g.setIndex(new BufferAttribute(parts.index,1))
  return g
}
export function boardSite(site){
  const d=site.d,x=5.61+widening(d),pos=roadPoint(d,x),eye=roadPoint(d-32,1.6)
  const yaw=Math.atan2(pos.x-eye.x,eye.z-pos.z)
  pos.y+=socketHeight(d,x,yaw,0,.132)
  return {pos,yaw,x}
}

export class SpeedBoard extends Mesh{
  constructor(u,ink=lettering()){
    super(assembly(),new ShaderMaterial({
      uniforms:{...u,printMap:{value:ink},display:{value:new Vector3()}},
      vertexShader:`
        attribute vec3 tone;
        varying vec3 P,N,paint,label;
        void main(){
          P=(modelMatrix*vec4(position,1.)).xyz;
          N=mat3(modelMatrix)*normal;
          paint=tone;
          label=vec3(position.x/1.28+.5,(position.y-2.)/1.515+.5,uv.x);
          gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
        }`,
      fragmentShader:common+`
        varying vec3 P,N,paint,label;
        uniform sampler2D printMap;
        uniform vec3 display;
        void main(){
          vec3 n=safeNorm(N);
          vec3 lit=ambientLight(n,P)+keyLight*sat(dot(n,sun))*surfaceLight(P,n);
          vec3 color=paint*lit;
          if(label.z>.5){
            vec2 uv=clamp(label.xy,.002,.998);
            vec3 ink=texture2D(printMap,vec2(uv.x,.5+.5*uv.y)).rgb;
            color=ink*(lit+.12+.21*nightMix);
            vec2 tile=(uv-vec2(.096,.24))*vec2(3.713,1.932);
            if(display.x>=0.&&tile.y>=0.&&tile.y<1.&&tile.x>=0.&&tile.x<3.){
              float place=floor(tile.x);
              float speed=floor(display.x/(place<1.?100.:place<2.?10.:1.));
              float k=mod(speed,10.);
              vec2 cell=vec2((fract(tile.x)+mod(k,5.))*102./512.,(1.+tile.y-floor(k/5.))*.25);
              float led=textureLod(printMap,cell,clamp(log2(max(1.,distance(cameraPosition,P)*.215)),0.,3.8)).r;
              vec3 diode=mix(vec3(1.,.367,.027),vec3(.057,1.,.52),display.y);
              if(place>1.5||speed>=1.)color+=diode*led*(1.08+.43*nightMix);
            }
          }else{
            vec3 h=safeNorm(sun+normalize(cameraPosition-P));
            color+=keyLight*.264*pow(sat(dot(h,n)),28.);
          }
          gl_FragColor=vec4(aerial(color,P),1.);
        }`
    }))
    this.name='Solar speed feedback'
    this.visible=false
  }
  update(s){
    const site=nearbySite(s.d)
    this.visible=!!site
    if(!site)return
    if(site!==this.site){
      const {pos,yaw}=boardSite(site)
      this.site=site
      this.position.copy(pos)
      this.rotation.y=-yaw
    }
    const left=site.d-s.d
    const speed=left>184||left< -8?-1:Math.min(999,Math.round(s.kmh))
    this.material.uniforms.display.value.set(speed,Number(eligible(s)&&matches(site,s.kmh)),0)
    this.scale.setScalar(1-smooth(350,452,left))
  }
}
