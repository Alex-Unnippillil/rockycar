import {BufferAttribute,BufferGeometry,Mesh,ShaderMaterial,Vector2,Vector3} from 'three'
import {Batch} from '../../road.js'
import {heading,roadPoint} from '../../route.js'
import {common} from '../../light.js'
import {railway} from './structures.js'
import {railStations} from './route.js'

// Model +X trails the engine. A single indexed mesh travels between the
// two tunnel mouths. Nothing on the train is part of the driving surface.
const paint=[.713,.106,.055],ink=[.067,.076,.081],cream=[.963,.855,.644]
const gold=[.99,.568,.13],metal=[.282,.313,.322],glass=[.074,.185,.229]
const wagons=[gold,[.127,.328,.367],cream,paint,metal,[.18,.259,.202],gold,paint]
const length=18+14*wagons.length
function rollingStock(){
  const b=new Batch()
  const box=(x,y,z,w,h,l,t,e=0)=>b.box(new Vector3(x,y,z),w,h,l,0,t,0,e)
  function bogie(x){
    box(x,.754,0,3.52,.49,1.93,ink)
    for(const side of [-1,1]){
      box(x,.506,side*.832,3.27,.188,.194,metal)
      for(const t of [-1,1]){
        const centre=x+t*1.116
        const point=(i,r)=>new Vector3(centre+r*Math.cos(i*Math.PI/6),.456+r*Math.sin(i*Math.PI/6),side*.829)
        const pivot=point(0,0)
        for(let i=0;i<12;i++){
          const a=side===1?i:12-i,k=side===1?a+1:a-1
          b.face(point(a,.458),point(k,.458),pivot,pivot,ink)
        }
        box(centre,.456,side*.937,.32,.29,.216,metal)
      }
    }
  }
  bogie(3.5);bogie(14.5)
  box(9,1.22,0,17.8,.5,3.16,ink)
  box(9,1.53,0,17.76,.136,3.18,cream)
  box(9,.704,0,6.49,.65,2.58,metal)
  box(9,2.352,0,17.24,1.49,2.82,paint)
  box(3.791,3.695,0,3.105,1.324,2.954,paint)
  box(3.667,4.394,0,3.61,.199,3.23,ink)
  box(11.24,3.41,0,11.79,1.32,2.407,paint)
  box(14.3,4.08,0,6.017,.259,2.751,metal)
  for(const side of [-1,1]){
    box(2.197,3.751,.713*side,.118,.774,1.21,glass)
    box(3.324,3.678,1.486*side,1.82,.681,.093,glass)
    box(9,1.917,1.425*side,17.223,.247,.066,gold)
    box(.347,2.561,.889*side,.086,.3,.302,cream,3.3)
    box(.181,1.196,1.39*side,.226,1.626,.079,gold)
    box(9.04,2.557,1.54*side,17.66,.066,.047,cream)
    for(let j=0;j<12;j++)box(.25+1.582*j,2.015,1.54*side,.061,1.079,.06,cream)
    for(let j=0;j<5;j++)box(13.97,3.29+j*.145,side*1.221,5.89,.093,.064,ink)
  }
  box(2.151,4.221,0,.203,.204,.529,cream,4)
  for(const [i,tone] of wagons.entries()){
    const x=25+i*14
    bogie(x-4.351);bogie(x+4.351)
    box(x-7,.913,0,1.63,.263,.461,metal)
    box(x,1.125,0,13.41,.367,2.967,ink)
    box(x,2.803,0,12.54,3.034,2.58,tone)
    for(const side of [-1,1]){
      for(let j=0;j<=30;j++)box(x-6.166+j*.411,2.826,1.308*side,.102,2.81,.068,tone)
      box(x,4.298,1.298*side,12.611,.11,.117,metal)
      box(x,1.207,1.503*side,12.967,.131,.065,gold)
      for(const dz of [-.71,.71])box(x+6.289*side,2.82,dz,.132,2.9,.089,metal)
    }
  }
  const data=b.packet(),g=new BufferGeometry()
  for(const name of ['position','normal','tone','uv'])g.setAttribute(name,new BufferAttribute(data[name],name==='uv'?2:3))
  g.setIndex(new BufferAttribute(data.index,1))
  return g
}

export class Freight extends Mesh{
  constructor(u){
    super(rollingStock(),new ShaderMaterial({
      uniforms:{...u,mouths:{value:new Vector2()}},
      vertexShader:`
        attribute vec3 tone;
        uniform vec2 mouths;
        varying vec3 P,N,paint;
        varying float edge,lamp;
        void main(){
          P=(modelMatrix*vec4(position,1.)).xyz;
          N=mat3(modelMatrix)*normal;
          paint=tone;
          edge=min(position.x-mouths.x,mouths.y-position.x);
          lamp=uv.y;
          gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
        }`,
      fragmentShader:common+`
        varying vec3 P,N,paint;
        varying float edge,lamp;
        void main(){
          if(edge<0.)discard;
          vec3 n=safeNorm(N);
          vec3 lit=ambientLight(n,P)+keyLight*max(0.,dot(sun,n));
          vec3 c=paint*paint*lit+lamp*paint;
          gl_FragColor=vec4(aerial(c*smoothstep(0.,6.,edge),P),1.);
        }`
    }))
    this.name='Rockies freight'
    this.layers.set(7)
    this.visible=false
    this.spans=railStations.map(railway)
  }
  update(d,time){
    const span=this.spans.find(r=>Math.abs(d-r.station)<580)
    this.visible=!!span
    if(!span)return
    const {station,left,right,level}=span
    const start=station===railStations[0]?111:92
    const offset=(start+time*12.8)%(right-left+length+53)
    const nose=right-offset
    this.visible=nose+length>=left
    if(!this.visible)return
    roadPoint(station,nose,0,this.position)
    this.position.y=level+1.023
    this.rotation.y=-heading(station)
    this.material.uniforms.mouths.value.set(left-nose,right-nose)
  }
}
