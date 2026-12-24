import {BufferAttribute,BufferGeometry,Mesh,ShaderMaterial} from 'three'
import {common} from '../../light.js'
import {stripBounds} from '../../strip-view.js'
import {random,smooth} from '../../route.js'

// Sample the exact two triangles of the survey cell. Both banks share
// one draw in the main view. The lower trunk is recessed into the soil.
export function timberGeometry(sides){
  const g=new BufferGeometry()
  const {start,pitch,columns}=sides[0].geometry.userData.survey
  const n=sides[0].geometry.attributes.position.count
  const rows=n/columns
  const offsets=new Uint32Array(rows)
  const banks=sides.map(m=>m.geometry.attributes)
  const rand=random(61389),points=[],tone=[]
  for(let row=0;row<rows-1;row++){
    offsets[row]=points.length/2
    for(const a of banks){
      const pos=a.position.array
      // The near forest already covers the first 230 m. Higher, bare
      // ridges and the beds of glacial lakes get no conifer cover.
      for(let col=6;col<columns-1;col++){
        const k=row*columns+col
        if(a.mask.getY(k)>845)break
        const level=pos[k*3+1]-a.mask.getX(k)
        const shelf=Math.abs(a.normal.getY(k))
        if(level<14||level>225||shelf<.54||pos[k*3+1]>442)continue
        const probability=smooth(.52,.84,shelf)*(1-smooth(134,225,level))
        const density=probability*(.56+.44*rand())
        for(let t=0;t<3;t++){
          if(rand()>density)continue
          const u=rand(),v=rand(),flip=u+v>1
          const p0=flip?k+columns+1:k,p1=k+1,p2=k+columns
          const b=flip?1-v:u,c=flip?1-u:v,h=1-b-c
          const y=h*pos[p0*3+1]+b*pos[p1*3+1]+c*pos[p2*3+1]
          if(y-a.mask.getX(k)<12||y>445)continue
          const x=h*pos[p0*3]+b*pos[p1*3]+c*pos[p2*3]
          const z=h*pos[p0*3+2]+b*pos[p1*3+2]+c*pos[p2*3+2]
          const seed=Math.floor(rand()*256),shade=Math.round(255*a.horizon.getX(k))
          for(let j=0;j<4;j++){
            points.push(x,y-1.37,z)
            tone.push(seed,shade)
          }
        }
      }
    }
  }
  offsets[rows-1]=points.length/2
  const count=points.length/12
  const idx=new Uint32Array(count*6)
  for(let i=0,j=0;i<count*4;i+=4){
    idx[j++]=i; idx[j++]=i+1; idx[j++]=i+2
    idx[j++]=i+2; idx[j++]=i+1; idx[j++]=i+3
  }
  g.setIndex(new BufferAttribute(idx,1))
  g.setAttribute('position',new BufferAttribute(Float32Array.from(points),3))
  g.setAttribute('stand',new BufferAttribute(Uint8Array.from(tone),2,true))
  g.userData={start,pitch,offsets}
  return g
}

export class Timberline extends Mesh{
  constructor(u){
    super(new BufferGeometry(),new ShaderMaterial({
      uniforms:{...u,beltRange:{value:1100}},
      vertexShader:`
        attribute vec2 stand;
        varying vec3 P;
        varying vec2 atlas;
        varying vec4 crown;
        varying float facing;
        uniform float beltRange;
        void main(){
          vec2 eye=cameraPosition.xz-position.xz;
          float dist=length(eye);
          if(dist>beltRange){
            gl_Position=vec4(2.,2.,2.,1.);
            return;
          }
          vec2 side=vec2(eye.y,-eye.x)/max(.001,dist);
          vec2 uv0=vec2(float(gl_VertexID&1),float((gl_VertexID>>1)&1));
          float grow=1.-smoothstep(.73*beltRange,beltRange,dist);
          float height=(8.1+8.6*stand.x)*grow;
          float span=height*(.354+.125*fract(stand.x*19.71));
          P=position+vec3(side.x*span*(uv0.x-.5),uv0.y*height,side.y*span*(uv0.x-.5));
          float tile=min(3.,floor(fract(stand.x*39.1)*4.));
          atlas=(vec2(tile,1.)+uv0*.987+.0065)*vec2(.25,.2);
          crown=vec4(uv0,stand.y,stand.x);
          facing=side.x*-.5107+side.y*-.8597;
          gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
        }`,
      fragmentShader:common+`
        uniform sampler2D treeline;
        varying vec3 P;
        varying vec2 atlas;
        varying vec4 crown;
        varying float facing;
        void main(){
          vec4 leaf=texture2D(treeline,atlas,-.73);
          if(leaf.a<.39)discard;
          float leader=crown.y;
          float sunward=smoothstep(-.07,.12,sun.y-.6*crown.z);
          // Round the sunward shoulders of each tree. The darker lower
          // whorls overlap the base while the leader catches the sky.
          float flank=(crown.x-.5)*facing;
          float rim=smoothstep(.06,.38,flank+.12*leader);
          float cool=smoothstep(.02,.39,-flank+.19*(1.-leader));
          vec3 needles=leaf.rgb*vec3(.76,.959,1.09);
          needles*=mix(vec3(.841,.907,1.087),vec3(1.14,1.045,.857),crown.w);
          float frost=snowCover*smoothstep(.28,.95,leader+leaf.r*.21);
          needles=mix(needles,vec3(.77,.86,.91),frost*.78);
          vec3 color=needles*(bounce*(.52+.49*leader)+keyLight*sunward*(.07+.39*leader));
          color*=.88+.26*crown.w-.24*cool*sunward;
          color+=keyLight*sunward*rim*needles*(.19+.31*leader);
          vec3 v=P-cameraPosition;
          float d=max(.1,length(v));
          float haze=1.-exp(-d*(.00053+rainCloud*.0036+hazeBoost+.00079*valleyMist(P)));
          gl_FragColor=vec4(mix(color,fogTint(v/d),haze),1.);
        }`
    }))
    this.name='Subalpine firs'
    this.frustumCulled=false
    this.layers.set(7)
    this.renderOrder=12
  }
  rebuild(sides){
    this.geometry.dispose()
    this.geometry=timberGeometry(sides)
    // Keep groups of 64 consecutive crowns. Pad every group for the
    // largest billboard at any bearing, including the full tree height.
    this.bounds=stripBounds(this.geometry,128)
    for(const box of this.bounds.boxes){
      box.min.x-=4.1;box.max.x+=4.1
      box.min.z-=4.1;box.max.z+=4.1
      box.max.y+=16.8
    }
  }
  update(d,view,around,frustum){
    const {start,pitch,offsets}=this.geometry.userData
    const reach=Math.min(1490,view.forest*1.23)
    this.material.uniforms.beltRange.value=reach
    const back=around?reach*1.3:Math.max(330,view.back)
    const first=offsets[Math.max(0,Math.floor((d-back-start)/pitch))]
    const end=offsets[Math.min(offsets.length-1,Math.ceil((d+reach*1.36-start)/pitch))]
    if(frustum&&end>first)frustum.clip(this.geometry,this.bounds,first,end)
    else this.geometry.setDrawRange(first,end-first)
    this.visible=this.geometry.drawRange.count>0
  }
}
