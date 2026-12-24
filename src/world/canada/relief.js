import * as T from 'three'
import {LENGTH,sidePoint,terrainHeight,altitude,channel,smooth,noise,mix} from '../../route.js'
import {stripBounds,StripView} from '../../strip-view.js'
import {common} from '../../light.js'
import {reaches} from './route.js'

// A continuous rock fold on each side. The inner rows tuck under the
// actual shoulder, including at the ends of the streamed road window.
const lateral=[98,121,150.5,182,202,236,270,310,350,390,435,480,530,580,630,685,740,800,860,915,980,1070,1160,1290,1480,1650,1940,2320]
const pitch=20,start=-1500,end=LENGTH+1500
export function summit(d,l,seed=917){
  const x=Math.abs(l),u=l*.004+seed*3
  const flank=smooth(147,820,x)
  const fold=noise(.0021*d,u*.4)+.44*noise(.0063*d,u)+.15*noise(.022*d,u*3)
  const rib=1-Math.abs(noise(d*.0068+x*.0027,u*.79))
  const sisters=l<0?[5160,5620,6040].reduce((h,s,i)=>Math.max(h,(240+i*40)*Math.max(0,1-Math.abs(d-s)/253-Math.abs(x-862)/503)),0):0
  const mass=(478+215*fold+rib*119+sisters)*mix(.26,1,smooth(2410,4860,d))
  return altitude(d)-53+flank*mass*(1-smooth(1140,2260,x))+
    32*noise(d*.012,u*2.8)*smooth(125,420,x)
}
const vertex=/*glsl*/`
  varying vec3 P,N;
  varying vec2 info;
  attribute vec2 mask;
  void main(){
    info=mask; P=position; N=normal;
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
  }
`
export function rangeMaterial(u){
  return new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:vertex,fragmentShader:common+/*glsl*/`
    uniform sampler2D schist,groves;
    uniform float snowLine;
    varying vec3 P,N;
    varying vec2 info;
    void main(){
      vec3 n=normalize(N);
      if(n.y<0.)n=-n;
      vec3 v=P-cameraPosition;
      float d=max(.01,length(v)); v/=d;
      vec2 bed=vec2(P.z+.27*P.x,P.y+.23*P.x+.06*P.z);
      float chip=texture2D(schist,bed*vec2(.0047,.012)).b;
      float vein=texture2D(schist,bed*.022).r;
      float flute=texture2D(fields,vec2(bed.x*.012,bed.y*.002)).g;
      float ice=smoothstep(snowLine-54.,snowLine+68.,P.y+110.*(chip-.5)+78.*(flute-.5)+36.*(vein-.5));
      float trees=texture2D(groves,bed*.0035).r;
      vec3 shale=vec3(.46,.478,.511)*(.428+.77*chip+.23*vein+.26*flute);
      vec3 fir=mix(vec3(.086,.162,.144),vec3(.245,.329,.224),trees);
      float forestBand=(1.-smoothstep(93.,243.,P.y-info.x))*smoothstep(.4,.98,n.y);
      vec3 albedo=mix(shale,fir,forestBand);
      vec3 snow=vec3(.91,.946,.986)*(.84+.27*vein);
      float settled=smoothstep(.38,1.,n.y*.8+chip*.5+flute*.23);
      albedo=mix(albedo,snow,ice*settled);
      float direct=max(0.,dot(n,sun));
      vec3 colour=albedo*(bounce*(.62+.44*n.y)+keyLight*(.068+direct*.84));
      float haze=1.-exp(-d*(.00048+rainCloud*.0036+hazeBoost));
      haze=mix(haze,.98,smoothstep(2490.,4100.,d));
      gl_FragColor=vec4(mix(colour,fogTint(v),haze),1.);
    }`})
}
export function riverMaterial(u){
  return new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:vertex,fragmentShader:common+/*glsl*/`
    varying vec3 P,N;
    varying vec2 info;
    uniform sampler2D onda,schist;
    void main(){
      vec3 view=normalize(cameraPosition-P);
      vec2 current=vec2(.14,1.)*(clock/2048.)*mix(171.,13.,info.y);
      vec2 ripples=texture2D(onda,P.xz*.081+current).rg-.5;
      vec2 chop=texture2D(onda,P.zx*.197+current*.46).ba-.5;
      vec3 n=normalize(vec3(ripples.x+chop.x,7.+7.*info.y,ripples.y+chop.y));
      float light=pow(max(0.,dot(reflect(-view,n),sun)),208.);
      float fresnel=pow(1.-max(.01,dot(n,view)),4.);
      vec3 silt=mix(vec3(.047,.382,.414),vec3(.076,.586,.621),info.y);
      float bank=smoothstep(.57,1.,abs(info.x)+.082*chop.x);
      vec3 shoal=mix(silt,vec3(.31,.655,.551),bank*.71);
      vec2 s=P.xz*.014+chop*.012;
      float bars=texture2D(fields,s).r;
      float vein=texture2D(schist,s*2.44).b;
      float ripple=texture2D(fields,vec2(P.x*.076,P.z*.37)+current*.314).r;
      float depth=smoothstep(.18,1.,abs(info.x)+.18*(bars-.5));
      vec3 stream=shoal*(bounce+.42*keyLight)*(.85+.26*ripples.y+.11*bars+.13*ripple);
      stream*=1.-.32*depth;
      stream+=vec3(.41,.62,.58)*smoothstep(.48,1.,depth)*vein*.37;
      float sparkle=pow(max(0.,ripple+.26*chop.x),8.);
      stream+=.22*keyLight*min(1.,sparkle);
      float wave=texture2D(fields,s*.46+vec2(.09*ripple,.042*bars)).g;
      stream=mix(stream,vec3(.116,.214,.235)*bounce,.53*depth*smoothstep(.21,.68,wave));
      stream+=smoothstep(.74,.91,chop.y+ripples.x)*(.38-.3*info.y);
      vec3 c=mix(stream,mist*.912,.09+.69*fresnel)+light*keyLight;
      gl_FragColor=vec4(aerial(c,P),1.);
    }`})
}
function grid(points,meta,cols,starts){
  const g=new T.BufferGeometry(),idx=[]
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('mask',new T.Float32BufferAttribute(meta,2))
  for(let row=cols;row<points.length/3;row+=cols){
    if(starts?.has(row))continue
    for(let col=1;col<cols;col++){
      const i=row+col,a=i-cols-1
      idx.push(a,a+1,i-1,i-1,a+1,i)
    }
  }
  g.setIndex(idx)
  if(!starts)g.computeVertexNormals()
  return g
}
function bank(side,options){
  const v=[],m=[]
  for(let d=start;d<=end;d+=pitch){
    const base=altitude(d)
    for(const x of lateral){
      const l=x*side,p=sidePoint(d,l),q=smooth(110,285,x)
      const stone=summit(d,l,options.seed)
      const rough=options.roughness*noise(d*.023,x*.025)*48
      const peak=base+(stone-base+rough)*options.height
      p.y=mix(x<285?terrainHeight(d,l)-11:base,peak,q)
      v.push(p.x,p.y,p.z);m.push(base,x)
    }
  }
  return grid(v,m,lateral.length)
}
export function waterGrid(){
  const v=[],m=[],starts=new Set()
  for(const [a,b,,width] of reaches){
    // A separate index run per reach. No geometry spans a dry valley.
    starts.add(v.length/3)
    for(let d=a;d<=b;d+=4){
      const r=channel(d)
      for(let i=-4;i<=4;i++){
        const p=sidePoint(d,mix(r.left-9*r.fade,r.right+9*r.fade,(i+4)/8))
        const y=r.level-(1-r.fade)*63
        v.push(p.x,y,p.z);m.push(i/4,Number(width>53))
      }
    }
  }
  return grid(v,m,9,starts)
}
export class Valley{
  constructor(scene,u){
    this.sides=[]
    this.view=new StripView()
    this.material=rangeMaterial(u)
    for(const s of [-1,1]){
      const mesh=new T.Mesh(new T.BufferGeometry(),this.material)
      this.sides.push(mesh)
      mesh.name=s<0?'West range':'East range'
      mesh.layers.set(7);mesh.frustumCulled=false;scene.add(mesh)
    }
    this.rebuild({seed:917,height:1,roughness:.65})
    this.water=new T.Mesh(waterGrid(),riverMaterial(u))
    this.water.layers.set(7);this.water.name='Glacial lakes and rivers'
    this.water.bounds=stripBounds(this.water.geometry,16*24)
    scene.add(this.water)
  }
  rebuild(options){
    for(const [i,m] of this.sides.entries()){
      const g=bank(i?1:-1,options)
      m.geometry.dispose();m.geometry=g
      m.bounds=stripBounds(g,(lateral.length-1)*2*8)
    }
  }
  update(d,camera){
    this.view.set(camera)
    const n=(lateral.length-1)*6
    const a=Math.max(0,Math.floor((d-start-3900)/pitch))
    const b=Math.ceil((d-start+3900)/pitch)
    for(const m of this.sides)this.view.clip(m.geometry,m.bounds,a*n,b*n)
    this.view.clip(this.water.geometry,this.water.bounds)
  }
}
