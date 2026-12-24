// Offline conversion only. Runtime never contacts an asset service.
// Supply a local directory of CC0 Poly Haven originals as described in docs/HIGHLINE.md.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {MeshoptSimplifier as simplify} from 'meshoptimizer'
import {scans,surfaces} from '../src/world/canada/materials.js'

const source=process.argv[2]
if(!source)throw Error('Usage: node tools/highline-assets.mjs <originals>')
function convert(file,name,quality){
  execFileSync('ffmpeg',['-v','error','-y','-i',join(source,file+'.jpg'),'-c:v','libwebp',
    '-quality',String(quality),'-compression_level','5','public/surface/'+name+'.webp'])
}
await simplify.ready
const blocks=[]
function append(a){blocks.push(Buffer.from(a.buffer,a.byteOffset,a.byteLength))}
for(const [i,id] of scans.entries()){
  const path=join(source,id),scene=JSON.parse(readFileSync(join(path,id+'_1k.gltf')))
  if(scene.nodes.length!==1||scene.nodes[0].matrix||scene.nodes[0].rotation||scene.nodes[0].scale)
    throw Error('Expected one untransformed mesh')
  const data=readFileSync(join(path,scene.buffers[0].uri))
  function unpack(index){
    const a=scene.accessors[index],view=scene.bufferViews[a.bufferView]
    const n={SCALAR:1,VEC2:2,VEC3:3}[a.type],ArrayType={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
    if(!n||!ArrayType||view.byteStride&&view.byteStride!==n*ArrayType.BYTES_PER_ELEMENT)throw Error('Unknown vertex layout')
    return new ArrayType(data.buffer,data.byteOffset+(view.byteOffset||0)+(a.byteOffset||0),n*a.count)
  }
  const {attributes:a,indices}=scene.meshes[0].primitives[0]
  const pos=unpack(a.POSITION),nor=unpack(a.NORMAL),uv=unpack(a.TEXCOORD_0)
  const sourceIndices=Uint32Array.from(unpack(indices)),bounds=scene.accessors[a.POSITION]
  const base=bounds.min.map((v,k)=>k===1?v:(bounds.max[k]+v)*.5)
  // The boulder is exported with many split face normals. Weld only
  // identical position/UV pairs so texture islands remain independent.
  const welded=new Map(),remap=new Uint32Array(pos.length/3)
  for(let v=0;v<remap.length;v++){
    const quant=x=>Math.round(x*100000)
    const key=[...pos.subarray(3*v,3*v+3),...uv.subarray(2*v,2*v+2)].map(quant).join()
    const first=welded.get(key)??v
    if(first===v)welded.set(key,v)
    else for(let k=0;k<3;k++)nor[3*first+k]+=nor[3*v+k]
    remap[v]=first
  }
  for(const v of welded.values()){
    const len=Math.hypot(nor[v*3],nor[v*3+1],nor[v*3+2])||1
    for(let k=0;k<3;k++)nor[v*3+k]/=len
  }
  for(let j=0;j<sourceIndices.length;j++)sourceIndices[j]=remap[sourceIndices[j]]
  const [packed,count]=simplify.compactMesh(sourceIndices)
  function pack(a,channels){
    const output=new Float32Array(count*channels)
    for(let v=0;v<packed.length;v++)if(packed[v]!==0xffffffff)
      for(let j=0;j<channels;j++)output[packed[v]*channels+j]=a[v*channels+j]
    return output
  }
  const xyz=pack(pos,3),normal=pack(nor,3),tex=pack(uv,2)
  const [idx,error]=simplify.simplifyWithAttributes(sourceIndices,xyz,3,normal,3,[.057,.057,.057],
    null,[3100,4800,4100,3800][i]*3,.035,['Prune'])
  const [map,n]=simplify.compactMesh(idx)
  const vertices=new Float32Array(n*8)
  for(let v=0;v<map.length;v++){
    const offset=map[v]*8
    if(map[v]===0xffffffff)continue
    for(let j=0;j<3;j++){
      vertices[offset+j]=xyz[v*3+j]-base[j]
      vertices[offset+3+j]=normal[v*3+j]
    }
    vertices[offset+6]=tex[v*2]
    vertices[offset+7]=1-tex[v*2+1]
  }
  append(new Uint32Array([n,idx.length]))
  append(vertices)
  append(idx)
  console.log(id,sourceIndices.length/3,'->',idx.length/3,'triangles, error',error)
  for(const [suffix,tag,q] of [['diff','Color',86],['nor_gl','Normal',92],['arm','Arm',77]]){
    convert(join(id,'textures',id+'_'+suffix+'_1k'),id+tag,q)
  }
}
writeFileSync('public/models/highline.bin',Buffer.concat(blocks))
for(const [name,file] of Object.entries(surfaces)){
  const folder=file.replace(/_(diff|nor_gl|arm)_\dk$/,'')
  convert(join(folder,file),name,name.endsWith('Normal')?92:name.endsWith('Arm')?78:87)
}
