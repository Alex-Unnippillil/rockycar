// Make a browser-only edition of the same production build. Convert one
// payload at a time so base64 decoding doesn't require a second 70 MB string.
import {mkdir,readFile,open,readdir,rename} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {extname} from 'node:path'

const folder=process.env.CANDIDATE?'temp/candidate':'play'
await mkdir(folder,{recursive:true})
const html=await readFile('dist/index.html','utf8')
const modulePath=html.match(/<script[^<>]*src="\.\/(assets\/[^"]+?\.js)"/)?.[1]
const stylesPath=html.match(/<link[^<>]*href="\.\/(assets\/[^"]+?\.css)"/)?.[1]
if(!modulePath||!stylesPath)throw Error('Missing production files. Run the Vite build first.')
const css=await readFile('dist/'+stylesPath,'utf8')
const fonts=await Promise.all(['Barlow','Space-Grotesk'].map(name=>readFile('src/fonts/'+name+'-OFL.txt','utf8')))
const licence=fonts.join('\n')+'\n'+await readFile('LICENSE','utf8')+'\nThree.js\n'+await readFile('node_modules/three/LICENSE','utf8')+'\nQR Code Generator\n'+await readFile('QR-LICENSE.txt','utf8')+'\n'+await readFile('PEER-LICENSES.txt','utf8')
// The first plate is visible even as the browser parses the offline archive.
const poster='data:image/webp;base64,'+(await readFile('dist/plates/west-4k.webp')).toString('base64')
const initial=html.replace(/<source [^>]+>/g,'').replace(/src="\.?\/plates\/west-hd\.webp"/,'src="'+poster+'"').replace(/<script[^<>]*src="\.\/assets\/[^"]+?\.js"><\/script>/,'')
  .replace(/<link[^<>]*href="\.\/assets\/[^"]+?\.css">/,()=>'<style>'+css+'</style>')
  .replace('</body>','').replace('</html>','').trimEnd()
const kinds={'.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.js':'text/javascript'}
const order=[]
for(const dir of ['plates','models','surface','sound']){
  for(const name of (await readdir('dist/'+dir)).sort()){
    // The static title is already embedded above. These files are never
    // requested by the runtime gallery, so avoid decoding a second copy.
    if(dir==='plates'&&/^west-(4k|hd|portrait)\.webp$/.test(name))continue
    if(!/\.(car|bin|webp|png|mp3)$/.test(name))continue
    order.push(dir+'/'+name)
  }
}
order.push(modulePath)
const temporary=folder+'/Canadian-Rocky-Racer.partial'
const handle=await open(temporary,'w')
try{
  await handle.writeFile(initial+'\n<!-- Canadian Rocky Racer · based on Strada\n'+licence+'\n-->\n')
  for(const name of order){
    const type=kinds[extname(name)]||'application/octet-stream'
    let contents=await readFile('dist/'+name)
    const zip=/\.(bin|car|js)$/.test(name)
    if(zip)contents=gzipSync(contents,{level:7})
    const encoded=contents.toString('base64')
    const tag='<script type="application/octet-stream" data-file="'+name+'" data-type="'+type+'"'+(zip?' data-gzip':'')+'>'
    await handle.writeFile(tag+encoded+'</script>\n')
  }
  await handle.writeFile('<script>\n('+boot.toString()+')()\n</script>\n</body>\n</html>\n')
  console.log('Bundled',order.length,'files in',((await handle.stat()).size/1048576).toFixed(2),'MiB')
}finally{await handle.close()}
await rename(temporary,folder+'/Canadian-Rocky-Racer.html')

async function boot(){
  const files=window.__stradaFiles=Object.create(null)
  const screen=document.getElementById('load')
  const label=document.getElementById('loadMessage')
  const bar=document.getElementById('bar')
  function bytes(s){
    if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s)
    const raw=atob(s)
    const a=new Uint8Array(raw.length)
    for(let i=0;i<raw.length;i++)a[i]=raw.charCodeAt(i)
    return a
  }
  try{
    if(!('DecompressionStream' in window))throw new Error('Open this game in a recent browser with gzip support.')
    const list=document.querySelectorAll('script[data-file]')
    let index=0,entry
    for(const node of list){
      const name=node.dataset.file,type=node.dataset.type
      const input=new Blob([bytes(node.textContent)],{type})
      node.replaceChildren()
      node.remove()
      let file=input
      if(node.hasAttribute('data-gzip')){
        const stream=input.stream().pipeThrough(new DecompressionStream('gzip'))
        file=await new Response(stream,{headers:{'Content-Type':type}}).blob()
      }
      files[name]=URL.createObjectURL(file)
      if(type==='text/javascript')entry=files[name]
      const progress=.03+.18*++index/list.length
      screen.style.setProperty('--loaded',progress)
      bar.setAttribute('aria-valuenow',String(Math.round(progress*100)))
    }
    await import(entry)
  }catch(error){
    screen.hidden=false
    screen.className='error'
    label.textContent='The offline game could not start. '+error.message
    console.error(error)
  }
}
