import {BufferAttribute,BufferGeometry,DoubleSide,Matrix4,Vector3} from 'three'

// Only the rear chase cameras use the compact draw. The geometric proof
// in tools/coach-lod.mjs covers every eye inside this sloping prism.
export const chasePrism=Object.freeze({x:.58,k:.405,lo:-.59,hi:.35,near:4.91,far:10.11})

// BEGIN generated chase ranges
// Each pair gives triangles to keep, then triangles to skip.
const ranges=[
  {vertices:88390,triangles:116914,hash:1302718428,visible:80141,steps:[
    8958,84,156,1,1,80,112,2,1,1,44,80,46,2,32,2,1,1,28,4,1,1,42,80,44,4,30,8,1,1,24,1,1,4,
    1,9,32,80,32,8,2,4,28,16,1,1,22,1,1,12,1,1,30,80,32,6,2,4,26,26,1,1,12,1,2,1,2,1,
    1,12,30,80,30,12,22,36,1,1,10,1,2,1,2,1,1,10,30,80,30,10,20,20,34,2,1,1,2,10,30,80,30,10,
    4,2,68,4,2,10,30,80,30,10,2,4,68,4,1,11,1,1,28,80,30,10,2,4,1,1,32,52,28,80,28,90,2,10,
    30,80,28,1,1,102,1,1,26,80,28,104,30,76,28,1,1,102,30,80,28,1,1,100,32,76,32,98,32,80,30,1,1,96,
    32,80,31,99,32,76,32,98,34,76,1,1,30,1,1,94,34,80,32,1,1,90,1,1,3,1,32,76,36,1,1,90,36,76,
    1,1,30,1,2,93,36,76,34,1,1,92,34,80,34,92,2,2,32,76,32,2,2,88,2,2,34,80,30,1,3,92,36,76,
    36,90,38,76,36,1,1,86,40,76,38,1,1,84,2,2,36,76,36,2,2,84,40,76,36,1,2,73,2,6,4,2,38,1,
    1,72,40,2,2,1,1,7,1,30,12,4,68,72,66,1,1,4,1,1,94,72,168,72,168,72,168,72,168,72,168,72,168,72,
    168,72,168,72,168,72,168,72,168,72,168,72,168,72,168,72,170,68,172,68,172,68,172,68,172,68,172,68,172,1,1,64,176,64,
    176,64,176,1,1,60,180,60,180,60,180,60,90,4,1,1,21,1,6,2,1,1,52,60,54,2,1,1,7,1,20,34,1,9,
    1,1,48,60,50,8,2,72,1,1,46,60,48,86,1,1,44,60,46,90,44,60,44,92,1,1,42,60,44,94,42,60,42,96,
    42,60,42,96,42,60,42,96,1,1,40,60,42,98,40,60,40,100,40,60,40,100,1,1,38,60,40,102,38,60,38,104,38,60,
    38,104,38,60,1,1,36,106,1,1,32,64,34,110,1,1,30,64,1,1,30,114,1,1,26,68,28,118,1,1,1,1,20,72,
    1,1,21,125,1,1,14,80,1,1,14,132,1,1,6,88,1,1,6,68,3596,3596,80,10,1,1,4,46,58,44,78,64,54,48,
    78,64,1,1,52,48,74,70,1,1,48,50,8,1,1,168,1,5,1,1,4,54,78,1,1,10,4,1,1,46,56,1,1,44,
    78,64,54,48,78,64,54,48,72,1,1,70,48,1,1,50,10,168,2,4,6,54,16,416,16,416,18,120,3483,1,1,1,1,1,
    12,12,66,46,49,49,46,1,1,48,46,52,44,52,1,1,36,64,1,1,26,72,24,72,24,72,24,72,24,72,24,72,3329,1,
    54,4,1,3,1,1,2,2,1,1,4,16,12,2,2,52,2,4,2,840,380,3,2,9,5,8,1,720,4,6,4,9,8,3,
    76,128,6,954,304,1,1,2,804,28,4,7,3,8,4,6,750,1,1,2,66,1,67,1,669,26,1,12,3,6,6,6,686,44,
    4,44,4,44,4,42,1,1,4,40,1,1,6,40,8,41,7,44,1,1,2,44,2,1,1,44,4,46,2,46,2,44,1,1,
    2,44,4,44,4,44,4,44,1,1,2,44,258,5,1,1010,5,3,12,20,446,1350,4,44,4,44,4,42,6,40,8,40,8,40,
    3,1,4,44,4,44,1,1,2,44,1,1,2,46,2,46,2,44,4,44,4,44,4,44,4,44,4,44,254,3,5,1012,9,1,
    10,20,39,1,406,1306,1280,5,1,2,56,2,28,4,1,1,24,6,24,2,972,7,69,1,1,2,1,1,26,6,1,1,24,1,
    1,2,2,1,1663,7426,6008,36,1,1,58,30,62,26,1,1,64,24,1,1,66,24,68,24,1,1,66,22,1,1,68,22,70,22,
    70,22,70,22,74,14,1,1,1,1,76,4,1,7,304,20,72,20,846,22,22,2,1,1,22,2,6,10,1,11,22,2,1,1,
    4,2,1,1,8,10,18,6,1,1,18,6,2452,2,18,36,58,1,1,30,62,26,66,24,68,24,68,24,68,22,70,22,70,22,
    70,22,70,22,74,15,77,1,1,5,1,6,304,20,72,20,846,22,20,1,1,2,24,2,1,1,4,11,1,10,20,1,1,2,
    6,2,10,10,16,1,1,6,20,6,2450,1,1,2,9353,1,4024,1924,
  ]},
  {vertices:89528,triangles:119420,hash:3247228561,visible:88154,steps:[
    8278,4,2,32,2,4,156,4,2,32,2,4,156,4,2,32,2,4,156,4,2,32,2,4,156,4,2,32,2,4,156,4,2,32,
    2,4,156,4,2,32,2,4,156,4,2,32,2,4,158,1,3,32,84,40,48,24,48,80,1,1,42,32,2,1,41,82,42,32,
    5,1,36,84,1,1,40,32,4,1,37,86,40,32,40,86,1,3,32,2,1,37,2,2,32,90,34,44,32,1,1,88,1,1,
    32,44,33,91,32,44,1,1,30,90,32,48,30,1,1,88,32,48,32,88,1,1,30,48,32,84,1,3,32,48,30,1,1,3,
    1,82,32,52,30,1,1,84,32,52,32,82,32,56,30,1,1,78,33,57,32,1,1,74,34,1,1,56,34,1,1,70,36,60,
    34,1,1,60,4,2,40,56,38,1,1,40,4,1,1,5,1,4,48,1,1,52,44,1,3,1,1,5,1,4,1,1,2,1,
    1,8,74,52,72,1,75,1,1,48,152,48,152,48,152,48,152,48,152,48,152,48,152,48,152,48,152,48,152,48,152,1,1,44,
    156,44,156,44,156,44,156,44,156,44,156,44,156,1,1,40,160,40,160,40,160,1,1,36,164,36,164,36,164,1,1,32,168,32,
    168,32,168,32,1,1,164,36,164,36,164,36,164,36,164,36,164,36,164,36,164,36,164,36,164,36,164,36,164,36,82,42,40,36,
    40,86,1,1,36,36,38,90,1,1,34,36,36,94,1,1,32,36,1,1,32,98,1,1,28,40,30,104,1,1,24,40,26,112,
    1,1,20,40,1,1,20,120,1,1,14,44,16,128,1,1,10,44,1,1,10,136,1,1,4,48,1,1,4,70,2496,2496,100,44,
    80,20,100,44,80,20,100,44,80,20,100,44,80,20,18,154,1,3,1,1,20,46,100,44,80,20,100,44,80,20,100,44,80,20,
    98,1,1,44,78,1,1,20,17,155,2,2,20,1,1,46,32,400,32,400,20,116,3485,1,10,2,1,1,2,12,4,2,60,1,
    2,1,4,2,1,25,2,2,58,4,1,33,2,4,49,1,1,45,48,48,2,2,44,1,1,48,42,1,1,56,40,50,2,4,
    40,1,1,52,1,1,44,1,1,44,6,1,45,44,52,1,1,40,5,1,44,1,5,40,1,1,2185,1,4,2,1,1,6,2,
    26,4,1,13,2,4,16,2,1,25,2,2,7,1,1,1,2,32,6,4,1,33,2,90,2,132,389,1,2,3,1,24,1,9,
    2,1,2,345,4,8,2,9,1,24,6,4,9,2,150,7,1,57,2,6,20,954,3480,40,12,36,12,36,12,34,1,1,12,32,
    1,1,12,1,1,32,12,1,1,34,8,1,1,40,6,44,8,40,12,38,10,38,10,36,1,1,10,36,12,36,10,1,1,36,
    12,36,12,36,154,901,3,26,266,318,1,1,4,4,1,1,11,1,30,34,24,12,4,1,1,36,1,1,24,54,26,22,2,6,
    4,4,4,4,4,4,4,4,4,4,2,1,1,4,2,7,1,12,1,3,1,1,12,588,2,1,1,8,4,6,8,4,8,4,
    6,6,8,4,8,2,1,1,146,64,1,1,30,16,6,64,32,14,10,1,1,40,10,1,1,36,12,36,12,34,14,32,16,32,
    14,34,1,1,8,40,1,1,4,44,6,1,1,40,1,1,8,1,1,38,10,38,10,36,12,36,12,36,12,36,12,36,12,36,
    154,905,3,22,266,318,4,1,1,4,44,34,24,12,1,41,26,54,1,1,24,23,1,6,2,1,1,4,4,4,4,4,4,4,
    4,4,4,4,4,4,4,4,2,5,1,2,14,588,1,1,2,8,4,6,8,4,8,4,8,4,8,4,8,2,10,1,137,64,
    6,1,25,16,6,64,32,14,316,2,3632,7324,5126,1062,3,5,120,1,1,1,5,118,5126,1062,3,5,120,1,5,1,1,268,36169,7,
    9,470,7,7,1165,7,3,468,7,239,1,211,3,3,24,378,1,17,2,250,2,212,5,3,20,378,2,16,1,19,
  ]},
  {vertices:82658,triangles:123554,hash:4007456560,visible:84098,steps:[
    7564,56,152,56,152,56,76,6,1,1,68,56,70,16,1,1,24,2,1,1,1,1,34,56,38,2,26,30,1,1,14,6,34,56,
    34,6,16,44,1,1,10,1,1,4,34,56,34,4,14,52,1,1,8,4,1,1,32,56,33,5,10,58,8,6,32,56,32,6,
    8,60,1,1,6,1,1,4,32,56,32,4,10,62,8,4,32,56,32,4,8,64,1,1,6,4,32,56,32,4,8,66,6,4,
    32,56,32,4,1,1,4,66,6,6,1,1,32,52,34,6,1,1,2,1,1,78,28,60,26,1,1,90,1,1,28,60,28,1,
    1,88,30,60,28,1,1,88,2,2,26,60,24,1,1,2,2,86,32,60,26,1,2,89,30,60,28,1,1,88,30,60,30,88,
    30,60,30,86,32,60,30,1,1,84,32,60,32,80,2,2,32,60,32,78,2,4,32,60,32,5,1,72,2,2,34,60,32,1,
    1,2,2,70,4,2,34,60,34,2,1,2,1,66,4,2,36,60,34,1,1,2,2,1,1,62,44,60,33,1,2,1,2,1,
    2,1,1,58,46,60,32,1,5,1,5,1,1,52,50,60,48,1,1,46,52,60,50,1,1,42,54,60,52,1,1,36,58,60,
    56,1,1,22,70,56,68,1,1,6,76,56,152,56,152,56,152,56,152,56,152,56,152,56,152,56,152,56,152,56,1,1,148,60,
    148,1,1,56,1,1,148,60,148,60,148,60,148,60,150,56,152,56,152,56,152,56,152,56,152,56,152,56,152,56,152,56,152,56,
    77,1,74,56,76,14,1,1,60,56,62,34,1,1,54,56,56,46,1,1,48,56,50,56,1,1,44,56,46,62,1,1,42,56,
    44,66,1,1,40,56,42,70,1,1,38,56,40,74,38,56,38,76,1,1,36,56,38,78,36,56,36,80,36,56,36,80,36,56,
    31,1,4,80,4,2,30,56,30,2,1,1,2,86,1,1,28,56,30,94,28,56,28,96,1,1,26,56,28,98,26,56,26,100,
    1,1,24,56,26,102,24,56,24,108,1,1,18,56,20,114,1,1,16,56,1,1,16,118,1,1,12,60,14,122,1,1,10,60,
    12,62,2704,2410,1,65,2,34,1,1,2,64,4,28,1,1,7,61,10,12,14,2,62,66,52,48,12,4,62,66,52,48,12,4,
    1,1,60,66,52,48,12,6,1,1,54,70,1,1,22,2,10,2,14,48,4,1,1,238,12,1,1,2,62,66,52,48,12,4,
    62,66,52,48,12,4,60,1,1,66,36,1,15,48,12,6,56,70,24,2,10,2,14,48,6,238,16,416,16,416,18,120,3005,1,
    1,1,1,1,88,1,1,44,52,44,50,48,47,49,46,52,44,1,1,48,48,48,45,1,1,49,1,1,3,1,36,60,36,60,
    1,1,32,64,32,64,32,64,1,1,28,1,1,64,32,64,32,1,1,60,36,1,1,56,1,1,1859,1,42,4,1,1,1,1,
    3,1,28,2,2,660,4,7,8,1,252,1,6,7,2,1,3,632,5,7,44,2,1,105,1,957,848,1,11,4,6,6,6,6,
    6,4,9,1,1566,2,6,6,6,6,6,6,7,5,712,46,1,43,1,1,4,42,6,40,1,1,6,40,8,38,1,1,8,42,
    6,44,1,1,2,94,1,45,4,44,4,44,4,42,1,1,4,42,6,42,6,44,4,42,1,1,194,30,10,790,546,1060,2,42,
    6,42,6,40,8,40,8,38,10,42,1,1,4,44,4,94,2,44,4,44,4,44,4,42,6,42,6,42,6,44,4,42,196,30,
    10,790,546,1014,4534,4,10,4,10,4,8,1,1,4,6,1,1,6,10,4,4,40,6,1,1,2,1,1,18,34,1,1,4,1,
    1,4,20,20,1,11,1,1,4,1,1,2,1,1,22,21,1,8,1,2,1,8,24,31,1,10,24,20,2,10,4,6,1,1,
    22,4,8,42,6,40,4,1,1,40,4,42,2,1,1,42,4,42,316,4,6,4,6,4,4,6,4,6,4,6,5,5,6,4,
    6,5,3,10,3,3,378,54,280,7,3,120,3,3,324,108,610,1,359,8,24,8,22,2,10,198,252,1,1,4,10,4,10,4,
    10,4,8,6,10,4,4,40,8,2,20,34,8,4,20,20,2,10,8,2,24,20,2,8,4,8,24,30,2,10,24,20,2,10,
    4,6,24,4,6,1,1,42,4,1,1,40,6,40,4,42,4,42,4,42,322,3,5,6,4,6,4,6,4,6,4,4,6,4,
    6,5,5,14,3,3,378,54,280,3,3,124,3,3,324,108,970,8,24,8,22,2,10,198,816,816,18868,1,1,10,12,1,53,1,
    1,1,13,1,1,10,1292,128,10628,6,40,18,10,14,14,8,1,1,178,8,32,8,32,1,1,6,32,1,1,6,34,6,34,6,
    34,6,2784,6,8,14,1,11,1,1,28,6,8,6,176,330,5,5,208,47,153,6,1,1,38,18,1,1,8,14,1,1,12,8,
    180,8,32,8,34,6,34,6,34,6,34,6,34,6,2784,6,8,14,2,10,30,6,1,1,6,6,176,330,5,5,208,47,153,4998,
    2,6818,495,13,39,13,92,6,112,2,19,13,13,13,13,13,13,13,12,6,18,6,12,12,10,2,19,13,13,13,13,13,13,13,
    12,6,18,6,12,12,406,2,19,13,13,13,13,13,13,13,12,6,18,6,12,12,10,2,19,13,13,13,13,13,13,13,12,6,
    18,6,12,12,128,2,301,13,39,13,92,6,120,13,13,13,13,13,13,13,13,6,18,6,18,6,12,8,10,13,13,13,13,13,
    13,13,13,6,18,6,18,6,12,8,406,13,13,13,13,13,13,13,13,6,18,6,18,6,12,8,10,13,13,13,13,13,13,13,
    13,6,18,6,18,6,12,8,120,2,
  ]},
]
// END generated chase ranges

// Updating a Blender model without rebuilding its proof must fall back
// to full detail. Include both the actual positions and the index order.
export function coachHash(body){
  const p=body.attributes.position.array
  const words=new Uint32Array(p.buffer,p.byteOffset,p.length)
  let hash=2166136261
  for(let i=0;i<words.length;i++)hash=Math.imul(hash^words[i],16777619)
  const index=body.index.array
  for(let i=0;i<index.length;i++)hash=Math.imul(hash^index[i],16777619)
  return hash>>>0
}

const cache=new WeakMap(),views=new WeakMap()
const local=new Matrix4(),eye=new Vector3()

function subset(body,rule){
  // Copy exact source triangle runs in their original order. Vertex IDs
  // still address the paint, moving wing, seals and linkages as authored.
  const src=body.index.array,dst=new Uint32Array(3*rule.visible)
  let from=0,to=0
  for(let i=0;i<rule.steps.length;i+=2){
    const end=from+3*rule.steps[i]
    dst.set(src.subarray(from,end),to)
    to+=end-from
    from=end+3*rule.steps[i+1]
  }
  dst.set(src.subarray(from),to)
  return dst
}

function bind(owner,indices){
  const g=new BufferGeometry()
  // Share the live attribute dictionary as well as its buffers. Damage
  // can add glass or trim attributes on first contact and remove them
  // again on repair. Only the primitive index list differs here.
  g.attributes=owner.attributes
  // Cached and damage-aware shells share the same index array. Distinct
  // BufferAttributes give each owner its own GPU disposal lifetime.
  g.setIndex(new BufferAttribute(indices,1))
  g.boundingSphere=owner.boundingSphere
  g.boundingBox=owner.boundingBox
  function release(){
    owner.removeEventListener('dispose',release)
    cache.delete(owner)
    g.dispose()
  }
  owner.addEventListener('dispose',release)
  return g
}

function geometry(data,owner,indices){
  const rule=ranges[data.id],index=owner.index,position=owner.attributes.position
  if(!rule||position.count!==rule.vertices||index?.count!==3*rule.triangles)return
  let state=cache.get(owner)
  if(!state){
    state={compact:null,valid:false}
    cache.set(owner,state)
  }
  // A repaired clone receives fresh attribute revisions. Check it once
  // before allowing the short draw again, never in the steady-state loop.
  if(state.position!==position||state.index!==index||state.pv!==position.version||
     state.iv!==index.version||state.rule!==rule){
    state.valid=coachHash(owner)===rule.hash
    state.position=position;state.index=index
    state.pv=position.version;state.iv=index.version;state.rule=rule
    if(state.valid&&!state.compact)state.compact=bind(owner,indices??subset(owner,rule))
  }
  if(state.valid&&state.compact.attributes===owner.attributes)return state.compact
}

// Optional load-time preparation. Only the original STR1 owner pays
// for building the typed index array, even across vehicle changes.
export function prepareCoachView(data){
  if(data.lite||!data.body?.index)return
  return geometry(data,data.body)
}

function inChaseVolume(shell,camera){
  if(!camera?.isPerspectiveCamera||!shell.matrixWorld)return false
  const c=camera.matrixWorld.elements,s=shell.matrixWorld.elements
  // Protect against clipping a sheet ahead of the skipped detail. The
  // entire undeformed shell fits within 3.1 m of the origin.
  const dist=(c[12]-s[12])*c[8]+(c[13]-s[13])*c[9]+(c[14]-s[14])*c[10]
  if(dist<=camera.near+3.1)return false
  local.copy(shell.matrixWorld).invert()
  eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(local)
  const e=chasePrism,v=eye.y-e.k*eye.z
  return Math.abs(eye.x)<=e.x&&eye.z>=e.near&&eye.z<=e.far&&v>=e.lo&&v<=e.hi
}

// Bracket just the main render with this function and its returned
// restore callback. In particular, damage always receives the full shell.
export function beginCoachView(car,camera,eligible,panel){
  if(!eligible||!car?.visible||car.data.lite)return
  const {data,shell}=car,{material,geometry:owner}=shell
  const clone=owner!==data.body
  if(clone){
    if(panel?.car!==car||panel.damaged!==false||panel.disposed||
       panel.pristine!==data.body||panel.geometry!==owner||panel.material!==material)return
  }else if(material!==car.material)return
  if(!shell.visible||material.side!==DoubleSide||material.transparent||material.clippingPlanes||
     !material.depthTest||!material.depthWrite||material.alphaTest>0||material.wireframe||
     !owner.index||owner.drawRange.start||owner.drawRange.count<owner.index.count||
     !inChaseVolume(shell,camera))return
  const source=prepareCoachView(data)
  if(!source)return
  const compact=clone?geometry(data,owner,source.index.array):source
  if(!compact)return
  let view=views.get(car)
  if(view?.compact!==compact){
    view={compact,restore(){
      if(shell.geometry===compact)shell.geometry=owner
    }}
    views.set(car,view)
  }
  shell.geometry=compact
  return view.restore
}
