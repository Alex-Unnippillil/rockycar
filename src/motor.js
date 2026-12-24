import * as T from 'three'
import {canada} from './world/world-registry.js'
import {hubTrim} from './world/canada/pass-trim.js'
import {attachExhaust} from './exhaust.js'
import {frontMount} from './front-mount.js'
import {plateTexture,registrationHeight} from './registration.js'
import {attachAero} from './aero.js'
import {attachFlex} from './flex.js'
import {setupArm,moveArm} from './wishbone.js'
import {designFor,gridDesign,liveryShader} from './livery.js'
import {localVehicles} from './fleet.js'
import {LENGTH} from './route.js'
import {binary} from './asset.js'
import {prepareCalipers,attachCalipers} from './calipers.js'
import {attachRolling,rollingVertex,rollingFragment} from './rolling.js'
import {selectRims} from './rim.js'
import {attachCabin,glazing} from './glazing.js'

import {lineup,garage,platformFor,carFile} from './vehicles.js'
export {lineup,garage}
export const colors=[
  ['Titanium','#626a76'],['Maple red','#d22a18'],['Larch gold','#fab128'],['Black spruce','#0c5850'],
  ['Porcelain','#d6d3cc'],['Midnight','#15191f'],['Glacier blue','#19639f'],['Fireweed','#6f1223'],
]
export function paint(p){
  const rgb=typeof p==='string'?p:colors[p][1]
  return new T.Color(rgb).convertLinearToSRGB()
}
export async function vehicleData(id,lite=false){
  const res=await binary('./models/'+carFile(id,lite))
  if(!res.ok) throw Error('Vehicle '+id+' unavailable')
  const buf=await res.arrayBuffer()
  if(new Uint32Array(buf,0,1)[0]!==0x31525453) throw Error('Invalid vehicle data')
  const [offset,radius,frontRadius,rear,front,tail]=new Float32Array(buf,4,6)
  let p=28
  function group(){
    const [n,i]=new Uint32Array(buf,p,2);p+=8
    const v=new Int16Array(buf,p,n*8);p+=n*16
    const idx=new Uint32Array(buf,p,i);p+=i*4
    const g=new T.BufferGeometry()
    const pos=new Float32Array(n*3), normal=new Int16Array(n*3), surface=new Uint8Array(n*2)
    for(let k=0;k<n;k++){
      for(let j=0;j<3;j++){
        pos[k*3+j]=v[k*8+j]/12000
        normal[k*3+j]=v[k*8+j+3]
      }
      surface[k*2]=v[k*8+6];surface[k*2+1]=v[k*8+7]
    }
    g.setAttribute('position',new T.BufferAttribute(pos,3))
    g.setAttribute('normal',new T.BufferAttribute(normal,3,true))
    g.setAttribute('finish',new T.BufferAttribute(surface,2))
    g.setIndex(new T.BufferAttribute(idx,1))
    g.computeBoundingSphere()
    return g
  }
  const platform=platformFor(id)
  const local=lite&&id>=3&&id<6
  const slot=lite&&id>=6?id-3:id
  const variant=local?id:platform
  const label=local?localVehicles[id-3]:garage[slot].name
  const body=group(),wheel=group()
  return prepareCalipers({id:platform,slot,variant,label,lite,offset,radius,frontRadius,rear,front,tail,body,wheel:canada&&!lite?hubTrim(wheel,platform):wheel})
}
const vertexShader=/*glsl*/`
varying vec3 vLocal,vWorld,vNormal,vFace;
varying vec2 vFinish;
attribute vec2 finish;
#ifndef LITE
uniform vec3 playerDir,playerPos;
#endif
${rollingVertex}
void main(){
  vLocal=position;
  vFace=normal;
  vNormal=mat3(modelMatrix)*normal;
  vWorld=(modelMatrix*vec4(position,1.)).xyz;
  wheelFrame(vWorld);
  vFinish=finish*vec2(1.,1./255.);
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
}`
const fragmentShader=/*glsl*/`
${liveryShader}
uniform vec3 paintRGB,tunnelHue;
uniform float odometer,damp,rain;
uniform sampler2D beads,registrationMap;
uniform vec2 plateY;
uniform samplerCube probe;
uniform float brake, lamps, interiorShade, reverse, directionLamp, studioLight, nitroHeat;
#ifdef LITE
uniform vec4 mirrorLamps;
#endif
#ifndef LITE
uniform vec4 coatState;
uniform float surfaceTag;
uniform vec3 sillState,roadNormal;
#endif
varying vec3 vLocal,vWorld,vNormal,vFace;
varying vec2 vFinish;
${rollingFragment}
${glazing}
// GGX distribution and correlated Smith visibility in the game's display
// space. A finite sun disc and the normal footprint limit the peak energy.
float coatResponse(float nv,float nl,float nh,float alpha2){
  float d=1.-nh*nh*(1.-alpha2);
  float gv=nl*sqrt(nv*nv*(1.-alpha2)+alpha2);
  float gl=nv*sqrt(nl*nl*(1.-alpha2)+alpha2);
  return nl*alpha2/(max(.00001,d*d)*max(.04,gv+gl));
}
float pow5(float t){float q=t*t;return q*q*t;}
vec3 finishColor(int m){
  if(m==0)return paintRGB;
  if(m==1)return vec3(.025,.038,.049);
  if(m==2)return vec3(.032,.035,.042);
  if(m==3)return vec3(.021,.022,.026);
  if(m==4)return vec3(.38,.395,.427);
  if(m==5)return vec3(.58,.584,.589);
  if(m==6)return vec3(.072,.071,.074);
  if(m==7)return vec3(.39,.009,.023);
  if(m==8 || m==9)return vec3(.54,.014,.028);
  if(m==10)return vLocal.z< -1.38&&wheelFinish.w<2.5?vec3(.143,.174,.198):vec3(.74,.81,.94);
  if(m==11)return vec3(.91,.891,.813);
  if(m==12){
    float side=sign(vLocal.z);
    vec2 uv=vec2(side*vLocal.x,vLocal.y-(side>0.?plateY.x:plateY.y))/vec2(.3048,.1524)+.5;
    return texture2D(registrationMap,uv).rgb;
  }
  if(m==13)return vec3(.95,.634,.038);
  if(m==14)return vec3(.053,.056,.064);
  if(m==15)return vWheel.x>=0.&&coachFinish.z>.5?forgedRim(coachFinish.z):vec3(.126,.14,.164);
  if(m==16)return vec3(.74,.053,.015);
  if(m==24)return vec3(.84,.078,.027);
  if(m==17)return vec3(.23,.22,.21);
  if(m==18)return vec3(.092,.091,.088);
  if(m==19)return vec3(.018,.021,.023);
  if(m==20)return vec3(.39,.357,.293);
  if(m==21){
    // Heat colours on stainless steel, cooler blue on the V10 titanium.
    vec3 oxide=wheelFinish.w==1.?vec3(.219,.303,.457):vec3(.373,.259,.187);
    float oxideBand=smoothstep(.32,.64,vFinish.y)*(1.-smoothstep(.65,.91,vFinish.y));
    oxide=mix(oxide,vec3(.217,.174,.295),oxideBand*.64);
    return mix(oxide,vec3(.568,.581,.596),smoothstep(.55,.96,vFinish.y));
  }
  return vec3(.11);
}
void main(){
  vec3 P=vWorld,V=normalize(cameraPosition-P);
  vec3 N=normalize(vNormal);
  if(dot(N,V)<0.)N*=-1.;
  float occ=vFinish.y;
  int m=int(vFinish.x+.5);
  vec3 base=finishColor(m);
  #ifdef LITE
    // The light forging uses a single strip across the spoke instead
    // of separate machined and painted faces. Keep the steel disc bare.
    if(vWheel.x>=0.&&coachFinish.z>.5&&(m==4||(m==17&&vLocal.x>.1)))
      base=mix(base,forgedRim(coachFinish.z),.59);
  #endif
  if(m==0&&coachFinish.x>.5)base=racingPaint(base,vLocal);
  // The rally roof, touring rails and carbon deck keep their own materials.
  float satin=float(m==0&&coachFinish.y==1.);
  float nacre=float(m==0&&coachFinish.y==2.);
  float clear=float(m==0||m==1||m==2||m==7||m==14);
  float metal=float(m==4||m==5||m==15||m==17||m==21||m==24);
#ifndef LITE
  if(vWheel.x>=0.){
    // Keep an anodised finish on the Strix spokes and Kairo centre lock.
    // A selected wheel colour also tints the machined flats between the
    // boss and the turned lip, leaving the hardware in its native finish.
    if(m==13||m==16)metal=.59;
    if(coachFinish.z>.5&&(m==13||m==4||(m==17&&vLocal.x>.1))){
      float rr=dot(vLocal.yz,vLocal.yz);
      if(rr>.00436&&rr<sq(wheelFinish.x-.011))
        base=mix(forgedRim(coachFinish.z),vec3(.649,.668,.691),.178);
    }
  }
#endif
  float matte=float(m==3||m==6||m==11||m==12||(m>=18&&m<=20));
  float shade=surfaceLight(P,N);
  vec3 H=normalize(V+sun);
  float sparkle=0.,drip=0.,film=0.,streak=0.;
  float varnish=float(m==0);
  float glass=float(m==1);
  vec3 microN=N;
#ifdef LITE
  // The main pass can resolve droplets on a car one lane away. Read
  // the existing capillary field once, fading out before it aliases.
  // Explicit LOD keeps silhouettes and the edges of paint decals stable.
  vec3 range=P-cameraPosition;
  float dist2=dot(range,range);
  if(passId<.5&&dist2<196.&&(m==0||m==1)){
    vec3 axis=abs(vFace);
    vec2 tex=axis.y>max(axis.x,axis.z)?vLocal.xz:axis.x>axis.z?vLocal.zy:vLocal.xy;
    float closeUp=1.-smoothstep(42.,196.,dist2);
    vec4 d=textureLod(beads,tex*.672,.5*log2(max(1.,dist2)));
    float moisture=sat(.78*damp+.54*rain);
    drip=closeUp*moisture*smoothstep(.183,.75,d.b);
    vec3 tangent=cross(N,abs(N.y)<.8?vec3(0,1,0):vec3(0,0,1));
    vec2 slope=(d.rg-.5)*(.762*drip);
    N=normalize(N+tangent*slope.x+cross(N,tangent)*slope.y);
    base*=1.+closeUp*(d.a-.5)*.084-.092*drip;
    sparkle=.026*drip*(.32+.68*shade);
  }
#else
  vec3 axis=abs(normalize(vFace));
  vec2 tex=vLocal.xy;
  if(axis.y>max(axis.x,axis.z))tex=vLocal.xz;
  else if(axis.x>axis.z)tex=vLocal.zy;
  // The capillary field is in metres. Only a few millimetre-size drops
  // should stay resolved when the side panels fill the frame. Let the
  // smaller ones join the varnish at their actual projected pixel size.
  vec4 d=texture2D(beads,tex*.899,-.096);
  vec4 textureGrain=texture2D(fields,tex*vec2(1.82,.74)+.235);
  vec4 splatter=texture2D(fields,tex*vec2(6.94,1.58));
  float noise=d.a-.5;
  float layer=smoothstep(.03,.46,N.y+.16);
  float drops=smoothstep(.082,.637,d.b)*smoothstep(.067,.81,d.b*2.04);
  float buildup=clamp(.188+textureGrain.g+.33*splatter.r,.251,1.);
  float moisture=coatState.x;
  float stream=coatState.w;
  float beadRoof=1.-smoothstep(.76,1.35,vLocal.y)*.276*sillState.z;
  float moving=stream*glass*smoothstep(.193,.747,splatter.g)*smoothstep(.29,.571,textureGrain.r);
  float cling=(.521+.469*layer)*(.862+.138*textureGrain.r)-.089*glass;
  drip=min(.934,drops*moisture*clear*cling*buildup*beadRoof+.115*moving);
  vec3 Tn=normalize(cross(N,abs(N.y)<.8?vec3(0,1,0):vec3(0,0,1)));
  vec3 B=cross(N,Tn);
  vec2 slope=(d.rg-.5);
  vec2 warp=slope*drip*1.574;
  float nlBase=max(0.,dot(H,N));
  microN=normalize(N+warp.x*Tn+warp.y*B);
  vec2 peel=(textureGrain.rb-.5)*.0046+vec2(noise,-noise)*.0071;
  N=normalize(N+(peel.x*Tn+peel.y*B)*varnish);
  float dirtMask=(1.-smoothstep(.15,.83,vLocal.y+textureGrain.r*.127))*(.5+.5*axis.z);
  film=smoothstep(.32,.731,textureGrain.b*.46+splatter.g*.64+noise*.741)*dirtMask;
  streak=smoothstep(.348,.76,textureGrain.r*.57+splatter.g*.78)*dirtMask;
  base*=1.+noise*(.068+.12*float(m==6))-.041*drip;
  // Directional mill marks on brightwork fade into the specular lobe
  // at driving distances. Keep them fixed to the moving metal.
  float brush=(tex.y+.017*textureGrain.g)*181.;
  float brushed=(1.-smoothstep(.19,.65,fwidth(brush)))*metal;
  float ridge=sin(brush*6.283185);
  base*=1.+brushed*(.093*ridge+.11*noise);
  N=normalize(N+B*(.026*ridge*brushed));
  // Weather stripping and satin trim have a stippled rubber finish.
  if((m==2||m==6)&&vWheel.x<0.){
    float tooth=(splatter.g-.5)*.44;
    base*=1.+tooth;
    N=normalize(N+tooth*(Tn*noise+B*.27));
  }
  if(m==14){
    // 2/2 twill. Integrate the two tow directions as soon as either
    // fibre bundle is smaller than a fragment.
    vec2 weave=mat2(.707,-.707,.707,.707)*tex*144.;
    vec2 a=fract(weave),k=floor(weave);
    float strand=mod(k.x+k.y,4.)<2.?a.x:a.y;
    float tow=sin(3.14159*strand);
    float resolved=1.-smoothstep(.24,1.16,max(fwidth(weave.x),fwidth(weave.y)));
    base*=1.08+resolved*(tow-.637)*.72;
    N=normalize(N+.048*resolved*(tow-.64)*(mod(k.x+k.y,4.)<2.?Tn:B));
  }
  sparkle=(.43*pow(nlBase,112.)+.026)*noise*clear;
#endif
  float nv=sat(dot(N,V)),nl=max(0.,dot(N,sun));
  float f=pow5(1.-nv);
  vec3 R=reflect(-V,N);
  float blur=m==6||m==3||(m>=18&&m<=20)?3.5:m==21?1.27:m==15?1.64:m==0?.07+3.26*satin:0.;
#ifndef LITE
  if(vWheel.x>=0.&&metal>.5){
    float grain=m==17&&vLocal.x<.051?3.73:.92;
    blur=max(blur,grain+1.41*vWheel.x);
  }
#endif
  // The interference tint of pearl is strongest on grazing panels.
  if(nacre>.5){
    base+=mix(vec3(.016,.004,-.011),vec3(.049,.109,.19),pow(1.-nv,1.56))*(.673+nl*.327);
    sparkle*=2.373;
  }
  // Resolve the probe in the road frame. Grazing rays hit the verge or
  // canopy. Downward rays intersect the actual banked asphalt, keeping
  // lane markings attached to the sills through crests and bends.
#ifndef LITE
  vec3 side=cross(playerDir,roadNormal);
  side*=inversesqrt(max(1.e-6,dot(side,side)));
  vec3 ahead=cross(roadNormal,side);
  vec3 origin=P-playerPos;
  vec3 relief=origin-vec3(0.,1.224,0.);
  vec3 ray=vec3(dot(R,side),dot(R,roadNormal),dot(R,ahead));
  vec3 local=vec3(dot(relief,side),dot(relief,roadNormal),dot(relief,ahead));
  vec3 reach=(vec3(8.6,12.7,18.)-sign(ray)*local)/max(vec3(.003),abs(ray));
  float hit=min(min(reach.x,reach.y),reach.z);
  float road=max(.04,dot(origin,roadNormal))/max(.001,-ray.y);
  float ground=smoothstep(.014,.18,-ray.y)*(1.-smoothstep(hit*.53,hit,road));
  float range=mix(hit,road,ground);
  vec3 ref=normalize(mix(.71,1.,ground)*relief+R*range);
  // Filter both the reflected image and the solar peak by the projected
  // normal footprint. Keep sharp creases without flashing on distant rims.
  vec3 width=fwidth(N);
  float scatter=min(.023,.047*dot(width,width));
  blur+=min(1.54,scatter*127.)+.14*varnish+.46*film*varnish;
#else
  vec3 ref=R;
#endif
  vec3 env=textureCube(probe,ref,blur).rgb;
  float envY=dot(env,vec3(.317,.569,.114));
  // Clearcoat reflects light independently from the coloured layer below it.
  float spec=.041+.20*clear+.508*metal;
  if(m==0)spec=.231+.064*damp-.128*satin+.027*nacre;
  if(m==1)spec=.591;
#ifdef LITE
  // Road traffic uses a single opaque pane at distance. Keep the
  // environment at glancing angles, with a darker cabin at normal view.
  bool roadGlass=m==1&&wheelFinish.w>=3.&&vLocal.y>.895&&abs(vLocal.x)<.968&&vLocal.z> -1.35;
  if(roadGlass)spec=.196;
#endif
#ifndef LITE
  // Only the four bonded window groups. The headlight lenses and
  // reversing camera use the same material tag beyond these limits.
  bool windowPane=m==1&&vLocal.y>.73&&vLocal.z> -1.32&&vLocal.z<1.74;
  float transmission=1.;
  if(windowPane){
    // Measure against the side rail in rest space. Denting the glass
    // changes specular normals while its tint stays with the pane.
    float door=step(cabinPane.x,abs(vLocal.x)+cabinPane.y*(vLocal.y-1.));
    float rear=(1.-door)*step(.30,vLocal.z);
    transmission=(.861-.117*door-.091*rear)*(.86+.14*nv);
    // The far surface of the laminate returns a weaker, slightly offset
    // reflection. Downweight the second image on distant and edge-on glass.
    float pane=1.-smoothstep(8.,22.,length(cameraPosition-P));
    vec3 glassRay=normalize(ref+.008*(N-dot(N,ref)*ref));
    vec3 innerSky=textureLod(probe,glassRay,.91+scatter*31.).rgb;
    env=mix(env,innerSky*vec3(.821,.972,.947),.235*pane*(1.-f));
    transmission*=.959+.041*nv;
    spec=.118+.026*damp+.054*door+.015*rear;
  }
#endif
  if(m==5)spec=.836;
  if(m==7)spec=.176;
  if(m==12)spec=.087;
  float coat=mix(spec,1.-matte*.79,f);
  vec3 ambient=ambientLight(N,P)*(1.-.081*forest);
  float ndh=sat(dot(N,H));
  vec3 lit=base*(ambient+keyLight*nl*shade);
  if(m==0){
    // Pigment lives beneath the dielectric film. Preserve saturation
    // under the highlight and pick up the cool sky along the shoulder.
    lit*=.589+.297*nv+.094*nl;
    // The metallic base coat scatters a wider, pigment-tinted reflection.
    // Use the prefiltered radiance already built for the polished top coat.
    #ifndef LITE
      vec3 bouncePaint=textureCube(probe,ref,3.35).rgb;
      lit+=base*(bouncePaint-.24)*(.209+.093*nacre)*(1.-.44*satin);
      // At oblique angles the colored base coat scatters the reflected
      // sky across a narrow band below the sharp dielectric highlight.
      float travel=4.*nv*(1.-nv);
      vec3 tint=mix(base,vec3(.914,.973,1.),.125+.26*nacre);
      lit+=tint*bouncePaint*travel*(.134+.107*nacre)*(1.-.61*satin);
      lit*=1.-.097*sq(1.-nl)*(1.-nv);
    #endif
    #ifndef LITE
      // A colored metallic base under the dielectric clear coat. Flakes
      // resolve at photo range and integrate into the broad lobe on the road.
      vec2 cell=tex*392.;
      float footprint=max(fwidth(cell.x),fwidth(cell.y));
      float mask=(1.-smoothstep(.45,1.47,footprint))*(1.-satin);
      float grain=hash21(floor(cell));
      float glint=smoothstep(.78,.998,grain)*mask;
      lit+=keyLight*shade*pow(ndh,12.)*(.11+.19*nacre)*glint*mix(base,vec3(1.),.46);
      // Saturated midtone reflected by the pigmented backing below the
      // clearcoat. The shoulder follows the panel normal, including dents.
      float edgeTint=(1.-nv)*(1.-f);
      vec3 skyFill=mix(ambient,bouncePaint,.35+.39*sat(N.y));
      lit+=base*(.26+.085*nacre)*edgeTint*skyFill*(1.-satin*.71)*occ;
      lit+=base*vec3(.086,.098,.109)*sat(N.y)*(.46+.54*nv)*(1.-.46*satin)*ambient;
    #endif
    float flake=pow(ndh,29.)*shade*(.62+.38*nv);
    lit+=base*keyLight*(.172+.098*nacre)*flake*(1.-.64*satin);
  }
  vec3 reflection=max(vec3(.0),(env-.227)*1.266+.217)*(1.09+.227*f);
  vec3 color=lit*(1.-.59*coat)+reflection*coat;
  if(m==0){
    // Soft shoulder for bright paint under directional sun. A hard
    // per-channel clamp used to bleach the red front fenders.
    vec3 high=max(vec3(0.),color-.74);
    color=min(color,vec3(.74))+.26*high/(.26+high);
  }
#ifndef LITE
  if(windowPane)color=mix(cabinView(vLocal,V,reflection,shade)*transmission,
                          reflection*vec3(.923,.968,1.),coat);
#else
  if(roadGlass&&dist2<576.){
    vec3 inner=roadCabin(vLocal,V,wheelFinish.w)*(.31+bounce+.16*shade*keyLight);
    color=mix(mix(inner,reflection,coat),color,smoothstep(225.,576.,dist2));
  }
#endif
  // Fired enamel in the ALTA inserts sits over brushed nickel. Confine
  // the specular lift to the casting, clear of plates, lamps and calipers.
  if((m==11||m==16)&&wheelFinish.w<2.5){
    bool boss=vWheel.x>=0.&&vLocal.x>.136&&dot(vLocal.yz,vLocal.yz)<.00052;
    bool tail=vLocal.z>1.69&&abs(vLocal.x)<.223&&abs(vLocal.y-.684)<.034;
    bool nose=vLocal.z< -1.91&&abs(vLocal.x)<.041&&vLocal.y>.39;
    if(boss||tail||nose){
      vec3 plate=m==16?vec3(1.0,.035,.021):vec3(.81,.927,1.);
      vec3 glint=keyLight*shade*pow(ndh,68.)*(.45+.55*nv);
      color=mix(color*plate,reflection*plate,.23+.35*f);
      color+=plate*(.204*ambient+.097*keyLight*shade)+glint;
    }
  }
  if(studioLight>.0){
    // A broad, camera-side softbox only in the garage, so night lighting
    // and tunnels never hide the paint, wheel finish or plate preview.
    float fill=(.18+.33*nv+.16*max(0.,N.y))*(1.-.7*nl*shade);
    vec3 localRay=mat3(viewMatrix)*R;
    float strip=(1.-smoothstep(.013,.067,abs(localRay.y-.52-.125*localRay.x)))*
      smoothstep(-.84,-.26,localRay.x)*(1.-smoothstep(.77,1.,localRay.x));
    color+=studioLight*strip*vec3(.145,.155,.17)*clear*(.4+.6*nv)*(1.-.71*satin);
    color+=studioLight*fill*(base*.79+vec3(.061,.078,.106))*(1.-.72*envY);
  }
  color+=sparkle;
  // A highlight narrower than one pixel can flash between the two
  // sides of a low-resolution crease. Broaden it and preserve its energy.
  vec2 focus=vec2(1.);
  #ifdef LITE
    vec3 span=fwidth(N);
    focus=1./(1.+vec2(523.,2450.)*min(.022,.066*dot(span,span)));
  #else
    float spread=scatter+.0041*max(0.,vWheel.x);
    focus=1./(1.+vec2(523.,2450.)*min(.029,spread));
  #endif
  float gloss=pow(ndh,523.*focus.x)*1.17*focus.x+pow(ndh,2450.*focus.y)*4.6*focus.y;
  #ifndef LITE
  if(m==0||m==1||m==14){
    float alpha2=.00118+.019*satin+spread*.72+film*varnish*.00091;
    float peak=coatResponse(nv,nl,ndh,alpha2);
    float fresnel=.043+.957*pow5(1.-sat(dot(V,H)));
    gloss=.17*gloss+min(6.4,.229*fresnel*peak);
  }
  #endif
  color+=keyLight*shade*spec*(pow(ndh,38.)*(.23+.872*satin)+gloss*(1.-satin*.957));
  if(under>.01){
    // Pairs of ceiling lights above the lane at eight-metre intervals.
    float station=odometer+dot(P-playerPos,playerDir);
    float beam=.5-.5*cos(station*.7853981634);
    vec3 shine=tunnelHue*under;
    float up=sat(N.y*.59+.35);
    color+=shine*base*(.285+.456*beam)*(.37+.72*up);
    float reflY=max(.035,R.y);
    vec3 spot=P+R*((6.28+playerPos.y-P.y)/reflY);
    float x=abs(dot(spot-playerPos,vec3(-playerDir.z,0.,playerDir.x)));
    float t=odometer+dot(spot-playerPos,playerDir);
    float edge=abs(mod(t,8.)-4.);
    float soft=exp(-abs(x-2.42)*2.454-max(0.,edge-1.)*1.477);
    color+=shine*soft*coat*smoothstep(.11,.384,R.y)*1.61;
  }
#ifndef LITE
  if(drip>.0001){
    vec3 wet=textureLod(probe,reflect(-V,microN),.87).rgb;
    float keySpec=pow(sat(dot(microN,H)),88.)*shade;
    float beadGlint=pow(sat(dot(microN,normalize(vec3(-.69,.67,.316)))),13.);
    // A low-angle bead picks up the sky, but its centre still carries
    // the pigment of the door beneath the water. Use the same key shadow.
    vec3 meniscus=wet*(.248+f*.362)+keyLight*(1.42*keySpec+.147*beadGlint);
    // The bottom of a resolved droplet returns a distorted strip of the
    // environment against a dark contact edge. Average subpixel droplets.
    float contact=smoothstep(.13,.43,d.b)*(1.-smoothstep(.43,.72,d.b));
    meniscus*=1.-.24*contact;
    meniscus+=wet*.16*sat(-slope.y*2.7)*contact;
    color=mix(color,color*(.654-.152*f)+meniscus,drip);
  }
  float right=smoothstep(-.4,.4,vLocal.x);
  float dirt=mix(coatState.y,coatState.z,right);
  float caked=mix(sillState.x,sillState.y,right);
  float low=1.-smoothstep(.08,.51,vLocal.y);
  float flung=1.-smoothstep(.043,.548,abs(abs(vLocal.x)-.866));
  float trail=smoothstep(-1.35,.76,vLocal.z)*flung+.22*low;
  float mineral=smoothstep(.362,.576,.54*textureGrain.g+.57*splatter.r-.14*noise);
  float veil=(.183+.624*dirt)*film+(.064+.469*dirt)*streak;
  float grains=(.411+trail)*(.34*dirt+.829*caked)*mineral*dirtMask;
  float mud=min(.91,veil+grains)*sat(varnish+.322*matte+.123*metal);
  vec3 earth=mix(vec3(.352,.297,.226),vec3(.165,.132,.102),sat(moisture*.87+stream*.33));
  earth*=.497+envY*.54+nl*shade*.68;
  color=mix(color,earth,mud);
#endif
  color*=mix(.088,1.,pow(occ,.907));
  if(vWheel.x>=0.)color=rollingSurface(color,m,ambient,reflection,shade);
  else color*=mix(.59,1.,smoothstep(.0,.47,vLocal.y+float(m==6||m==15||m==4)*.3));
#ifndef LITE
  if(m==3&&vWheel.x<0.)color=archLiner(color,ambient);
#endif
  color*=interiorShade;
  if(m==4||m==5)color+=ambient*.147*occ*(1.-max(vWheel.x,0.)*.83);
  if(m==11||m==12)color+=base*.224*occ;
#ifndef LITE
  // Two recessed white plate lamps on the rear carrier. The illumination
  // falls off down the enamel and out toward the side edges.
  if(m==12&&vLocal.z>1.5){
    vec2 toLamp=vec2(abs(vLocal.x)-.109,vLocal.y-plateY.x-.102);
    float falloff=1./(1.+dot(toLamp,toLamp)*113.);
    color+=base*vec3(.52,.568,.614)*lamps*falloff*occ;
  }
#endif
  if(vHeat>.0001){
    float patina=.943+.057*cos(length(vLocal.yz)*989.);
    float t=vHeat*patina;
    color+=vec3(1.48*t,.686*t*t,.113*t*t*t);
  }
#ifndef LITE
  // Heat blooms on the inner lip, leaving the rolled metal edge exposed.
  if(m==21){
    // The small turned facets roll from shadow to silver around the lip.
    // Keep the inner bore cool and preserve a thin straw-colored weld.
    float ridge=smoothstep(.44,.68,occ)*(1.-smoothstep(.69,.78,occ));
    color*=mix(vec3(.86,.91,1.04),vec3(1.18,.94,.77),ridge);
    color+=keyLight*shade*pow(ndh,36.)*(.22+.36*ridge);
    color+=nitroHeat*mix(vec3(.2,.81,1.38),vec3(.98,.31,.086),occ)*(1.42-occ);
  }
  // Injection-moulded optical cells behind the rear lens. Integrate the
  // fine repeat back to a continuous light guide beyond the garage.
  float cellWidth=fwidth(vLocal.x);
  if(vLocal.z>1.56&&(m==7||m==8||m==9)){
    float pitch=wheelFinish.w>1.5?.012:.0075;
    float detail=1.-smoothstep(.17,.63,cellWidth/pitch);
    float cell=cos(vLocal.x*6.2831853/pitch);
    // Faceted side reflectors and a shallow lenticular strip. Grazing
    // views catch one beveled face, braking fills in the other.
    float prism=cos(vLocal.y*753.98);
    float lens=detail*(.225*cell+.149*prism+.139*prism*cell);
    float rim=sq(1.-nv);
    color+=vec3(.285,.045,.032)*rim*(.68+.32*prism*detail)*(1.+.36*brake);
    color+=reflection*detail*(.023+.053*rim)*max(0.,cell-prism);
    color*=1.+lens;
    color+=vec3(.177,.023,.009)*(1.+lens)*sat(.29+brake)*occ;
  }
#endif
  if(m==9)color+=vec3(1.,.114,.054)*(.83+brake*1.28);
  if(m==8)color+=vec3(1.,.073,.04)*(.14+brake*2.04);
  // The headlamp has a dark convex lens over a reflective cup. Only
  // the small focal image and light pipes are tagged as emitters.
  if(m==1&&wheelFinish.w<2.5&&vLocal.z< -1.54&&abs(vLocal.x)>.38&&vLocal.y>.53){
    // Thin optical coating on the glass, violet at the outer edge.
    // Lens normals are in the original frame, even after panel damage.
    vec3 n=normalize(vFace);
    vec3 axis=normalize(vec3(.076*sign(vLocal.x),wheelFinish.w>1.5?.21:.285,-1.));
    float incidence=sat(dot(n,axis));
    float caustic=smoothstep(.937,.999,incidence)*smoothstep(.59,.98,nv);
    float rim=1.-smoothstep(.73,.88,incidence);
    vec3 tint=wheelFinish.w>1.5?vec3(.219,.185,.126):vec3(.074,.173,.266);
    color=color*(.591+.25*f)+(.061+.219*rim)*vec3(.41,.44,.68)*occ;
    color+=tint*(.48+1.69*lamps)*caustic;
  }
  if(m==10){
    if(vLocal.z< -1.38&&wheelFinish.w<2.5){
      // Narrow forward lobe, a slower roll-off on a raised lamp at
      // oblique angles. Keep the glass edges beneath the white point.
      bool classic=wheelFinish.w>1.5;
      vec3 bulb=classic?vec3(1.,.823,.614):vec3(.766,.891,1.);
      float lobe=nv*nv;
      float flux=(.514+.52*lobe+.452*lobe*lobe)*(.86+lamps*1.89);
      flux*=mix(.67,1.,occ);
      if(vLocal.y<.53)flux*=classic?.533:.762;
      color=.676*min(color,vec3(.53))+bulb*flux/(.89+.604*flux);
    }else{
      color+=vec3(.78,.89,1.)*(vLocal.z>.7?(.062+reverse*1.19):(.76+1.23*lamps));
    }
  }
  if(directionLamp!=0.&&(directionLamp==2.||sign(vLocal.x)==directionLamp)){
    bool endLamp=(m==9&&vLocal.z>1.6)||(m==10&&vLocal.z< -1.54);
    if(endLamp&&abs(vLocal.x)>.59)
      color=mix(color,vec3(1.49,.535,.037),smoothstep(.59,.67,abs(vLocal.x)));
  }
  // Surface tag in alpha permits a sharp player silhouette in the shutter pass.
  #ifdef LITE
    if(m>=7&&m<=10){
      vec2 pair=vLocal.z<0.?mirrorLamps.xy:mirrorLamps.zw;
      float power=mix(pair.x,pair.y,smoothstep(-.167,.167,vLocal.x));
      color*=mix(.095,1.,power);
    }
    float tag=.78;
  #else
    float tag=surfaceTag;
  #endif
  if(m==9 || (m==8 && brake>.1)) tag+=.116;
  gl_FragColor=vec4(aerial(color,P),tag);
}`
export class Motor extends T.Group{
  constructor(data,common,lib,tint,sharedLayout){
    super()
    this.data=data
    const uniforms=this.params={...common,paintRGB:{value:paint(tint)},brake:{value:0},lamps:{value:0},reverse:{value:0},interiorShade:{value:1}}
    uniforms.directionLamp={value:0}
    uniforms.studioLight={value:0}
    uniforms.nitroHeat={value:0}
    uniforms.registrationMap={value:plateTexture()}
    uniforms.plateY={value:registrationHeight(data.variant??data.id)}
    uniforms.coachFinish={value:new T.Vector4(0,0,0,data.id)}
    if(data.lite)uniforms.mirrorLamps={value:new T.Vector4(1,1,1,1)}
    if(!data.lite){
      uniforms.surfaceTag={value:.04}
      uniforms.roadNormal={value:new T.Vector3(0,1,0)}
      uniforms.coatState={value:new T.Vector4(.85,.044,.044,.174)}
      uniforms.sillState={value:new T.Vector3(.018,.018,0)}
      this.updateCabin=attachCabin(uniforms,data.id)
    }
    this.updateRolling=attachRolling(this)
    this.material=new T.ShaderMaterial({vertexShader,fragmentShader:lib+fragmentShader,uniforms,
      side:T.DoubleSide,defines:data.lite?{LITE:1}:{}})
    this.shell=new T.Mesh(data.body,this.material)
    this.shell.name=data.label??lineup[data.id].name
    this.add(this.shell)
    this.rims=[]
    for(const z of [data.rear,data.front]) for(const s of [-1,1]){
      const r=z>0?data.radius:data.frontRadius
      const obj=new T.Mesh(data.wheel,this.material)
      obj.position.set(s*data.offset,r,z)
      obj.userData.radius=r
      obj.userData.rideOffset=0
      obj.userData.hubShift=0
      obj.scale.set(s,r/data.radius,s*r/data.radius)
      if(data.lite)obj.rotation.order='YXZ'
      else setupArm(obj)
      this.rims.push(obj)
      this.add(obj)
    }
    this.updateCalipers=attachCalipers(this)
    this.updateAero=attachAero(this,sharedLayout)
    this.updateFlex=attachFlex(this)
    this.updateExhaust=attachExhaust(this)
  }
  setPlate(code,front){
    this.params.registrationMap.value=plateTexture(code)
    if(front&&!this.data.lite)this.frontPlate??=frontMount(this)
    if(this.frontPlate)this.frontPlate.visible=front
  }
  setPaint(tint){this.params.paintRGB.value.copy(paint(tint));this.partnerTint=undefined}
  setDesign(order){
    const [livery,clearcoat,rims]=designFor(order)
    this.params.coachFinish.value.set(livery,clearcoat,rims,this.data.id)
  }
  poseTraffic(t,lamps,shutter=false){
    // Pooled cars may have come straight from a race or a different
    // starting slot. Reset the design in place without touching player
    // paint orders, damage uniforms or the common road materials.
    const design=t.remote?t.design:gridDesign(t.grid)
    if(t.remote&&t.tint!==this.partnerTint){
      this.setPaint(t.tint)
      this.partnerTint=t.tint
    }
    if(this.data.lite||t.remote)this.params.coachFinish.value.set(design[0],design[1],design[2],this.data.id)
    selectRims(this)
    // Competitors have real axle speeds and suspension, unlike the
    // kinematic village traffic. Beyond the timing line race.js keeps
    // distance moving but stops advancing their wheel phase.
    const coast=t.finished?Math.max(0,t.d-LENGTH):0
    const rear=t.rearWheel==null?t.travel/this.data.radius:t.rearWheel+coast/this.data.radius
    const front=t.frontWheel==null?t.travel/this.data.frontRadius:t.frontWheel+coast/this.data.frontRadius
    this.pose(rear,t.steer||0,t.pitch||0,t.roll||0,t.heave||0,
      t.brakeLight??t.brake??0,lamps,t.reverseLight,front,t.visualRide??t.ride,shutter?t:null)
  }
  pose(rollRad,steer,pitch,roll,heave,brake,light,reverse=0,frontRad=rollRad,ride=null,shutter=null){
    this.updateRolling(ride,shutter)
    const turn=ride?Math.tan(steer):0
    const rack=turn*this.data.offset/(this.data.rear-this.data.front)
    for(let i=0;i<4;i++){
      const wheel=this.rims[i]
      wheel.rotation.x=i>1?-frontRad:-rollRad
      // Wheel models are ordered rear first. Each wheel follows the
      // filtered road contact, independent of any permanently bent upright.
      const hub=wheel.userData,contact=ride?.wheels[(i+2)%4]
      hub.rideOffset=contact?.travel??0
      wheel.position.y=hub.radius+hub.rideOffset+hub.hubShift
      // The inner wheel runs on a tighter circle than the outer one.
      if(i>1)wheel.rotation.y=ride?-Math.atan(turn/(1+(i===2?1:-1)*rack)):-steer
      if(hub.arm)moveArm(wheel,pitch,roll,heave,contact)
    }
    this.updateCalipers?.()
    this.updateFlex?.(ride)
    this.updateExhaust?.()
    if(this.frontPlate?.visible)this.frontPlate.userData.follow()
    this.updateCabin?.(steer,pitch,roll)
    this.shell.rotation.set(pitch,0,roll)
    this.shell.position.y=heave
    this.params.brake.value=brake
    this.params.lamps.value=light
    this.params.reverse.value=reverse?1:0
  }
}
