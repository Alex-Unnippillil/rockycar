import {download} from './download.js'

// The portable build injects Blob URLs before the game module runs.
// The regular website resolves the same paths relative to its index.
function key(path){return path.replace(/^\.\//,'')}
export function asset(path){
  return globalThis.__stradaFiles?.[key(path)]??path
}

// Only the hosted build uses this index. Its byte ranges refer to the
// uncompressed bundle, so the model parsers can use their normal offsets.
// Request injection also lets local tools read the files without a browser.
export function packedModels(index,request,transfer=(url,read)=>read(url)){
  const inflight=new Map()
  async function unpack(url,size,signal){
    const response=await request(url,{signal})
    if(!response.ok)throw Error('Could not load '+url+' ('+response.status+')')
    const body=response.body.pipeThrough(new DecompressionStream('gzip'))
    const decoded=await new Response(body).blob()
    if(decoded.size!==size)throw Error('Incomplete model bundle '+url)
    return decoded
  }
  return async path=>{
    const name=key(path),entry=index.files[name]
    if(!entry)return transfer(index.loose?.[name]??asset(path),async(url,signal)=>{
      const response=await request(url,{signal})
      if(!response.ok)throw Error('Could not load '+path+' ('+response.status+')')
      // Keep the deadline through the last byte of loose cockpit and effect files.
      const bytes=await response.blob()
      if(!bytes.size||bytes.type.includes('text/html'))throw Error('Missing '+path)
      return new Response(bytes)
    })
    const [pack,start,length]=entry
    const [url,size,parts]=index.groups[pack]
    let pending=inflight.get(pack)
    if(!pending){
      pending={data:transfer(url,(source,signal)=>unpack(source,size,signal)),seen:new Set()}
      inflight.set(pack,pending)
    }
    try{
      const data=await pending.data
      if(start<0||length<=0||start+length>size)throw Error('Invalid byte range for '+path)
      pending.seen.add(name)
      const part=data.slice(start,start+length,'application/octet-stream')
      // All clients now own their individual slices. Release the group.
      if(pending.seen.size===parts&&inflight.get(pack)===pending)inflight.delete(pack)
      return new Response(part)
    }catch(error){
      if(inflight.get(pack)===pending)inflight.delete(pack)
      throw error
    }
  }
}

let pooled
export function binary(path){
  if(pooled===undefined){
    const content=globalThis.document?.getElementById?.('strada-packs')?.textContent
    pooled=content?packedModels(JSON.parse(content),(url,options)=>fetch(url,options),download):null
  }
  return pooled?pooled(path):fetch(asset(path))
}
