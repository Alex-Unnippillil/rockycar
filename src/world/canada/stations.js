import {altitude,bank,heading,roadPoint} from '../../route.js'
import {depots} from './depots.js'

const bone=[.91,.85,.68],steel=[.24,.312,.351],dark=[.078,.106,.124],zinc=[.56,.61,.63]
const cedar=[.52,.31,.18],fire=[.83,.105,.055],amber=[1,.66,.18],ice=[.75,.88,.91]
const colors=[fire,[.71,.166,.078],[.033,.413,.415],[.092,.283,.36],[.23,.303,.35],[.28,.324,.43]]

// One local rigid frame per building. All of the static geometry goes
// into the road packet, sharing its weather, reflection and shadow passes.
export function station(b,index,beam){
  const d=depots[index],a=heading(d),c=Math.cos(a),s=Math.sin(a)
  const base=altitude(d)+bank(d)*9+.12
  const at=(x,z,y)=>{
    const p=roadPoint(d,x)
    p.x+=s*z;p.z-=c*z;p.y=base+y
    return p
  }
  const box=(x,z,y,w,l,h,t,k=0,e=0)=>b.box(at(x,z,y),w,h,l,a,t,k,e)
  const bar=(p,q,w,t=steel,k=.48,h=w)=>beam(b,at(...p),at(...q),w,h,t,k)
  const face=(p,q,r,t,ink,k)=>b.face(at(...p),at(...q),at(...r),at(...t),ink,k)
  // A separate index tail for small fixtures. The streamer's far range
  // drops these while retaining the silhouettes and major material breaks.
  const detail=fn=>{
    const first=b.idx.length
    fn()
    b.fittings??=[]
    for(let i=first;i<b.idx.length;i++)b.fittings.push(b.idx[i])
    b.idx.length=first
  }
  const dispatch=index%2===1,river=index===2||index===3,alpine=index>=4
  const color=colors[index],roof=alpine?fire:river?dark:[.137,.243,.213]
  const height=dispatch?4.48:3.72,peak=height+(river?1.15:2.27)
  box(14.55,0,-.41,12.6,12.38,1.16,steel,-3)
  box(15,0,height/2,8.82,9.16,height,color,alpine?-5:-1)
  box(15,0,.33,9,9.33,.53,dark,-3)
  box(14.97,0,height-.33,8.99,9.29,.36,bone)
  const eave=height-.045
  const verge=peak+(eave-peak)*4.58/5.26
  for(const side of [-1,1]){
    const z=5.26*side
    face([9.59,0,peak],[20,0,peak],[20,z,eave],[9.59,z,eave],roof,.31)
    face([10.59,0,peak],[10.59,0,height-.05],[10.59,4.58*side,height-.05],[10.59,4.58*side,verge],color,-1)
    face([19.41,0,peak],[19.41,0,height-.05],[19.41,4.58*side,height-.05],[19.41,4.58*side,verge],color,-1)
    for(const x of [9.59,20])bar([x,0,peak],[x,z,eave],.16,bone,-1,.22)
    box(14.8,z,eave-.02,10.55,.17,.184,steel,.6)
    box(10.56,4.54*side,height/2,.21,.19,height,bone)
    // Tinted, recessed windows with a sill and split transom.
    for(const x of [12.75,16.97]){
      box(x,4.611*side,2,2.81,.174,1.69,bone)
      box(x,4.727*side,2,2.56,.08,1.456,dark,-4)
      box(x,4.786*side,2,.087,.073,1.53,bone)
      box(x,4.786*side,2.38,2.63,.075,.072,bone)
      box(x,4.8*side,1.156,2.99,.483,.1,steel)
    }
    detail(()=>{
      for(let k=0;k<13;k++)bar([9.88+k*.81,0,peak+.04],[9.88+k*.81,z,eave+.025],.043,steel)
      for(const x of [10.51,19.51])box(x,4.85*side,(height-.15)/2,.1,.113,height-.21,zinc,.54)
    })
  }
  // Veranda, glazed door and cargo shutters.
  box(9.65,0,.34,2.57,9.38,.34,cedar,-1)
  for(let n=0;n<3;n++)box(8.28-.3*n,0,.436-.145*n,.33,2.51,.16,cedar,-1)
  for(let i=-1;i<=1;i++)box(7.09,.66*i,.08,1.113,.61,.195,zinc,-3)
  box(10.54,0,1.77,.18,1.85,2.63,bone)
  box(10.425,0,1.76,.08,1.56,2.48,dark,-4)
  box(10.365,0,1.76,.07,.078,2.48,bone)
  for(const z of [-2.86,2.86]){
    box(10.55,z,1.99,.22,2.746,2.176,dark)
    box(10.42,z,1.99,.1,2.52,1.96,bone,dispatch?-5:-4)
    box(10.326,z,1.99,.08,.124,2,bone)
    box(10.31,z,2.4,.073,2.56,.1,bone)
  }
  face([8.03,-4.97,3.03],[8.03,4.97,3.03],[10.658,4.97,3.47],[10.658,-4.97,3.47],roof,.39)
  box(8.05,0,2.991,.18,10,.23,bone)
  for(const z of [-4.55,-1.37,1.37,4.55]){
    box(8.58,z,1.66,.191,.214,2.84,cedar,-1)
    box(8.58,z,.61,.455,.472,.87,steel,-3)
    box(8.53,z,2.56,.205,.305,.29,amber,.27,.92)
    for(const t of [-1,1])bar([8.58,z,2.29],[8.58,z+.66*t,3],.125,cedar,-1)
  }
  // A hollow, tapered fabric windsock. The material flexes each section
  // by distance along the sleeve, leaving its steel hoop attached.
  box(9.3,4.98,4.217,.108,.111,8.6,zinc,.62)
  box(9.3,4.98,8.57,.176,.176,.167,amber,.5,.64)
  function sleeve(i,j){
    const angle=Math.PI*j/5,t=i/10,r=.42-.261*t
    return at(9.3+r*Math.cos(angle),4.98+3.57*t,8.15+r*Math.sin(angle)-.89*t*t)
  }
  for(let i=0;i<10;i++)for(let j=0;j<10;j++){
    const k=b.pos.length/3
    for(const [u,v] of [[i,j],[i+1,j],[i+1,j+1],[i,j+1]])
      b.vertex(sleeve(u,v),-5.5,u/10,i%4<2?fire:bone)
    b.quad(k,k+1,k+2,k+3)
  }
  // Enamel wayfinding pylon. Amber for pickup, teal for the receiving end.
  const accent=dispatch?[.132,.841,.704]:amber
  box(7.14,-4.56,1.55,.18,.18,3.96,dark)
  box(7.14,-4.56,3.44,1.486,.195,1.626,dark)
  box(7.14,-4.68,3.44,1.277,.08,1.407,accent,2.1,.35)
  for(const side of [-1,1]){
    const dir=dispatch?-1:1
    bar([7.14,-4.75,3.44+.331*dir],[7.14+side*.398,-4.75,3.44-.061*dir],.145,dark,0)
  }
  box(7.14,-4.756,3.44,.153,.085,.812,dark)
  box(7.14,-4.56,4.32,1.46,.16,.089,accent,.41,.88)
  if(alpine){
    // Triangulated weather radome with staggered seams on a braced tower.
    const x=16.75,z=1.26,Y=peak+(dispatch?5.6:3.7),R=dispatch?3.18:2.27
    for(const i of [-1,1])for(const j of [-1,1]){
      const left=x+i*1.26,back=z+j*1.26
      box(left,back,(Y+height-1)/2,.226,.226,Y-height-1,steel,.55)
      bar([left,back,height],[x-i*1.26,back,Y-1.22],.118,zinc)
      bar([left,back,height],[left,z-j*1.26,Y-1.22],.118,zinc)
    }
    box(x,z,Y-1.06,4.68,4.68,.26,steel,.41)
    const vertex=(i,j)=>{
      const lat=-.37+(Math.PI/2+.37)*i/7,lon=(j+(i%2)*.5)*Math.PI/9
      return [x+R*Math.cos(lat)*Math.cos(lon),z+R*Math.cos(lat)*Math.sin(lon),Y+R*Math.sin(lat)]
    }
    for(let i=0;i<7;i++)for(let j=0;j<18;j++){
      const p=vertex(i,j),q=vertex(i,j+1),r=vertex(i+1,j),t=vertex(i+1,j+1)
      const triangle=(u,v,w,ink)=>face(u,v,w,w,ink,.14)
      if(i%2){triangle(p,q,t,bone);if(i<6)triangle(p,t,r,ice)}
      else{triangle(p,q,r,ice);if(i<6)triangle(q,t,r,bone)}
    }
    box(x,z,Y+R+.178,.23,.23,.362,fire,.29,1.9)
    detail(()=>{
      for(let k=0;k<4;k++){
        box(11.45,-1.1,peak+k*.35,.91,.26,.13,zinc,.6)
        box(11.45,-1.1,peak+.156+k*.35,.22,.85,.09,fire)
      }
      box(11.45,-1.1,peak,.12,.12,3.5,steel)
    })
  }else if(river){
    // Canoe rack with tapered hulls, gunwales and three wooden thwarts.
    for(const x of [12,15.87]){
      box(x,-4.96,1.44,.177,.178,2.75,cedar,-1)
      for(const y of [.772,1.802])box(x,-5.57,y,.155,1.44,.144,steel)
    }
    for(let i=0;i<2;i++){
      const y=.81+1.03*i,ink=i?fire:amber
      const hull=(n,t,top)=>{
        const k=(n-6)/6
        return [14+3.7*k,-5.58+t*(top?.563:.31)*(1-k*k),y+.33*k**4+(top?.421:0)]
      }
      for(let n=0;n<12;n++){
        for(const t of [-1,1]){
          face(hull(n,t,0),hull(n+1,t,0),hull(n+1,t,1),hull(n,t,1),ink,.42)
          detail(()=>bar(hull(n,t,1),hull(n+1,t,1),.056,bone,-1))
        }
        face(hull(n,-1,0),hull(n,1,0),hull(n+1,1,0),hull(n+1,-1,0),dark,.16)
        if(n===3||n===6||n===9)bar(hull(n,1,1),hull(n,-1,1),.079,cedar,-1)
      }
    }
  }else{
    box(17.89,1.65,peak-1,.954,1.02,4.6,steel,-3)
    box(17.89,1.65,peak+1.27,1.215,1.28,.191,dark)
    for(let i=0;i<4;i++){
      const x=10.42+i*1.28
      box(x,-5.49,1.23,1.172,.974,2.116,i===0?fire:dark,-5)
      box(x,-5.49,2.34,1.22,1.04,.108,zinc,.32)
      for(let k=0;k<3;k++){
        box(x,-5.981,.68+k*.607,.976,.061,.523,i===0?bone:zinc,.28)
        box(x,-6.024,.71+k*.607,.508,.04,.086,dark)
      }
    }
  }
  // Banded crates on pallets, with recessed cleats on each side.
  detail(()=>{
    for(let n=0;n<3;n++){
      const z=1.98+n*.93,x=9.21,y=.92
      box(x,z,y,.957,.846,.819,cedar,-1)
      for(const k of [-1,1]){
        box(x,z+.29*k,y,.987,.056,.846,steel,.55)
        box(x-.485,z,y+.33*k,.062,.872,.086,bone,-1)
      }
      box(x-.49,z,y,.036,.35,.225,bone)
    }
  })
}
