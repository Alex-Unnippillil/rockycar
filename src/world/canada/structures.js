// Append fixed works to the existing 80 m road packets. Geometry is emitted
// once per station, including when a deck straddles a chunk boundary.
import {station} from './stations.js'
import {depots} from './depots.js'
import {heading,altitude,terrainHeight,roadPoint,sidePoint,groundPoint,random,channel,bridges,ranges,tunnels,bank} from '../../route.js'
import {windpumps,floatDocks,trussSpans,ranches,crossings,sheds,cabins,granaries,fireTowers,marinas,railStations} from './route.js'
const wood=[.365,.212,.131], pale=[.804,.751,.601], red=[.572,.119,.071]
const slab=[.473,.466,.41], steel=[.177,.215,.235], blue=[.116,.206,.254],pine=[.097,.207,.124]
const place=(b,d,l,y,w,h,z,c,s=0)=>b.box(roadPoint(d,l,y-altitude(d)-bank(d)*l),w,h,z,heading(d),c,s)
function beam(b,p,q,w,h,c,s=0){
  const axis=q.clone().sub(p)
  const right=axis.clone().set(-axis.z,0,axis.x)
  if(right.lengthSq()<1e-8)right.set(1,0,0)
  right.normalize()
  const up=right.clone().cross(axis).normalize().multiplyScalar(.5*h)
  right.multiplyScalar(.5*w)
  const corner=(point,x,y)=>point.clone().addScaledVector(right,x).addScaledVector(up,y)
  const ring=point=>[corner(point,-1,-1),corner(point,1,-1),corner(point,1,1),corner(point,-1,1)]
  const front=ring(p),back=ring(q)
  b.face(...front,c,s)
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    b.face(front[i],back[i],back[j],front[j],c,s)
  }
  b.face(...back.reverse(),c,s)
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
  box(15.5,foundation-.47,9,1.28,10.9,slab,-3)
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
  if(lodge){
    box(17.92,roof+1.57,.91,3.6,1.17,slab,-3)
    box(17.92,roof+3.42,1.16,.18,1.4,steel)
    box(9.72,foundation+.294,2.711,.31,10.76,wood,-1)
    box(9.72,foundation+3.348,2.794,.31,10.93,wood,-1)
    for(let i=-2;i<=2;i++){
      b.box(at(8.61,i*2.52,1.858),.21,3.17,.21,heading(d),wood,-1)
      b.box(at(8.61,i*2.52,3.64),.19,1.22,.19,heading(d),wood,-1)
      b.box(at(8.765,i*2.52,2.87),.18,.256,.193,heading(d),[.996,.679,.271],.44,.93)
    }
    box(8.61,foundation+4.14,.124,.12,10.23,pale)
    // Timber-framed verandah with a stone plinth and a short flight of
    // treads. Keep the supports behind the guard even on a banked bend.
    const part=(x,z,y,w,height,len,c,s=-1)=>b.box(at(x,z,y),w,height,len,heading(d),c,s)
    for(let i=0;i<3;i++)part(8.19-.32*i,0,.381-i*.154,.346,.136,2.11,wood)
    for(const side of [-1,1]){
      for(const col of [0,1,2]){
        const z=side*col*2.52
        if(side===1||col)part(8.61,z,.465,.428,1.53,.452,slab,-3)
        if(col<2){
          beam(b,at(8.61,z,2.19),at(8.61,z+.86*side,3.23),.14,.164,wood,-1)
          beam(b,at(8.61,z+2.52*side,2.19),at(8.61,z+1.66*side,3.23),.14,.164,wood,-1)
        }
      }
      for(let i=0;i<10;i++)part(8.61,side*(.24+i*.483),3.806,.069,.677,.069,pale)
      // Red slatted park chairs on the deck, facing out over the pass.
      const z=side*3.73
      for(let j=-2;j<=2;j++){
        const h=1.567-.034*j*j
        const offset=z+j*.114
        beam(b,at(9.48,offset,.812),at(9.752,offset,h),.102,.055,red)
        part(9.284,offset,.829,.527,.046,.104,red,0)
      }
      for(const u of [-.324,.324]){
        part(9.084,z+u,.758,.084,.621,.07,red,0)
        part(9.263,z+u,1.058,.716,.065,.11,red,0)
        beam(b,at(9.023,z+u,.851),at(9.756,z+u,.459),.079,.099,red)
      }
    }
  }
  // Flashing and vertical battens give each roof a standing seam.
  for(let i=-8;i<=8;i++)for(const side of [-1,1]){
    beam(b,at(15.5,.68*i,h+2.88),at(15.5+side*5,.68*i,h-.288),.064,.068,steel,.39)
  }
  for(let j=0;j<2;j++){
    const side=j?1:-1
    const pane=at(15.5,5.349*side,h+1.054)
    b.box(pane,1.12,1.12,.094,heading(d),trim)
    b.box(at(15.5,5.407*side,h+1.054),.917,.931,.053,heading(d),blue,-4)
    for(let n=-2;n<=2;n++)b.box(at(15.5,5.441*side,h+1.054+n*.162),.953,.055,.06,heading(d),trim)
  }
  for(const z of [-3.9,-2.15,0,2.15,3.9]){
    for(const y of lodge?[1.68,4.28]:[2.11]){
      const door=z===0&&y<3
      const size=door?2.97:1.35,Y=door?1.57:y
      b.box(at(11.06,z,Y),.174,size+.26,door?2.31:1.37,heading(d),pale)
      b.box(at(10.94,z,Y),.145,size,door?2.05:1.16,heading(d),door?wood:blue,door?-1:-4)
      b.box(at(10.858,z,Y),.04,size,.079,heading(d),trim)
      if(!door){
        b.box(at(10.858,z,Y+.158),.045,.054,1.16,heading(d),trim)
        b.box(at(10.812,z,Y-size*.5-.012),.299,.099,1.459,heading(d),pale)
      }else if(!lodge){
        for(const side of [-1,1]){
          for(const dir of [-1,1])beam(b,at(10.789,.086*side,Y+1.42*dir),at(10.789,.986*side,Y-1.42*dir),.085,.084,pale)
        }
      }
    }
  }
}
function foothills(b,d){
  if(d< -44||d>3660||ranges(d,bridges,18)||ranges(d,tunnels,13))return
  if(d%4===0){
    for(const side of [-1,1]){
      const x=side*9
      if(side===1&&(ranches.some(a=>Math.abs(a-d)<5)||depots.some(a=>Math.abs(a-d)<9)))continue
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
  // Portal sidewalls also enclose the depth-clipped ends of the train.
  for(const side of [-1,1]){
    const edge=side<0?left:right
    const at=(x,z,h)=>shift(edge-side*x,z,h)
    b.box(at(-.17,0,2.89),.28,6.41,5.41,yaw,[.016,.019,.019])
    b.box(at(2.9,0,6.272),6.98,1.14,7.91,yaw,slab)
    b.box(at(2.9,0,6.873),7.31,.265,8.24,yaw,steel)
    for(const z of [-1,1]){
      b.box(at(2.83,z*3,.37),6.91,10.83,1.36,yaw,slab)
      b.box(at(6.343,z*2.956,3.2),.282,5.24,.683,yaw,pale)
      b.box(at(6.5,z*2.915,5.16),.231,.287,.341,yaw,[.981,.521,.177],0,1.33)
    }
  }
  for(let i=left+13;i<right;i+=23){
    const h=Math.max(.1,y-terrainHeight(d,i)+4)
    b.box(shift(i,0,-h*.5),1.81,h,3.85,yaw,slab)
  }
}
// Place a level building in the local tangent frame. Sample the footing
// elevation under each post so the uphill and downhill sides both land.
function site(d,l,y){
  const origin=sidePoint(d,l),a=heading(d),c=Math.cos(a),s=Math.sin(a)
  origin.y=y
  return (x,z,h)=>{
    const p=origin.clone()
    p.x+=x*c+z*s;p.z+=x*s-z*c;p.y+=h
    return p
  }
}
const zinc=[.554,.58,.604],frame=[.11,.145,.144],ivory=[.902,.844,.718]
function grainBins(b,d,l){
  const a=heading(d),base=terrainHeight(d,l),pt=site(d,l,base)
  for(const [x,z,h,r] of [[0,-3.75,12.6,3.16],[0,3.75,10.1,3.1]]){
    const skirt=Math.min(-2,terrainHeight(d+z,l)-base-3)
    const at=(i,y,w)=>pt(x+Math.cos(i*Math.PI/12)*w,z+Math.sin(i*Math.PI/12)*w,y)
    // Corrugated galvanized walls, a rolled eave and a conical cap.
    for(const [low,high,r0,r1,tint] of [[skirt,.27,r+.15,r+.15,slab],[.27,h-2.22,r,r,zinc],
       [h-2.22,h-1.26,r,r,red],[h-1.26,h,r,r,zinc],[h,h+.13,r+.135,r+.135,steel],
       [h+.13,h+1.977,r+.135,.453,pale],[h+1.977,h+2.39,.46,.46,red],[h+2.39,h+2.55,.5,.001,steel]]){
      for(let i=0;i<24;i++){
        b.face(at(i,low,r0),at(i+1,low,r0),at(i+1,high,r1),at(i,high,r1),tint,low>=.27&&high<=h?-5:.52)
      }
    }
    for(let y=1.73;y<h-.37;y+=1.89){
      for(let i=0;i<24;i++)b.face(at(i,y,r+.027),at(i+1,y,r+.027),at(i+1,y+.054,r+.027),at(i,y+.054,r+.027),steel,.33)
    }
    const u=l>0?-1:1
    for(const dz of [-.26,.26])b.box(pt(u*(r+.17),z+dz,h/2),.061,h+.73,.06,a,steel)
    for(let y=.32;y<h+.49;y+=.43)b.box(pt(u*(r+.17),z,y),.064,.052,.562,a,zinc)
    b.box(pt(0,z-r,.93),1.44,2.4,.25,a,steel)
    b.box(pt(0,z-r-.15,.93),1.18,2.22,.09,a,wood,-1)
    beam(b,pt(0,z,h+2.36),pt(-Math.sign(l)*4.98,0,16),.24,.24,steel,.35)
  }
  const offset=-Math.sign(l)*4.98
  b.box(pt(offset,0,7.27),.56,17.8,.56,a,frame)
  b.box(pt(offset,0,16),1.38,1.25,1.33,a,red)
  b.box(pt(offset,0,16.69),1.56,.16,1.49,a,pale)
}
function lookout(b,d,l){
  const a=heading(d),bottom=terrainHeight(d,l),floor=bottom+12.6,pt=site(d,l,floor)
  const box=(x,z,h,w,depth,height,c,s=0,e=0)=>b.box(pt(x,z,h),w,height,depth,a,c,s,e)
  for(const x of [-1,1])for(const z of [-1,1]){
    const low=Math.min(-11,terrainHeight(d+z*2.72,l+x*2.72)-floor-2.2)
    beam(b,pt(x*2.8,z*2.8,low),pt(x*1.98,z*1.98,0),.36,.36,wood,-1)
    for(let j=0;j<3;j++){
      const r=1.98+.24*j,y=-4.25*j
      const p=pt(x*r,z*r,y)
      if(x>0)beam(b,p,pt(-r,z*r,y),.22,.27,wood,-1)
      if(z>0)beam(b,p,pt(x*r,-r,y),.22,.27,wood,-1)
      beam(b,p,pt(-x*(r+.24),z*(r+.24),y-4.25),.14,.18,steel)
      beam(b,p,pt(x*(r+.24),-z*(r+.24),y-4.25),.14,.18,steel)
    }
    for(let j=0;j<4;j++){
      const k=j*1.54
      box(x*3.08,z*k*.5,.59,.062,.062,1.16,pale)
      box(x*k*.5,z*3.08,.59,.062,.062,1.16,pale)
    }
    box(x*3.08,z*3.08,.59,.084,.084,1.16,pale)
    for(let i=0;i<3;i++){
      const j=i*.94
      box(x*2.15,z*j,1.871,.1,.09,1.67,ivory)
      box(x*j,z*2.15,1.871,.092,.096,1.67,ivory)
    }
    // Four triangular sections share the same cap and form a hipped roof.
    const cap=pt(0,0,4.23)
    b.face(pt(x*2.84,z*2.84,2.834),pt(-z*2.84,x*2.84,2.834),cap,cap,red,.34)
  }
  box(0,0,0,6.55,6.55,.36,wood,-1)
  box(0,0,.641,4.41,4.41,.933,red,-1)
  box(0,0,1.884,4.23,4.23,1.572,blue,.79,.227)
  box(0,0,2.756,5.69,5.69,.175,pale)
  for(const side of [-1,1]){
    for(const y of [.62,1.17]){
      box(3.08*side,0,y,.074,6.24,.074,pale)
      box(0,3.08*side,y,6.24,.074,.074,pale)
    }
    box(.268*side,-2.23,-5.96,.05,.06,12.4,steel)
  }
  for(let i=1;i<32;i++)box(0,-2.244,-.39*i,.604,.052,.061,zinc)
  box(.884,.52,5.72,.09,.09,5.1,steel)
  for(let i=0;i<4;i++)box(.884,.52,7.87-.352*i,1.8-.35*i,.063,.075,zinc)
  box(.884,.52,8.32,.163,.163,.206,[.982,.065,.018],.19,1.29)
}
// A planked float and two clinker-built boats in the sheltered water.
// Hull sections share a curved keel. The ends of the sails meet the spars.
function marina(b,d){
  const r=channel(d),l=r.right-17,a=heading(d),pt=site(d,l,r.level)
  const box=(x,z,y,w,depth,height,c,s=0)=>b.box(pt(x,z,y),w,height,depth,a,c,s)
  // The water mesh reaches past the channel edge. Find the first bank
  // above the float and align the ramp to the projected shoreline.
  let bankL=r.right
  while(bankL<r.right+18&&terrainHeight(d,bankL)<r.level+.32)bankL++
  const shore=groundPoint(d,bankL,.1),start=pt(0,0,.37)
  const yaw=Math.atan2(shore.x-start.x,start.z-shore.z)
  beam(b,start,shore,2.22,.32,wood,-1)
  for(const s of [-1,1]){
    const at=(t,h)=>start.clone().lerp(shore,t).add({x:Math.cos(yaw)*s,y:h,z:Math.sin(yaw)*s})
    beam(b,at(0,.84),at(1,.84),.08,.092,steel)
    for(let i=0;i<=10;i++)b.box(at(i*.1,.39),.082,.968,.082,yaw,pale)
  }
  box(0,0,.18,2.9,28,.36,wood,-1)
  for(let i=0;i<48;i++)box(0,(i-23.5)*.58,.39,3,.54,.094,pale,-1)
  for(let j=-2;j<=2;j++)for(const x of [-1.39,1.39]){
    box(x,j*6.58,-.36,.233,.235,2.63,wood,-1)
    box(x,j*6.58,1.02,.26,.26,.18,ivory)
  }
  for(const s of [-1,1]){
    const c=s===1?red:blue
    const boat=(x,z,y)=>pt(-4.32+x,6.57*s+z,y)
    const section=(i,p)=>{
      const u=i/16,h=p[1],w=.32+.68*Math.sin(Math.PI*u)**.55
      return boat(p[0]*w*(1-u**9),9*(u-.5),h+.47*u**4+.13*(1-u)**6)
    }
    const hull=[[-1.46,.91],[-1.52,.73],[-1.41,.18],[0,-.49],[1.41,.18],[1.52,.73],[1.46,.91],[-1.46,.91]]
    for(let i=0;i<16;i++)for(let j=0;j<7;j++){
      const p=hull[j],q=hull[j+1]
      b.face(section(i,p),section(i,q),section(i+1,q),section(i+1,p),j===6?pale:j===0||j===5?ivory:c,.42)
    }
    box(-4.32,6.57*s,1.15,1.9,3.56,.64,ivory)
    box(-4.32,6.57*s,1.24,1.97,2.67,.291,blue,.6)
    beam(b,boat(0,.41,.89),boat(0,.41,12.55),.102,.112,zinc)
    beam(b,boat(0,.41,2.19),boat(0,-3.71,2.19),.083,.095,zinc)
    for(const [end,top,start] of [[-3.66,12.14,2.29],[4.23,10.39,1.58]]){
      const sail=(u,v)=>boat(Math.sin(u*Math.PI)*(1-v)*.76,.415+(end-.415)*u*(1-v),start+(top-start)*v)
      for(let i=0;i<10;i++)for(let j=0;j<8;j++){
        const u=i/10,v=j/8
        b.face(sail(u,v),sail(u+.1,v),sail(u+.1,v+.125),sail(u,v+.125),j===5||j===2&&s>0?c:ivory)
      }
    }
  }
}

// Four-legged prairie windpump. Rotor blades have a shallow twist and
// sheet metal returns on the rims. The pump rod runs into the well cap.
function windpump(b,d,l){
  const pt=site(d,l,terrainHeight(d,l)),a=heading(d)
  const P=(i,y)=>{
    const w=1.52-.101*y
    return pt(i%3===0?-w:w,i<2?-w:w,y)
  }
  b.box(pt(0,.08,.13),1.27,1.21,1.22,a,slab,-3)
  beam(b,pt(0,0,.55),pt(0,0,12.64),.121,.119,steel,.4)
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    b.box(P(i,-.748),.79,2.39,.79,a,slab,-3)
    beam(b,P(i,.16),P(i,12.31),.173,.16,steel,.46)
    for(const y of [0,3,6,9]){
      beam(b,P(i,y+.32),P(j,y+.32),.132,.106,zinc)
      beam(b,P(i,y+.32),P(j,y+3.32),.072,.072,frame)
      beam(b,P(j,y+.32),P(i,y+3.32),.07,.07,zinc)
    }
  }
  for(let i=1;i<25;i++)beam(b,P(0,.39*i),P(1,.39*i),.068,.057,steel)
  b.box(pt(0,0,10.23),2,.17,2.18,a,wood,-1)
  b.box(pt(0,0,12.53),.83,.67,1.31,a,red,.45)
  beam(b,pt(0,.55,12.53),pt(.88,4.33,12.75),.16,.16,steel)
  for(const [y,h,color] of [[-.81,.3,red],[-.51,1.07,ivory],[.56,.32,red]]){
    const at=(t,k)=>pt(.24*t,t,12.57+.04*t+k*(t-1.56)/2.73)
    b.face(at(2.13,y),at(4.45,y),at(4.45,y+h),at(2.13,y+h),color,.43)
  }
  const rotor=(u,r,dz=0)=>pt(r*Math.cos(u),-1.06+dz,12.56+r*Math.sin(u))
  beam(b,pt(0,-1.29,12.56),pt(0,-.47,12.56),.47,.46,red,.64)
  const step=Math.PI/9
  for(let i=0;i<18;i++){
    const u=i*step
    for(const [lo,hi,c] of [[.92,2.66,zinc],[2.66,2.91,red]]){
      const at=(t,r)=>rotor(u+step*t,r,.225*t-.154)
      b.face(at(.12,lo),at(.06,hi),at(.94,hi),at(.83,lo),c,.57)
    }
    if(i%3===0)beam(b,rotor(u,.11),rotor(u,2.52),.066,.06,steel)
    for(const r of [1.087,2.456])beam(b,rotor(u,r,.115),rotor(u+step,r,.115),.054,.054,frame)
  }
}

// A bush plane tied up at the outer end of the float. Its local forward
// direction points towards the bow. All heights reference the lake surface.
function floatplane(b,d){
  const l=channel(d).right-17
  const pt=site(d,l,channel(d).level),a=heading(d)
  const p=(x,z,y)=>pt(-2.59+x,-21.62+z,y)
  const box=(x,z,y,w,length,h,c,s=.41)=>b.box(p(x,z,y),w,h,length,a,c,s)
  const trim=d===13945?blue:red,glass=[.099,.205,.242]
  // Loft a series of elliptical stations along the fuselage and both floats.
  function loft(offset,sections,count){
    const point=([z,h,w,r],i)=>p(offset+w*Math.cos(i*Math.PI*2/count),z,h+r*Math.sin(i*Math.PI*2/count))
    for(let j=1;j<sections.length;j++){
      const s=sections[j-1],t=sections[j]
      for(let i=0;i<count;i++){
        const band=i===0||i===count/2-1
        b.face(point(s,i),point(t,i),point(t,i+1),point(s,i+1),s[4]??(band?trim:ivory),.48)
      }
    }
  }
  loft(0,[[-6.26,2.57,.012,.057,trim],[-5.73,2.55,.159,.246],[-2.16,2.221,.524,.562],
    [-.65,2.168,.837,.934],[1.344,2.173,.876,.928],[2.38,2.128,.736,.619,trim],
    [3.29,2.122,.579,.546,steel],[3.35,2.12,.011,.012]],16)
  for(const side of [-1,1]){
    const x=1.111*side
    loft(x,[[-3.45,.329,.011,.012],[-2.867,.233,.258,.258],[.552,.18,.398,.49],
      [1.764,.198,.409,.436],[3.123,.387,.296,.266],[3.675,.675,.009,.012]],10)
    for(const z of [-1.089,1.613]){
      beam(b,p(x,z,.51),p(side*.526,z,1.8),.095,.122,steel)
      beam(b,p(x,z,.514),p(0,z,.514),.12,.092,zinc)
    }
    // Cabin quarterlights and windshield, with aluminum mullions.
    for(let j=0;j<3;j++)box(.822*side,-.911+j*.781,2.464,.113,.676,.6,glass,-4)
    const front=(t,h)=>p(side*t*(.738-.126*h),1.958-.568*h,2.308+.633*h)
    b.face(front(0,0),front(1,0),front(1,1),front(0,1),glass,-4)
    beam(b,front(1,0),front(1,1),.09,.091,ivory)
    beam(b,p(side*.78,1.073,1.528),p(4.267*side,.599,3.103),.084,.131,ivory)
    for(const [inner,outer,c] of [[0,5.24,ivory],[5.24,5.53,trim],[5.53,6.384,ivory],[6.384,7.014,trim]]){
      const section=[[-1,-.047],[-.036,-.104],[.932,-.037],[1.005,.026],[.622,.169],[-.293,.104],[-1,-.047]]
      const wing=(span,[z,y])=>p(span*side,.55+z*(1-.04*span),3.09+y+.039*span)
      for(let j=1;j<section.length;j++)b.face(wing(inner,section[j-1]),wing(outer,section[j-1]),
        wing(outer,section[j]),wing(inner,section[j]),c,.39)
    }
    box(side*6.991,.56,3.394,.064,1.45,.128,trim)
    box(side*1.25,-5.38,2.631,2.56,1.088,.087,trim)
    const f=(z,h)=>p(.055*side,z,h)
    b.face(f(-6.242,2.58),f(-6.26,4.42),f(-5.62,4.45),f(-4.414,2.56),trim)
    b.face(f(-6.262,3.61),f(-6.262,3.843),f(-5.217,3.85),f(-5.059,3.61),ivory)
  }
  beam(b,p(0,1.948,2.32),p(0,1.399,2.989),.074,.073,ivory)
  for(let i=0;i<3;i++){
    const u=i*2*Math.PI/3+.251
    const tip=r=>p(r*Math.cos(u),3.416,2.114+r*Math.sin(u))
    beam(b,tip(.05),tip(1.053),.113,.164,frame)
    beam(b,tip(1.053),tip(1.194),.104,.149,[.926,.572,.064])
  }
  beam(b,p(0,3.217,2.117),p(0,3.642,2.117),.333,.349,zinc)
  beam(b,p(1.08,3.139,.587),pt(-.87,-13.1,.411),.042,.045,pale)
}

// Through trusses follow the deck in 8 m bays, including its crossfall.
// Join at shared road stations rather than extending a straight grid across a bend.
function truss(b,d,start,end,tint){
  const at=(l,h,t=0)=>roadPoint(d+t,l,h),a=heading(d)
  const rib=(p,q,w,h,c=tint)=>beam(b,p,q,w,h,c,.35)
  const portal=d===start||d===end
  const top=8.24
  for(const s of [-1,1]){
    const x=s*5.35,p=(h,t=0)=>at(x,h,t)
    rib(p(-.54),p(top+.23),.33,.418)
    if(d!==end){
      for(const y of [.35,top])rib(p(y),p(y,8),.448,.47)
      const high=(d-start)%16===0
      rib(p(high?top:.38),p(high?.38:top,8),.243,.357)
      rib(p(top),at(-x,top,8),.149,.19,steel)
    }
    rib(p(top-2.468),at(s*2.72,top),.22,.273)
    for(const h of [.475,top-.117]){
      b.box(p(h),.52,1.06,.911,a,tint,.43)
      for(const t of [-.325,.325])for(const y of [-.341,.341])
        b.box(at(s*5.079,h+y,t),.063,.096,.102,a,zinc,.54)
    }
    if(portal){
      b.box(p(.192),.783,1.89,1.55,a,slab,-3)
      for(let i=0;i<6;i++)b.box(p(1.38+i*.251),.614,.251,.58,a,i%2?frame:[1,.659,.081],.5,i%2?0:.23)
      b.box(p(3.11),.478,.216,.521,a,[1,.542,.075],.59,.84)
    }
  }
  rib(at(-5.35,top),at(5.35,top),.38,.44)
  if(portal){
    rib(at(-4.77,top-.976),at(4.77,top-.976),.24,.222)
    for(let i=-4;i<4;i++)rib(at(i*1.15,top-.934),at((i+.5)*1.15,top),.132,.127)
  }
}

export function canadianWorks(b,start){
  const first=b.idx.length
  for(let d=start;d<start+80;d+=2)foothills(b,d)
  const owns=d=>d>=start&&d<start+80
  for(const d of [...ranches,...cabins])if(owns(d))homestead(b,d,cabins.includes(d))
  for(let i=0;i<depots.length;i++)if(owns(depots[i]))station(b,i,beam)
  for(const [d,l] of granaries)if(owns(d))grainBins(b,d,l)
  for(const [d,l] of fireTowers)if(owns(d))lookout(b,d,l)
  for(const d of marinas)if(owns(d))marina(b,d)
  for(const [d,l] of windpumps)if(owns(d))windpump(b,d,l)
  for(const d of floatDocks)if(owns(d))floatplane(b,d)
  for(const [from,to] of trussSpans)if(from<start+80&&to>=start){
    for(let d=from;d<=to;d+=8)if(owns(d))truss(b,d,from,to,from<10000?red:[.158,.297,.318])
  }
  for(const d of crossings)if(owns(d))crossing(b,d,false)
  for(const d of sheds)if(owns(d))crossing(b,d,true)
  for(const d of railStations)if(owns(d))tracks(b,d)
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
