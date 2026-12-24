import {canada,world} from './world/world-registry.js'
import {depots} from './world/canada/depots.js'
import {reaches,pads} from './world/canada/route.js'
import {Vector3, MathUtils} from 'three'
export const {clamp,lerp}=MathUtils
export const mix=lerp
export const TAU=Math.PI*2
export const LENGTH=24000, STAGE=4000, CHUNK=80, PAVE=4.25, RAIL=4.68
export const sections=world.stages??[
  {name:'Lago di Sera',label:'Lakeside',start:0},
  {name:'Bosco Verde',label:'Old forest',start:4000},
  {name:'San Luca',label:'The villages',start:8000},
  {name:'Val di Rocca',label:'Upper valley',start:12000},
  {name:'Passo delle Aquile',label:'Mountain pass',start:16000},
  {name:'Costa d’Oro',label:'Sunset coast',start:20000}
]
export const finishName=world.finish??'Punta Stella'
export const tunnels=[[1472,1648],[5352,5512],[7112,7352],[10400,10560],[12912,13128],[14800,14944],[16312,16720],[19040,19144],[21136,21336],[22960,23152]]
export const bridges=[[712,1032],[2896,3128],[5896,6080],[8936,9312],[11304,11576],[14104,14456],[17832,18144],[19712,19928],[20600,20976],[22520,22704],[23592,23792]]
export const towns=[[2096,2392],[3248,3520],[7792,8544],[9632,9920],[10720,11112],[12128,12400],[15304,15648],[18640,18840],[21456,21920],[23232,23472]]
export const creeks=[[3720,4676],[4968,5264]]
export const forests=[[185,593],[1100,1440],[1730,1920],[2512,2776],[3696,5312],[5528,5856],[6224,7056],[7384,7624],[9440,9592],[11592,11960],[12600,12880],[13296,13904],[15016,15208],[15920,16200],[18360,18592],[19360,19648],[22064,22416]]
export const ranges=(d,arr,pad=0)=>{
  for(let i=0;i<arr.length;i++){
    const a=arr[i]
    if(d<a[0]-pad)return null
    if(d<=a[1]+pad)return a
  }
  return null
}
export function smooth(a,b,x){
  const f=clamp((x-a)/(b-a),0,1)
  return f*f*(3-2*f)
}
export function blend(d,list,pad){
  const m=ranges(d,list,pad)
  return m?smooth(-pad,0,Math.min(d-m[0],m[1]-d)):0
}
// Extra pavement on *each* side. Leave room for the fixed abutments,
// parapets, sidewalks and tunnel wings. Fit the taper to the same 2 m
// cross sections used in the WebGL mesh. No trigonometry or range scans
// on the wheel-contact and traffic hot paths.
export const passingWidth=canada?.40:0
const extra=new Float32Array(LENGTH/2+1)
if(canada){
  extra.fill(passingWidth)
  for(const [group,buffer] of [[bridges,26],[tunnels,16],[towns,8],[[[23910,LENGTH]],12]]){
    for(const [start,end] of group){
      const first=Math.max(0,start-buffer-60),last=Math.min(LENGTH,end+buffer+60)
      for(let d=first;d<=last;d+=2){
        const dist=Math.max(start-d,d-end)-buffer
        extra[d/2]=Math.min(extra[d/2],passingWidth*smooth(0,60,dist))
      }
    }
  }
}
export function widening(d){
  const x=clamp(d*.5,0,LENGTH*.5),i=Math.min(LENGTH/2-1,Math.floor(x))
  return extra[i]+(extra[i+1]-extra[i])*(x-i)
}
export const pavedHalfWidth=d=>PAVE+widening(d)
export const edgeLine=d=>3.937+widening(d)
// Broken stripe on the player's side in the more open passes. The other
// side stays solid. These are game cues, not a claim of traffic clearance.
export const passingSections=canada?[[1152,1368],[2604,2760],[3936,4068],[4764,4932],
  [5028,5196],[8628,8832],[10140,10308],[13212,13500],[15936,16116],[20088,20220]]:[]
const dashed=new Uint8Array(LENGTH/2+1)
for(const [a,b] of passingSections)dashed.fill(1,a/2,b/2)
export const passingSection=d=>d>=0&&d<LENGTH&&dashed[Math.floor(d*.5)]===1
export const pavementRows=[-4.585,-3.96,-2.36,0,2.36,3.96,4.585]
export function pavementX(d,l){
  return Math.abs(l)>3.95?l+Math.sign(l)*widening(d):l
}
export function random(seed){
  let x=seed|0
  return ()=>{
    x=x+0x6d2b79f5|0
    let t=Math.imul(x^x>>>15,1|x)
    t=t+Math.imul(t^t>>>7,61|t)^t
    return ((t^t>>>14)>>>0)/4294967296
  }
}
function hash(i){
  let k=Math.imul(i^0x51b7028f,0x68e31da4)
  k=Math.imul(k^(k>>>14),0x1b56c4e9)
  return ((k^k>>>13)>>>0)/2147483648-1
}
export function noise(x,z){
  const i=Math.floor(x),j=Math.floor(z),fx=smooth(0,1,x-i),fz=smooth(0,1,z-j)
  const k=i+j*9311
  return mix(mix(hash(k),hash(k+1),fx),mix(hash(k+9311),hash(k+9312),fx),fz)
}
export const stageAt=d=>clamp(Math.floor(d/STAGE),0,sections.length-1)
export function timeStr(t){
  if(!(t>=0)||!Number.isFinite(t))return '–:––.–––'
  const ms=Math.floor(t*1000+1e-6)
  return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')
}
// All world queries share the same arc length table. Positive offset is the uphill shoulder.
const pad=1600, size=LENGTH+pad*2+10
const X=new Float64Array(size), Z=new Float64Array(size), Y=new Float64Array(size),
      A=new Float64Array(size), K=new Float64Array(size), S=new Float64Array(size), B=new Float64Array(size)
const elevation=[
  [-1700,48],[-200,68],[0,62],[181,55],[530,61],[1130,85],[1600,67],[2270,34],[2690,25],[2970,39],[3500,20],[4040,38],
  [4700,71],[4960,68],[5540,95],[5910,121],[6400,99],[6760,103],[7350,57],[7800,26],[8400,11],[8750,24],[9170,29],[9610,18],[10106,36],[10740,62],[11060,65],[11450,88],[11720,79],[12410,117],
  [13190,174],[13600,185],[14180,217],[14600,198],[15500,267],[15940,289],[16380,322],[16700,338],[17440,354],[18000,326],[18300,301],[18880,278],[19400,242],[19770,214],[20100,222],[20600,184],[21030,163],[21440,135],[22040,119],[22540,83],[23010,75],[23400,47],[23870,58],[24180,65],[25700,72]
]
function sampleSpline(points,d,i){
  const [a,y]=points[i], [b,t]=points[i+1], [c,r]=points[Math.max(0,i-1)], [e,q]=points[Math.min(i+2,points.length-1)]
  const f=(d-a)/(b-a)
  const m0=(t-r)*(b-a)/(b-c),m1=(q-y)*(b-a)/(e-a)
  return mix(y,t,f*f*(3-2*f))+f*(1-f)*((1-f)*m0-f*m1)
}
const initHeading=[[-1700,0],[-440,-.16],[-189,.31],[-76,-.028],[-12,-.009],[5,.007],[73,.395],[105,.48],[190,-.281],[235,-.336],[317,.385],[376,.416],[468,-.174],[552,-.465],[661,.199],[721,.192],[851,-.354],[999,-.196]]
function buildPath(){
  const nodes=initHeading.slice()
  const rng=random(0xd66e21)
  let d=999,a=-.196
  while(d<LENGTH+pad+20){
    const sec=stageAt(d)
    const twist=[.9,.93,.84,1.04,1.16,.90][sec]
    const b=rng()>.73?a*.48+(rng()-.5)*.51:-Math.sign(a||1)*(.15+rng()*.57)*twist
    const span=Math.max(Math.abs(a-b)*[118,107,132,100,86,111][sec],(74+rng()**2*125)/twist)
    d+=span
    nodes.push([d,b]);a=b
    if(rng()<.21){
      d+=28+26*rng()
      a*=.945; nodes.push([d,a])
    }
  }
  let gi=0,hi=0
  for(let i=0;i<size;i++){
    const d=i-pad
    while(d>nodes[gi+1][0])gi++
    while(d>elevation[hi+1][0])hi++
    A[i]=sampleSpline(nodes,d,gi)
    Y[i]=sampleSpline(elevation,d,hi)+1.55*Math.sin(.019*d+.16)+.8*Math.sin(.0083*d+.51)+.117*Math.sin(d*.047)
    if(i>0){
      const theta=(A[i-1]+A[i])*.5
      const len=Math.sqrt(1-(Y[i]-Y[i-1])**2)
      X[i]=X[i-1]+Math.sin(theta)*len;Z[i]=Z[i-1]-Math.cos(theta)*len
    }
  }
  for(let i=1;i<size-1;i++){
    S[i]=(Y[i+1]-Y[i-1])*.5
    K[i]=(A[i+1]-A[i-1])*.5
    B[i]=clamp((A[Math.min(size-1,i+15)]-A[Math.max(0,i-15)])*-.114,-.065,.065)
  }
  const ox=X[pad],oz=Z[pad]
  for(let i=0;i<size;i++){X[i]-=ox;Z[i]-=oz}
}
buildPath()
const get=(data,d)=>{const a=clamp(d+pad,1,size-3),i=Math.floor(a);return mix(data[i],data[i+1],a-i)}
export const heading=d=>get(A,d), grade=d=>get(S,d), altitude=d=>get(Y,d), curve=d=>get(K,d), bank=d=>get(B,d)
export function roadPoint(d,l=0,h=0,target=new Vector3()){
  const a=heading(d)
  return target.set(get(X,d)+l*Math.cos(a),get(Y,d)+h+l*bank(d),get(Z,d)+l*Math.sin(a))
}
export function direction(d,target=new Vector3()){
  const a=heading(d)
  return target.set(Math.sin(a),grade(d),-Math.cos(a)).normalize()
}
export function sidePoint(d,l,h=0,target=new Vector3()){
  const limited=clamp(l,-32,32)
  roadPoint(d,limited,h,target)
  target.x+=l-limited
  return target
}
export const creekExtent=d=>blend(d,creeks,31)
export const creekWidth=d=>10.84+1.38*noise(d*.034,932)+.516*noise(d*.093,388)
// Sample the longitudinal profile through a monotone warp. Closely
// spaced contours form little pools and rapids without reversing the flow.
export const creekHead=d=>altitude(d+1.538*Math.sin(.45*d)+.171*Math.sin(1.34*d))-.388+bank(d)*5.25
// Uneven banks left by the plough. Their height also controls the snow
// coverage in the ground material. Keep the kerbs and bridge joints clear.
export function drift(d,l){
  if(d<16732||d>18344)return 0
  const width=Math.abs(l)-widening(d)
  if(width<4.53||width>8.38)return 0
  const verge=smooth(4.53,5.25,width)*(1-smooth(5.41,8.38,width))
  const line=smooth(16732,16926,d)*(1-smooth(17980,18344,d))*(1-blend(d,bridges,35))
  const pile=noise(d*.056,Math.sign(l)*8+.047*width)+.313*noise(d*.311,l*.651)
  return (.023+.287*smooth(-.223,.794,pile))*line*verge
}
export function terrainHeight(d,l){
  if(canada)return inlandHeight(d,l)
  return originalHeight(d,l)
}
function originalHeight(d,l){
  if(l< -32){
    // Continue the road section down to the actual water level. The old
    // profile resumed climbing offshore and was cut off at a constant
    // offset, leaving angular yellow wedges across the mouth of a bay.
    if(l<=-166)return -7
    const edge=terrainHeight(d,-32)
    if(edge<0)return -7
    const wood=blend(d,forests,76)
    const broad=noise(d*.0082,62.59),bay=noise(d*.021,19.36)
    const span=clamp(7+Math.pow(edge,.863)*1.32+wood*18+broad*18+bay*9,13,142)
    const x=-l-32
    const along=noise(d*.052,x*.039)+.47*noise(d*.119,x*.092)
    const f=(x+smooth(0,22,x)*(along*4.32+2.35*noise(d*.155,x*.182)))/span
    const rough=(3.47*along+7.82*broad+4.31*bay+2.64*noise(d*.029,x*.031))*smooth(0,13,x)
    // Shadowed ribs alternate with lower coves. Even in heavily wooded
    // areas the outermost points meet the lake on an irregular contour.
    const rib=1.-Math.abs(noise(.034*d+x*.006,x*.032))
    // Vertical curtains at the end of a gallery used to read as straight
    // triangular ramps across the lake. Interleave a short crest, steeper
    // joint faces and a longer foot of loose stone. The surface still
    // shares its first point with the regularly spaced verge survey.
    const cap=smooth(47,108,edge)
    const fault=noise(d*.031+x*.014,104.31+x*.022)
    const offset=.107*cap*fault+.041*noise(d*.137,x*.053)
    const front=f+offset*smooth(0,.26,f)
    const scar=.221*smooth(-.04,.261,front)+.493*smooth(.192,.424,front)+
               .213*smooth(.373,.767,front)+.073*smooth(.61,.931,front)
    const fall=mix(f,scar,.802*cap*smooth(0,7,x))
    const fluting=(rib-.558)*6.7+noise(d*.162,x*.263)*2.61
    const base=rough*(1.-smooth(.78,1.08,f))
    const shoulder=smooth(0,.157,f)*(1.-smooth(.54,1.,f))
    const y0=edge*(1.-fall)+base+shoulder*(rib*7.9-6.+cap*fluting*1.72)
    return mix(clamp(y0,-7,Math.max(6,edge+3)), -7, smooth(107,134,x))
  }
  const a=Math.max(0,Math.abs(l)-PAVE)
  const rocky=(noise(d/21,l/9)+.55*noise(d/7,l/3)+.2*noise(d/2,l/1.26))*Math.min(3.1,.07+a*.128)
  const viaduct=blend(d,bridges,24)
  const village=blend(d,towns,32)
  const wood=blend(d,forests,76)
  const cliff=blend(d,tunnels,35)
  const gradeBias=bank(d)*clamp(l,-32,32)
  let height
  if(l>0){
    const strength=.87+.31*Math.cos(d*.021)+.56*noise(d/83,15)
    height=.043+Math.max(0,a-.95)*(.78+.36*strength)*Math.max(.16,strength)
    height+=rocky+.14*noise(d*.24,l*.2)
    height+=smooth(.6,10,a)*cliff*11.6
    height=mix(height,Math.max(0,a-14)*1.07+.01+rocky*.16,village)
    if(d>3686&&d<5296&&l<21){
      const ext=creekExtent(d)
      if(ext>0){
        const end=creekWidth(d)
        const channel=smooth(5.03,6.55,l)*(1-smooth(end-1.62,end+.57,l))
        const flood=creekHead(d)-altitude(d)-gradeBias-.44+rocky*.212
        const rise=.113+Math.max(0,l-end)*(.87+strength*.722)+rocky*.678
        const slope=mix(rise,height,smooth(end+2.35,20.,l))
        height=mix(height,mix(slope,flood,channel),ext*smooth(4.93,5.51,l))
      }
    }
  }else{
    const slope=1.09+.35*noise(d*.009,52)
    height=.01-Math.max(0,a-1.11)*slope+rocky
    height=mix(height,Math.max(0,a-1.32)*(.35+noise(d*.019,42)*.32)+rocky*1.29,wood*.98)
    height=mix(height,.01+rocky*.11-Math.max(0,a-14)*1.17,village*.78)
    height=mix(height,Math.max(0,a-.33)*1.41+rocky+11*smooth(.8,8,a),cliff)
  }
  const y=altitude(d)+gradeBias-.038+smooth(0,.84,a)*height+drift(d,l)
  // The cut under a bridge is full width beneath the deck. Farther
  // out, gullies meet it at oblique angles. Keep the abutments fixed.
  const west=smooth(10,32,-l)
  let notch=viaduct
  if(west&&ranges(d,bridges,56)){
    const swale=blend(d,bridges,39+12*noise(d*.038,l*.147))
    notch=mix(viaduct,swale,west)
  }
  let final=mix(y,Math.min(-3,y-51),notch)
  if(l>25){
    const p=sidePoint(d,l)
    const n=noise(p.x*.006,p.z*.006)
    const far=altitude(d)+10+Math.min(126,l*.433)*(.68+.56*n)+noise(d*.019,l*.052)*6
    final=mix(final,far,smooth(25,84,l))
  }
  if(l< -29)final-=(-(l+29)/54)*Math.max(0,final+5)*.81
  return final
}
export function groundPoint(d,l,h=0){
  const v=sidePoint(d,l);v.y=terrainHeight(d,l)+h
  return v
}
export function tunnelShade(d){
  const m=ranges(d,tunnels,9)
  return m?smooth(-7,9,Math.min(d-m[0],m[1]-d)):0
}

// Each reach has a level surface below both its abutments. The same
// moving bank line feeds terrain, sound, chart, relief and water meshes.
for(const reach of reaches){
  let low=Infinity
  for(let d=reach[0];d<=reach[1];d++)low=Math.min(low,altitude(d))
  reach.level=Math.max(2,low-(reach[3]>55?8:13))
}
export function channel(d){
  const r=ranges(d,reaches)
  if(!r)return null
  const fade=smooth(0,93,Math.min(d-r[0],r[1]-d))
  const center=r[2]+noise(d*.011,8)*6+noise(d*.0035,13)*6
  const width=Math.min(center-18,r[3]*(.97+.13*noise(d*.013,9)))*Math.sqrt(fade)
  const span=ranges(d,bridges,8)
  const crossing=span?smooth(-8,21,Math.min(d-span[0],span[1]-d)):0
  const left=-center-width
  const right=mix(-center+width,22+noise(d*.054,12)*4,crossing)
  return {center,width,left,right,level:r.level,fade,name:r[4]}
}
// Station lots do not overlap. Resolve their centers by meter so every
// terrain and vegetation sample avoids a scan over all the buildings.
const lot=new Uint16Array(LENGTH+32)
if(canada)for(const at of pads)lot.fill(at,at-13,at+14)
export function stationYard(d,l){
  if(l<5.1||l>21)return false
  const at=lot[Math.floor(d)]
  return !!at&&Math.abs(at-d)<(l>7?8.2:3.8)&&depots.includes(at)
}
// Regional landforms are anchored to the road survey, with one continuous
// coordinate for the relief plate, the near slope and the distant ranges.
// Values are art-directed for the compressed route, in world meters.
export function mountainRelief(d,l){
  const x=Math.abs(l)
  if(x<=38||d<2180||d>25500)return 0
  const rock=smooth(2180,4690,d)
  const rim=smooth(90,610,x)*(1-smooth(1240,2020,x))
  const side=l<0?-1:1
  const turn=d+side*.23*x+58*noise(d*.0021,side*43.1)
  // The alternating ledges along the Bow Valley are gently tilted.
  const bow=smooth(3390,5470,d)*(1-smooth(10500,12200,d))
  const beds=noise(.0019*turn,side*7.2)+.31*noise(.0061*turn,side*12)
  const bench=smooth(.16,.55,beds)+.73*smooth(-.43,-.13,beds)-.71
  const spurs=1-Math.abs(noise(.0041*turn,.002*l))
  const benchRise=bow*(28*bench+19*spurs)
  // Concave lake basins backed by a steep glacial headwall. The ramp
  // starts upslope of the water mesh, leaving channels free of spurs.
  const divide=smooth(10960,13560,d)*(1-smooth(16500,17980,d))
  const cirque=1-Math.abs(noise(.00118*turn,side*4.68))
  const threshold=510+147*cirque+53*beds
  const wall=smooth(threshold-90,threshold+100,x)
  const ice=divide*(wall*(169+91*spurs)-73*cirque*(1-wall))
  // Kicking Horse narrows on the east. Broad avalanche chutes open
  // below the crests on the approaches to Rogers Pass.
  const canyon=smooth(16960,17690,d)*(1-smooth(18660,19680,d))
  const selkirk=smooth(18820,20440,d)*(1-smooth(22400,24480,d))
  const gap=1-smooth(.055,.48,Math.abs(noise(.0037*turn,side*18.3)))
  const spur=canyon*(l>0?99:42)*(.56+.44*spurs)*smooth(42,188,x)*(1-smooth(280,560,x))
  const skirt=smooth(38,146,x)*(1-smooth(345,655,x))
  return rock*(skirt*(benchRise+selkirk*(22-37*gap))+spur+
    rim*(bow*(86*bench+53*spurs)+ice+selkirk*(154-217*gap+65*spurs)))
}
function inlandHeight(d,l){
  const x=Math.abs(l),base=altitude(d)
  const grass=1-smooth(3430,4170,d)
  const plain=grass*(1-blend(d,tunnels,60))*(1-blend(d,bridges,30))
  const roll=noise(d*.014,l*.026)*2.8+noise(d*.005,l*.008)*10
  let y=originalHeight(d,clamp(l,-32,32))
  if(x>32){
    const steppe=base-12+roll*1.6
    const bluff=base+(l>0?10:-24)+roll*1.5
    const valley=mix(bluff,steppe,grass)
    y=mix(y,valley,smooth(32,75,x))
    const foot=smooth(l>0?42:129,420,x)
    const ridge=noise(d*.0043,l*.005)+.44*noise(d*.018,l*.022)+.13*noise(d*.052,l*.051)
    y+=foot*mix(194+ridge*118,28+ridge*22,grass)+mountainRelief(d,l)
  }
  if(plain>0)y=mix(y,base+bank(d)*clamp(l,-12,12)+roll*.34*smooth(8,18,x),plain*smooth(4.55,6.5,x)*(1-smooth(40,114,x)))
  if(l< -10||ranges(d,bridges,16)){
    const r=channel(d)
    if(r){
      const a=Math.max(r.left-l,l-r.right)
      const cut=1-smooth(-5,18,a)
      const grain=noise(d*.043,x*.12)
      const bed=r.level-5+Math.max(0,a)*.47+grain
      const reach=blend(d,bridges,16)
      y=mix(y,Math.min(y,bed),cut*Math.max(smooth(10,19,-l),reach)*r.fade)
      // Fill the old sea-level chasm with sediment. Hide the outer
      // strips of the mesh in the bank on both sides of a crossing.
      const floor=r.level+Math.max(-6,Math.min(11,.69*a-1.5))+grain
      if(reach)y=mix(y,Math.max(y,floor),reach*r.fade*(1-smooth(45,74,a)))
    }
  }
  const at=l>5.1&&l<30&&lot[Math.floor(d)]
  if(at){
    // The porch reaches the shoulder. Cut a level approach across the
    // entire yard, including the narrow terrain strip below the stair.
    const yard=depots.includes(at)
    const rise=yard?smooth(5.1,6.24,l):smooth(6,10,l)
    const pad=(1-smooth(yard?9:7,13,Math.abs(at-d)))*rise*(1-smooth(21,30,l))
    y=mix(y,altitude(at)+bank(at)*9+.12,pad)
  }
  // Cut the bank under the added shoulder. Ground triangles run from
  // 4.54 to 4.97 to 5.57 m. Keep their inner edge below the crowned
  // asphalt but preserve the terrain elevation behind the posts.
  if(x<5.58){
    const w=widening(d)
    if(x<=4.54||w>0){
      // The tire can sit on the triangle joining 4.235 and 4.54 even
      // before a taper starts. Cut both ends, not just its contact point.
      const ramp=x<=4.54?1:smooth(0,.18,w)
      const cap=base+bank(d)*l-.00117*x*x-.032+Math.max(0,x-4.97)*.46
      y=mix(y,Math.min(y,cap),ramp)
    }
  }
  // The last wide road-tile facet (202 to 331 m) overlaps the
  // permanent range. Sink its outer edge below that surface before
  // the coverage dissolve so it cannot leave a bright triangular lip.
  const burial=smooth(202,331,x)
  // Leave a low moraine above the lake for firs, then bury the final
  // surface under the permanent mountain wall.
  const moraine=base+12+roll*.74-122*smooth(331,468,x)
  return Math.max(.65,mix(y,Math.min(y,moraine),burial))
}
