import {Timberline} from './timberline.js'
import {binary} from '../../asset.js'
import * as T from 'three'
import {LENGTH,sidePoint,terrainHeight,mountainRelief,altitude,channel,smooth,noise,mix,bridges,ranges,heading} from '../../route.js'
import {stripBounds,StripView} from '../../strip-view.js'
import {common,skyFunctions} from '../../light.js'
import {reaches} from './route.js'

// A continuous rock fold on each side. The inner rows tuck under the
// actual shoulder, including at the ends of the streamed road window.
const lateral=[98,121,150.5,182,202,236,270,310,350,390,435,457,480,505,530,555,580,604,630,657,685,713,740,769,800,830,860,887,915,947,980,1025,1070,1160,1290,1480,1650,1940,2320]
const pitch=12.5,start=-1500,end=LENGTH+1500
export function summit(d,l,seed=917){
  const x=Math.abs(l),u=l*.004+seed*3
  const flank=smooth(147,820,x)
  const fold=noise(.0021*d,u*.4)+.44*noise(.0063*d,u)+.15*noise(.022*d,u*3)
  const rib=1-Math.abs(noise(d*.0068+x*.0027,u*.79))
  const sisters=l<0?[5160,5620,6040].reduce((h,s,i)=>Math.max(h,(240+i*40)*Math.max(0,1-Math.abs(d-s)/253-Math.abs(x-862)/503)),0):0
  // Long tilted beds meet short transverse faults. Carve a narrower
  // arête on the crest and leave the foothills outside Calgary rounded.
  const rock=smooth(2410,4860,d)
  const spine=1-Math.abs(noise(d*.0037+x*.0011,u*.37))
  const tooth=1-Math.abs(noise(d*.0137+x*.004,u*1.62))
  const crest=smooth(390,815,x)*(1-smooth(1070,1530,x))
  const cut=crest*(170*spine**3+72*tooth**3-104*(1-rib)**2)
  // Inclined thrust sheets with narrow transverse gullies. The rib and
  // ravine share a strike across neighboring survey rows. Keep the near
  // watershed, the flat eastern apron and the lake beds undisturbed.
  const strike=d*.0058+l*.0036+u*.056
  const dip=noise(strike,x*.009+seed*.073)
  const spineCut=Math.abs(noise(strike*2.15+.51*dip,x*.011+u*.28))
  const flutes=1-Math.min(1,Math.abs(noise(strike*5.5+.72*dip,x*.016+u*.38)))
  const outcrop=rock*crest*(34*dip+48*spineCut**2-47*flutes**4)
  const mass=(478+215*fold+rib*119+sisters+cut*rock+outcrop)*mix(.235,1,rock)
  return altitude(d)-53+mountainRelief(d,l)+flank*mass*(1-smooth(1140,2260,x))+
    32*noise(d*.012,u*2.8)*smooth(125,420,x)
}
const vertex=/*glsl*/`
  varying vec3 P,N;
  varying vec2 info;
  attribute vec2 mask;
  #ifdef WATER
    attribute vec4 shores,deck;
    varying vec4 bankProfile,viaduct;
  #else
    attribute vec2 relief;
    attribute float horizon;
    varying vec3 exposure;
  #endif
  void main(){
    info=mask; P=position; N=normal;
    #ifdef WATER
      bankProfile=shores; viaduct=deck;
    #else
      exposure=vec3(relief,horizon);
    #endif
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
  }
`
export function rangeMaterial(u){
  return new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:vertex,fragmentShader:common+skyFunctions+/*glsl*/`
    uniform sampler2D schist,groves,cliff;
    uniform float snowLine;
    varying vec3 P,N;
    varying vec2 info;
    varying vec3 exposure;
    void main(){
      vec3 n=safeNorm(N);
      if(n.y<0.)n=-n;
      vec3 v=P-cameraPosition;
      float d=max(.01,length(v)); v/=d;
      // Keep bedding, avalanche chutes and treeline in the same meters
      // from the road, the lookout and the free camera.
      vec2 bed=vec2(P.z+.27*P.x,P.y+.23*P.x+.06*P.z);
      vec4 cuts=texture2D(fields,vec2(bed.x*.012,bed.y*.002));
      vec4 faults=texture2D(schist,bed*vec2(.0054,.015)+.079*cuts.rg);
      vec4 gravel=texture2D(schist,bed*vec2(.016,.044));
      vec3 grovesAt=texture2D(groves,bed*.0039).rgb;
      float rib=cuts.g-.5;
      float layer=faults.b-.5;
      float ledge=gravel.r-.5;
      float pocket=exposure.x;
      float altitude=P.y-info.x;
      float strata=.42*layer+.31*ledge+.27*rib;
      vec3 folded=texture2D(cliff,bed*vec2(.014,.019)+.037*cuts.gr).rgb;
      vec3 ribs=texture2D(cliff,bed*vec2(.0048,.0077)-.061*cuts.ba).rgb;
      // Turn the second projection around the buttress. A frontal cliff
      // otherwise stretches a single rock column across the whole face.
      float crossFace=smoothstep(.27,.88,abs(n.z));
      vec2 seam=vec2(P.x-.18*P.z,bed.y+.09*P.z);
      vec3 scarp=texture2D(cliff,seam*vec2(.012,.023)+.049*cuts.ba).rgb;
      folded=mix(folded,scarp,crossFace);
      float stone=dot(.69*folded+.31*ribs,vec3(.42,.48,.1))-.38;
      strata+=stone*.59;
      // Thin, slanted limestone beds continue over both projections of
      // the escarpment. Integrate narrow layers at distance to avoid shimmer.
      float dip=(P.y+.16*P.x-.09*P.z+11.*rib+2.9*layer)*.195;
      float seamDetail=1.-smoothstep(.08,.54,fwidth(dip));
      float planes=fract(dip);
      float chalk=smoothstep(.68,.93,planes)*(1.-smoothstep(.93,1.,planes));
      float ledges=seamDetail*(.26*chalk-.19*(1.-smoothstep(.01,.19,planes)));
      float wall=smoothstep(37.,194.,altitude)*(1.-smoothstep(.43,.91,n.y));
      strata+=ledges*wall;
      float shelf=n.y+.33*strata;
      vec3 shale=mix(vec3(.226,.249,.283),vec3(.595,.568,.527),
        smoothstep(.15,.81,faults.r+.55*strata));
      shale*=.91+.94*strata+.28*(gravel.b-.5);
      shale*=max(.37,1.+1.18*stone);
      float treeline=1.-smoothstep(81.,226.,altitude-106.*rib-72.*(grovesAt.r-.5));
      float trees=treeline*smoothstep(.32,.84,shelf+.3*grovesAt.b);
      vec3 fir=mix(vec3(.067,.112,.113),vec3(.252,.328,.202),grovesAt.g);
      fir*=.41+.75*grovesAt.r+.37*grovesAt.b+.25*rib;
      // A slope break catches weathered scree. Reuse the rock samples so
      // the fine debris reads at the same scale under every quality setting.
      float talus=smoothstep(.49,.83,shelf)*(1.-smoothstep(.82,.98,shelf));
      talus*=smoothstep(22.,149.,altitude)*(.32+.68*pocket);
      shale=mix(shale,vec3(.443,.41,.374)*(.9+.81*ledge+.29*layer),.53*talus);
      // A cool crevice and a sun-bleached top on each exposed rock bed.
      float fissure=wall*smoothstep(.55,.84,ribs.r+.42*cuts.b-.16*folded.g);
      shale*=mix(vec3(1.),vec3(.62,.689,.767),fissure);
      shale+=vec3(.12,.098,.079)*wall*max(0.,ledges);
      vec3 albedo=mix(shale,fir,trees);
      // Accumulation favours lee gullies. Keep rock ribs bare above
      // the snow line, and catch the last warm light on exposed crests.
      float frost=P.y-snowLine+122.*strata+85.*pocket-55.*exposure.y;
      float settled=smoothstep(.29,.84,shelf+.29*pocket+.24*rib-.13*exposure.y);
      float snow=settled*smoothstep(-66.,68.,frost+stone*92.);
      float drift=smoothstep(.37,.81,pocket+.41*rib-.21*layer);
      snow+=drift*(1.-snow)*smoothstep(-151.,36.,frost)*.65;
      vec3 snowTint=mix(vec3(.652,.79,.938),vec3(.972,.979,1.),sat(.78-.84*pocket+.43*ledge));
      albedo=mix(albedo,snowTint*(.972+.19*ledge),snow);
      // Blue firn collects in the shaded folds below the Divide.
      float glacier=smoothstep(10360.,12600.,-P.z)*(1.-smoothstep(15500.,17280.,-P.z));
      float blue=glacier*snow*smoothstep(.03,.56,pocket)*smoothstep(200.,420.,altitude);
      albedo=mix(albedo,vec3(.591,.795,.879)*(.968+.2*strata),blue*.74);
      // A screened height gradient from the actual rock albedo. At long
      // range the slope normals take over before strata become subpixel.
      vec3 dx=dFdx(P),dy=dFdy(P);
      vec3 ax=cross(dy,n),ay=cross(n,dx);
      float det=dot(dx,ax);
      vec3 reliefGrad=(ax*dFdx(strata)+ay*dFdy(strata))*sign(det)/max(.01,abs(det));
      reliefGrad*=inversesqrt(1.+dot(reliefGrad,reliefGrad)*46.);
      float exposed=(1.-.8*trees)*(1.-.73*snow);
      vec3 face=safeNorm(n+vec3(faults.r-.5,.62*strata,rib)*(.43-.29*trees)-
        reliefGrad*exposed*(2.32-1.89*smoothstep(610.,1790.,d)));
      // The surveyed skyline is measured along the afternoon/sunset
      // azimuth. Fade it out for alternate sun directions in the editor.
      float along=dot(normalize(sun.xz),vec2(-.5107,-.8597));
      float raised=sun.y/max(.01,length(sun.xz))-.6*exposure.z;
      float shelter=(1.-smoothstep(-.095,.076,raised+.04*strata))*smoothstep(.98,.9995,along);
      float direct=max(0.,dot(face,sun))*(1.-.79*shelter);
      float openSky=(.65+.43*n.y)*(1.-.44*pocket);
      vec3 diffuse=bounce*openSky*mix(vec3(.874,.961,1.08),vec3(1.),rainCloud);
      vec3 key=keyLight*(.045+direct*.92)*(1.-.64*pocket);
      // Recessed faces pick up cooler skylight and exposed snow catches
      // a broad forward lobe at sunset.
      vec3 color=albedo*(diffuse*mix(vec3(1.),vec3(.82,.895,.985),shelter)+key);
      float sheen=pow(sat(dot(face,safeNorm(sun-v))),19.);
      color+=keyLight*snow*sheen*direct*(.18+.22*exposure.y);
      color+=albedo*keyLight*.08*max(0.,dot(face,sun))*trees*(1.-shelter);
      color+=keyLight*(.061+.091*dusk)*exposure.y*smoothstep(.15,.85,direct);
      // A sloping cloud shelf hugs the lower faces. The existing fields
      // lookup breaks up its edges without another noise texture.
      float shelfCloud=1.-smoothstep(10.,91.,abs(P.y-valleyAir.x-62.-51.*rib-34.*layer));
      color+=valleyAir.z*vec3(.162,.042,.013)*snow*direct*(1.-pocket);
      // Separate the clear, nearer ridges from the hazy receding folds.
      float density=mix(.000286,.000445,smoothstep(560.,1680.,d));
      float haze=1.-exp(-d*(density+.00012*trees+rainCloud*.0036+hazeBoost+.00079*valleyMist(P)));
      haze+=(1.-haze)*shelfCloud*valleyAir.y*.58*smoothstep(225.,950.,d);
      // Return the same sky radiance as the background before the far
      // survey cutoff. Flat fog here used to leave pale triangular peaks.
      vec3 lit=mix(color,fogTint(v),haze);
      if(d>1960.)lit=mix(lit,atmosphere(v),smoothstep(1960.,3290.,d));
      gl_FragColor=vec4(lit,1.);
    }`})
}
export function riverMaterial(u){
  return new T.ShaderMaterial({defines:{WATER:1},uniforms:u,side:T.DoubleSide,vertexShader:vertex,fragmentShader:common+/*glsl*/`
    varying vec3 P,N;
    varying vec2 info;
    varying vec4 bankProfile,viaduct;
    uniform sampler2D onda,schist,groves,aretes;
    // Project a reflected ray against the local cross section. The
    // background uses the same ridgeline atlas as the sky. No second
    // scene render and no reflection of the vehicle in distant lakes.
    vec3 reflectedBank(vec3 ray,vec2 ripple){
      float up=max(.012,ray.y);
      float u=atan(ray.x,-ray.z)*.15915494309+.5+rangeShift*.15915494309;
      float rise=up*inversesqrt(max(.0001,1.-ray.y*ray.y));
      vec4 peaks=textureLod(aretes,vec2(u,((rise+eyePos.y*.000065)/1.086+.051)/.47),2.4);
      vec3 sky=mix(mist,fogTint(ray),.52);
      vec3 ridge=peaks.rgb*(bounce+.26*keyLight);
      vec3 distant=mix(sky,ridge,peaks.a*(1.-rainCloud))*(.72+.28*up);
      vec2 edge=ray.x<0.?bankProfile.xy:bankProfile.zw;
      float t=edge.x/max(.052,abs(ray.x));
      vec3 hit=P+t*ray;
      vec2 st=vec2(hit.z+.37*hit.x,hit.y);
      vec3 pine=texture2D(groves,st*.006).rgb;
      float height=t*up+24.*ripple.y;
      float line=edge.y+12.*(pine.r-.5);
      float spread=14.+.16*line;
      float stand=1.-smoothstep(.55*line-spread,1.35*line+spread,height);
      vec3 wood=mix(vec3(.048,.107,.105),vec3(.263,.327,.232),pine.g);
      wood*=bounce+.25*keyLight;
      vec3 result=mix(distant,wood,stand*(1.-smoothstep(245.,900.,t)));
      // The deck is a strip on the local route tangent, above the
      // surveyed waterline. Disturb its reflection with the wave normal.
      float crossDeck=viaduct.z+dot(ray.xz,viaduct.xy)*viaduct.w/up;
      float bridge=(1.-smoothstep(4.5,6.8,abs(crossDeck)+ripple.x))*smoothstep(.1,2.,viaduct.w);
      return mix(result,bounce*vec3(.113,.129,.146),bridge);
    }
    void main(){
      vec3 view=normalize(cameraPosition-P);
      vec2 current=vec2(.14,1.)*(clock/2048.)*mix(171.,13.,info.y);
      vec2 ripples=texture2D(onda,P.xz*.081+current).rg-.5;
      vec2 chop=texture2D(onda,P.zx*.197+current*.46).ba-.5;
      vec3 n=normalize(vec3(ripples.x+chop.x,7.+7.*info.y,ripples.y+chop.y));
      vec3 ray=reflect(-view,n);
      float shade=staticShadow(P+vec3(0.,.054,0.));
      float light=pow(sat(dot(ray,sun)),268.)*shade;
      float fresnel=pow(1.-max(.01,dot(n,view)),4.);
      vec3 silt=mix(vec3(.047,.382,.414),vec3(.076,.586,.621),info.y);
      float bank=smoothstep(.57,1.,abs(info.x)+.082*chop.x);
      vec3 shoal=mix(silt,vec3(.31,.655,.551),bank*.71);
      vec2 s=P.xz*.014+chop*.012;
      float bars=texture2D(fields,s).r;
      float vein=texture2D(schist,s*2.44).b;
      float ripple=texture2D(fields,vec2(P.x*.076,P.z*.37)+current*.314).r;
      float depth=smoothstep(.18,1.,abs(info.x)+.18*(bars-.5));
      vec3 stream=shoal*(bounce+(.12+.30*shade)*keyLight)*(.85+.26*ripples.y+.11*bars+.13*ripple);
      stream*=1.-.32*depth;
      stream+=vec3(.41,.62,.58)*smoothstep(.48,1.,depth)*vein*.37;
      float sparkle=pow(max(0.,ripple+.26*chop.x),8.);
      stream+=.22*keyLight*min(1.,sparkle);
      float wave=texture2D(fields,s*.46+vec2(.09*ripple,.042*bars)).g;
      stream=mix(stream,vec3(.116,.214,.235)*bounce,.53*depth*smoothstep(.21,.68,wave));
      stream+=smoothstep(.74,.91,chop.y+ripples.x)*(.38-.3*info.y);
      vec3 reflected=reflectedBank(ray,ripples);
      float gloss=.098+.076*info.y+.66*fresnel;
      vec3 c=mix(stream,reflected,gloss)+light*keyLight;
      gl_FragColor=vec4(aerial(c,P),1.);
    }`})
}
function grid(points,meta,cols,starts){
  const g=new T.BufferGeometry(),idx=starts?[]:new Uint32Array((points.length/3-cols)/cols*(cols-1)*6)
  let write=0
  g.setAttribute('position',new T.BufferAttribute(points instanceof Float32Array?points:Float32Array.from(points),3))
  g.setAttribute('mask',new T.BufferAttribute(meta instanceof Float32Array?meta:Float32Array.from(meta),2))
  for(let row=cols;row<points.length/3;row+=cols){
    if(starts?.has(row))continue
    for(let col=1;col<cols;col++){
      const i=row+col,a=i-cols-1
      idx[write++]=a;idx[write++]=a+1;idx[write++]=i-1
      idx[write++]=i-1;idx[write++]=a+1;idx[write++]=i
    }
  }
  g.setIndex(starts?idx:new T.BufferAttribute(idx,1))
  if(!starts)g.computeVertexNormals()
  return g
}
const defaults={seed:917,height:1,roughness:.65}
const count=(1+(end-start)/pitch)*lateral.length
const signature=0x5247
export function surveyRange(side,options=defaults){
  const samples=new Float32Array(count)
  let next=0
  for(let d=start;d<=end;d+=pitch){
    const base=altitude(d),r=side<0?channel(d):null
    for(const x of lateral){
      const l=x*side,q=smooth(156,346,x)
      const stone=summit(d,l,options.seed)
      const rough=options.roughness*noise(d*.023,x*.025)*mix(19,54,smooth(2220,4360,d))
      const peak=base+(stone-base+rough)*options.height
      const ground=x<346?terrainHeight(d,l)-14:base
      let elevation=mix(ground,peak,q)
      if(r&&x<350){
        // Follow the surveyed bed through the wide lakes. Blending the
        // coarse flank straight through the water produced grey spikes.
        const dry=x+r.left
        const beach=r.level-7+Math.max(0,dry+3)*.72+noise(d*.04,x*.11)
        const underBank=Math.min(ground-9,beach)
        elevation=mix(elevation,Math.min(elevation,underBank),r.fade*(1-smooth(41,116,dry)))
      }
      samples[next++]=elevation
    }
  }
  return samples
}

// The launch survey is quantized to 1/16 m. The inspector still generates
// arbitrary seeds at full precision. Both routes share the same grid.
// Side points beyond 32 m share one Z per row. Intersect a sun ray
// with the next rows in world coordinates, including on curved roads.
// Encode the largest rise/run as one byte. Near ridges are sampled more
// densely than distant ones. The GPU can move the sun in elevation.
export function ridgeHorizon(side,heights,scale=1){
  const cols=lateral.length,rows=heights.length/cols
  const x=new Float64Array(rows),z=new Float64Array(rows)
  const out=new Uint8Array(heights.length),p=new T.Vector3()
  for(let i=0;i<rows;i++){
    sidePoint(start+i*pitch,side*32,0,p)
    x[i]=p.x-32*side; z[i]=p.z
  }
  const az=-.536,tan=Math.tan(az),cos=Math.cos(az)
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const k=i*cols+j
    let top=0,col=j
    for(let step=2;step<=72&&i+step<rows;step+=step<12?1:step<32?2:4){
      const next=i+step,dz=z[i]-z[next]
      if(dz<12)continue
      const hit=lateral[j]+side*(x[i]-x[next]+dz*tan)
      if(hit<lateral[0]||hit>lateral[cols-1])continue
      while(col>0&&hit<lateral[col])col--
      while(col<cols-2&&hit>lateral[col+1])col++
      col=Math.min(cols-2,col)
      const t=(hit-lateral[col])/(lateral[col+1]-lateral[col])
      const a=next*cols+col
      const rise=(heights[a]+t*(heights[a+1]-heights[a])-heights[k])*scale
      top=Math.max(top,rise*cos/dz)
      if(top>=.6)break
    }
    out[k]=Math.round(Math.min(.6,top)*425)
  }
  return out
}
export function encodeRanges(){
  const packed=new Int16Array(2+3*count)
  packed[0]=signature;packed[1]=2
  let k=2
  for(const side of [-1,1])for(const h of surveyRange(side)){
    if(!Number.isFinite(h)||Math.abs(h)>=2047)throw Error('Mountain elevation out of range')
    packed[k++]=Math.round(h*16)
  }
  const light=new Uint8Array(packed.buffer,4+count*4)
  for(let i=0;i<2;i++)light.set(ridgeHorizon(i?1:-1,packed.subarray(2+i*count,2+(i+1)*count),1/16),i*count)
  return packed
}
export function decodeRanges(buffer){
  if(buffer.byteLength!==4+6*count)return null
  const data=new Int16Array(buffer)
  if(data[0]!==signature||data[1]!==2)return null
  const samples=[data.subarray(2,2+count),data.subarray(2+count,2+2*count)]
  samples.horizons=[0,1].map(i=>new Uint8Array(buffer,4+(4+i)*count,count))
  return samples
}
export async function loadRanges(){
  try{
    const response=await binary('./models/ranges-ca.bin')
    return response.ok?decodeRanges(await response.arrayBuffer()):null
  }catch{return null}
}
function bank(side,options,stored,horizon){
  const v=new Float32Array(count*3),m=new Float32Array(count*2)
  const heights=stored||surveyRange(side,options)
  const point=new T.Vector3()
  let k=0
  for(let d=start;d<=end;d+=pitch){
    const base=altitude(d)
    for(const x of lateral){
      sidePoint(d,x*side,0,point)
      v[3*k]=point.x;v[3*k+1]=heights[k]*(stored?.0625:1);v[3*k+2]=point.z
      m[k*2]=base;m[k*2+1]=x
      k++
    }
  }
  const cols=lateral.length,g=grid(v,m,cols)
  g.userData.survey={start,pitch,columns:cols}
  // Signed curvature at two scales measures shelter independently of
  // camera and sun. Bake into two bytes per vertex, once per survey.
  const relief=new Uint8Array(2*v.length/3)
  for(let i=0;i<v.length;i+=3){
    const h=v[i+1],j=i/3
    const a=i>=cols*12&&i+cols*12<v.length?(
      .5*(v[i+1-cols*12]+v[i+1+cols*12])-h):0
    const b=j%cols>0&&j%cols<cols-1?.5*(v[i-2]+v[i+4])-h:0
    const bowl=a+.55*b
    relief[j*2]=255*smooth(0,69,bowl)
    relief[j*2+1]=255*smooth(0,52,-bowl)
  }
  g.setAttribute('relief',new T.BufferAttribute(relief,2,true))
  g.setAttribute('horizon',new T.BufferAttribute(horizon||ridgeHorizon(side,heights,stored?1/16:1),1,true))
  return g
}
export function waterGrid(){
  const v=[],m=[],starts=new Set(),shores=[],deck=[]
  for(const [a,b,,width] of reaches){
    // A separate index run per reach. No geometry spans a dry valley.
    starts.add(v.length/3)
    for(let d=a;d<=b;d+=4){
      const r=channel(d),angle=heading(d),bridge=ranges(d,bridges)
      const left=sidePoint(d,r.left-36),right=sidePoint(d,r.right+36)
      const west=Math.max(6,terrainHeight(d,r.left-36)-r.level+9)
      const east=Math.max(6,terrainHeight(d,r.right+36)-r.level+9)
      const center=sidePoint(d,0),nx=Math.cos(angle),nz=Math.sin(angle)
      const height=bridge?(altitude(d)-r.level-1.1)*smooth(0,15,Math.min(d-bridge[0],bridge[1]-d)):0
      for(let i=-4;i<=4;i++){
        const p=sidePoint(d,mix(r.left-9*r.fade,r.right+9*r.fade,(i+4)/8))
        const y=r.level-(1-r.fade)*63
        v.push(p.x,y,p.z);m.push(i/4,Number(width>53))
        shores.push(p.x-left.x,west,right.x-p.x,east)
        deck.push(nx,nz,(p.x-center.x)*nx+(p.z-center.z)*nz,height)
      }
    }
  }
  const g=grid(v,m,9,starts)
  g.setAttribute('shores',new T.Float32BufferAttribute(shores,4))
  g.setAttribute('deck',new T.Float32BufferAttribute(deck,4))
  return g
}
export class Valley{
  constructor(scene,u,survey=null){
    this.sides=[]
    this.view=new StripView()
    this.material=rangeMaterial(u)
    for(const s of [-1,1]){
      const mesh=new T.Mesh(new T.BufferGeometry(),this.material)
      this.sides.push(mesh)
      mesh.name=s<0?'West range':'East range'
      mesh.layers.set(7);mesh.frustumCulled=false;scene.add(mesh)
    }
    this.firs=new Timberline(u)
    scene.add(this.firs)
    this.rebuild(defaults,survey)
    this.water=new T.Mesh(waterGrid(),riverMaterial(u))
    this.water.layers.set(7);this.water.name='Glacial lakes and rivers'
    this.water.bounds=stripBounds(this.water.geometry,16*24)
    scene.add(this.water)
  }
  rebuild(options,survey=null){
    for(const [i,m] of this.sides.entries()){
      const g=bank(i?1:-1,options,survey?.[i],survey?.horizons?.[i])
      m.geometry.dispose();m.geometry=g
      m.bounds=stripBounds(g,(lateral.length-1)*2*8)
    }
    this.firs.rebuild(this.sides)
  }
  update(d,camera,quality,around=false){
    this.view.set(camera)
    if(quality)this.firs.update(d,quality,around,this.view)
    const n=(lateral.length-1)*6
    const a=Math.max(0,Math.floor((d-start-3900)/pitch))
    const b=Math.ceil((d-start+3900)/pitch)
    for(const m of this.sides)this.view.clip(m.geometry,m.bounds,a*n,b*n)
    this.view.clip(this.water.geometry,this.water.bounds)
  }
}
