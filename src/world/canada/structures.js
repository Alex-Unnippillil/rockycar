// Append fixed works to the existing 80 m road packets. Geometry is emitted
// once per station, including when a deck straddles a chunk boundary.
import {heading,altitude,terrainHeight,roadPoint,groundPoint,random,channel,bridges,ranges,tunnels,bank} from '../../route.js'
import {ranches,crossings,sheds,cabins} from './route.js'
const wood=[.365,.212,.131], pale=[.804,.751,.601], red=[.572,.119,.071]
const slab=[.473,.466,.41], steel=[.177,.215,.235], blue=[.116,.206,.254],pine=[.097,.207,.124]
const place=(b,d,l,y,w,h,z,c,s=0)=>b.box(roadPoint(d,l,y-altitude(d)-bank(d)*l),w,h,z,heading(d),c,s)
function beam(b,p,q,w,h,c,s=0){
  const a=p.clone().add(q).multiplyScalar(.5)
  const yaw=Math.atan2(q.x-p.x,p.z-q.z),half=p.distanceTo(q)*.5
  const first=b.pos.length
  b.box(a,w,h,half*2,yaw,c,s)
  const dx=q.x-p.x,dz=q.z-p.z
  const slope=(q.y-p.y)/Math.max(.001,dx*dx+dz*dz)
  for(let i=first;i<b.pos.length;i+=3)b.pos[i+1]+=slope*((b.pos[i]-a.x)*dx+(b.pos[i+2]-a.z)*dz)
}
function homestead(b,d,lodge){
  const foundation=altitude(d)+bank(d)*9+.12
  const roof=foundation+(lodge?5.7:4.2),h=roof-foundation
  const box=(x,y,w,height,len,c,s=0)=>place(b,d,x,y,w,height,len,c,s)
  const at=(x,z,y)=>{
    const p=roadPoint(d,x);p.y=foundation+y
    p.x+=Math.sin(heading(d))*z;p.z-=Math.cos(heading(d))*z
    return p
  }
  box(15.5,foundation-.47,9,1.28,10.9,slab)
  box(15.5,foundation+h/2,8.8,h,10.62,lodge?wood:red,-1)
  const trim=lodge?wood:pale
  for(const f of [-1,1]){
    b.face(at(11.1,5.31*f,h),at(15.5,5.31*f,h+2.86),at(19.9,5.31*f,h),at(15.5,5.31*f,h-.05),lodge?wood:red,-1)
    const x=15.5+f*5
    b.face(at(x,-5.89,h-.31),at(15.5,-5.89,h+2.86),at(15.5,5.89,h+2.86),at(x,5.89,h-.31),lodge?[.09,.204,.179]:steel,.37)
    beam(b,at(x,-5.89,h-.32),at(x,5.89,h-.32),.18,.21,trim)
    for(const z of [-5.82,5.82])beam(b,at(x,z,h-.32),at(15.5,z,h+2.86),.17,.21,trim)
    for(const x of [11.08,19.92])b.box(at(x,5.3*f,h/2),.25,h,.21,heading(d),trim)
  }
  if(lodge)box(17.92,roof+1.57,.91,3.6,1.17,slab)
  for(const z of [-3.9,-2.15,0,2.15,3.9]){
    for(const y of lodge?[1.68,4.28]:[2.11]){
      const door=z===0&&y<3
      const size=door?2.97:1.35,Y=door?1.57:y
      b.box(at(11.06,z,Y),.174,size+.26,door?2.31:1.37,heading(d),pale)
      b.box(at(10.94,z,Y),.145,size,door?2.05:1.16,heading(d),door?wood:blue,.26)
      b.box(at(10.858,z,Y),.04,size,.079,heading(d),trim)
    }
  }
}
function foothills(b,d){
  if(d< -44||d>3660||ranges(d,bridges,18)||ranges(d,tunnels,13))return
  if(d%4===0){
    for(const side of [-1,1]){
      const x=side*9
      if(ranches.some(a=>Math.abs(a-d)<5)&&side===1)continue
      const p=groundPoint(d,x,.57)
      b.box(p,.16,1.652,.15,heading(d),wood,-1)
      for(const y of [.44,.82,1.2])beam(b,groundPoint(d,x,y),groundPoint(d+4,x,y),.085,.13,wood,-1)
    }
  }
  if((d-38)%48===0){
    const x=-11.5,p=groundPoint(d,x,4.6)
    b.box(p,.237,10.4,.238,heading(d),wood,-1)
    b.box(groundPoint(d,x,9.14),3.33,.17,.2,heading(d),wood,-1)
    for(const a of [-1.35,0,1.35]){
      const q=groundPoint(d,x,9.43),r=groundPoint(d+48,x,9.43)
      q.x+=a;r.x+=a
      b.box(q,.14,.42,.14,heading(d),blue,.15)
      if(ranges(d+48,bridges,18)||ranges(d+48,tunnels,13)||d+48>3660)continue
      const at=i=>{const t=i/8,p=q.clone().lerp(r,t);p.y-=2.8*t*(1-t);return p}
      for(let i=0;i<8;i++)beam(b,at(i),at(i+1),.041,.041,steel)
    }
  }
}
function crossing(b,d,shed){
  const half=shed?24:8
  const top=altitude(d)+6.87
  for(let k=-half;k<=half;k+=4){
    const t=d+k,y=altitude(t)
    for(const side of [-1,1]){
      const l=side*5.82
      const base=Math.min(y,terrainHeight(t,l))-.34
      place(b,t,l,(base+y+6.42)/2,.77,y+6.42-base,shed&&side<0?.86:4.32,slab)
      place(b,t,l,y+5.99,1.46,.81,4.6,steel)
    }
    place(b,t,0,y+6.63,14,1.06,4.95,slab)
    place(b,t,0,y+7.27,14.3,.42,4.975,shed?steel:[.302,.352,.137])
    if(shed){
      for(const side of [-1,1])place(b,t,4.32*side,y+6.064,.22,.084,2.45,[1,.774,.422],2.14)
    }
  }
  if(!shed){
    const rand=random(d+99104)
    for(let j=0;j<27;j++){
      const x=rand()*12.7-6.35,t=d-7.42+rand()*14.84,h=1.1+rand()*3.3
      place(b,t,x,altitude(t)+7.47+h*.25,.1,h*.5,.1,wood)
      for(let k=0;k<3;k++){
        const z=altitude(t)+7.33+h*(.18+k*.213)
        const w=(.22-.041*k)*h
        const tip=roadPoint(t,x,z+.48*h-altitude(t)-bank(t)*x)
        for(let f=0;f<6;f++){
          const foot=i=>tip.clone().add({x:w*Math.cos(i*Math.PI/3),y:-h*.48,z:w*Math.sin(i*Math.PI/3)})
          b.face(foot(f),foot(f+1),tip,tip,pine)
        }
      }
    }
    for(const side of [-1,1]){
      const end=groundPoint(d,side*35,-1)
      for(let i=0;i<12;i++){
        const t=i/12
        place(b,d,side*(7+i*2.33),top+(end.y-top)*t-2,2.8,4.85,18,[.288,.318,.157])
      }
    }
  }
}
export function railway(d){
  const r=channel(d)
  return {station:d,level:Math.min(altitude(d)-13,r.level+7),left:-r.center-r.width-22,right:45}
}
function tracks(b,d){
  const {left,right,level:y}=railway(d)
  const center=(left+right)/2,p=roadPoint(d,center);p.y=y
  const yaw=heading(d),shift=(l,z,h)=>{
    const a=roadPoint(d,l);a.x+=z*Math.sin(yaw);a.z-=z*Math.cos(yaw);a.y=y+h;return a
  }
  b.box(p,right-left,1.46,4.25,yaw,steel)
  for(let i=left;i<right;i+=1.22)b.box(shift(i,0,.79),.29,.17,2.77,yaw,wood,-1)
  for(const side of [-1,1])b.box(shift(center,side*.73,.938),right-left,.17,.18,yaw,slab,.53)
  for(let i=left+13;i<right;i+=23){
    const h=Math.max(.1,y-terrainHeight(d,i)+4)
    b.box(shift(i,0,-h*.5),1.81,h,3.85,yaw,slab)
  }
}
export function canadianWorks(b,start){
  const first=b.idx.length
  for(let d=start;d<start+80;d+=2)foothills(b,d)
  const owns=d=>d>=start&&d<start+80
  for(const d of [...ranches,...cabins])if(owns(d))homestead(b,d,cabins.includes(d))
  for(const d of crossings)if(owns(d))crossing(b,d,false)
  for(const d of sheds)if(owns(d))crossing(b,d,true)
  for(const d of [9124,17988])if(owns(d))tracks(b,d)
  if(start===-160){
    const r=random(7791)
    for(let i=0;i<35;i++){
      const p=roadPoint(-328);p.x+=(r()-.5)*550;p.z+=r()*175
      const h=40+82*r()
      p.y=h*.5
      b.box(p,11+r()*15,h+30,16,0,[.21,.284,.34])
    }
    const tower=roadPoint(-348)
    for(const [y,w,h,c] of [[72,6,150,slab],[139,23,12,red],[157,1,34,pale]]){
      tower.y=y;b.box(tower,w,h,w,0,c)
    }
  }
  for(let i=first;i<b.idx.length;i++)b.contour.push(b.idx[i])
}
