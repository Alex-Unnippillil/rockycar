// Run after vite build --base=./. Publish solo drives and WebRTC parties without the legacy /api/drive endpoint.
import {readFile, writeFile, copyFile, unlink} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {pageShell,retainPagesBuilds} from './pages-cache.mjs'
import {buildPacks,fingerprint} from './site-packs.mjs'

const path = 'dist/index.html'
const source = await readFile(path, 'utf8')
if (!source.includes('./assets/') || source.includes('party-build')) throw Error('Run npm run build first')
// Pages serves .car and .bin as ordinary binary files. Reuse the client
// loader and verify every range before removing any loose output.
const {manifest,content,markup}=await buildPacks('dist')
for(const [file,bytes] of content)await writeFile('dist/'+file,bytes)
for(const [i,[url,length,count]] of manifest.groups.entries()){
  const decoded=gunzipSync(await readFile('dist/'+url))
  assert.equal(decoded.length,length)
  const slices=Object.entries(manifest.files).filter(([,entry])=>entry[0]===i)
  assert.equal(slices.length,count)
  for(const [file,[,start,size]] of slices){
    const original=await readFile('dist/'+file)
    assert.ok(original.equals(decoded.subarray(start,start+size)),file+' failed round-trip')
  }
}
for(const file of Object.keys(manifest.files))await unlink('dist/'+file)
// Keep the interface and its local fonts in the same response as the page.
const sheet=source.match(/<link rel="stylesheet"[^>]*href="\.\/(assets\/[\w-]+\.css)"/)?.[1]
assert.ok(sheet,'Missing bundled stylesheet')
// Keep permanent photo links while changing the browser cache key every
// time a card is recaptured. The game selects just one of the three.
let html=pageShell(source,await readFile('dist/'+sheet,'utf8'))
for(const size of ['4k','hd','portrait']){
  const file='plates/west-'+size+'.webp'
  const stamp=await fingerprint('dist/'+file)
  html=html.replaceAll(file+'"',file+'?v='+stamp+'"')
}
await unlink('dist/'+sheet)
await retainPagesBuilds('dist')
await writeFile(path, html.replace('</head>', `  <meta name="party-build" content="true">
  <meta property="og:title" content="Canadian Rocky Racer">
  <meta property="og:description" content="Race from Calgary to Revelstoke solo or host a party for up to four drivers.">
  <meta property="og:image" content="https://alex-unnippillil.github.io/rockycar/plates/west-hd.webp">
  ${markup.join('\n  ')}
  <link rel="canonical" href="https://alex-unnippillil.github.io/rockycar/">
</head>`))
await writeFile('dist/.nojekyll', '')
for (const file of ['LICENSE','THREE-LICENSE.txt','QR-LICENSE.txt','PEER-LICENSES.txt','src/fonts/Barlow-OFL.txt','src/fonts/Space-Grotesk-OFL.txt'])
  await copyFile(file, 'dist/'+file.split('/').pop())
