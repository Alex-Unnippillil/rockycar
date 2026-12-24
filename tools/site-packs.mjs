import {carFile,starter,garage,proxyFor} from '../src/vehicles.js'
import {world} from '../src/world/world-registry.js'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'

// Batch files that are requested together. Keep the additional hero
// cars independent, so visiting the garage is still optional. Already
// compressed files (e.g. dashboard and terrain) keep their original URLs.
const sets=[
  ['start',[carFile(starter),'pass.bin','pace.bin']],
  ['traffic',Array.from({length:6},(_,i)=>carFile(i,true))],
  ['scenery',['ali','argine','cascata','crinale'+world.suffix,'cronometro','falesia',...(world.id==='canada'?['highline','ranges-ca']:[]),'funivia','ivy','lampglass','osservatorio',
    'pietra','porto','rami','sottobosco','stella'].map(n=>n+'.bin')],
  ['settlements',['villages.bin']],
  ['shores',['riva'+world.suffix+'.bin']],
  ...garage.flatMap((v,i)=>i===starter?[]:[[v.id,i<3?[carFile(i)]:[carFile(i),carFile(proxyFor(i),true)]]])
]
export async function fingerprint(file){
  return createHash('sha256').update(await readFile(file)).digest('hex').slice(0,16)
}
export async function buildPacks(root){
  const files={},groups=[],content=new Map(),hints=[]
  let total=0,transfers=0
  for(const [id,names] of sets){
    const paths=names.map(n=>'models/'+n)
    const raw=await Promise.all(paths.map(k=>readFile(path.join(root,k))))
    const data=Buffer.concat(raw),z=gzipSync(data,{level:8})
    assert(z.length<data.length)
    const hash=createHash('sha256').update(z).digest('hex').slice(0,16)
    const file='models/set-'+id+'-'+hash+'.bin'
    let start=0
    for(const [i,name] of paths.entries()){
      assert.equal(files[name],undefined)
      files[name]=[groups.length,start,raw[i].length]
      start+=raw[i].length
    }
    assert.equal(start,data.length)
    content.set(file,z)
    groups.push(['./'+file,data.length,paths.length])
    total+=data.length
    transfers+=z.length
    if(!garage.some(v=>v.id===id))hints.push(file)
  }
  const cockpit='models/cockpit.bin'
  const loose={[cockpit]:'./'+cockpit+'?v='+await fingerprint(path.join(root,cockpit))}
  const manifest={files,groups,loose}
  const markup=[
    '<script type="application/json" id="strada-packs">'+JSON.stringify(manifest)+'</script>',
    ...[...hints,'models/cockpit.bin','models/tunnels.bin','models/bridges.bin','models/lago.bin'].map(name=>
      '<link rel="preload" href="'+(loose[name]||'./'+name)+'" as="fetch" crossorigin="anonymous" fetchpriority="low">')
  ]
  console.log('Geometry',Object.keys(files).length,'files in',groups.length,'bundles.',total,'to',transfers,'bytes')
  return {manifest,content,markup}
}
