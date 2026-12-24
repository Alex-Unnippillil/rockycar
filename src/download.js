// Bound an entire transfer, including image decoding or gzip inflation.
// The initial URL is cacheable. Only the retry bypasses a stale CDN entry.
export async function download(url,read,{timeout=45000,delay=450}={}){
  if(url.startsWith('blob:')||url.startsWith('data:'))return read(url)
  for(let attempt=0;attempt<2;attempt++){
    const source=attempt?url+(url.includes('?')?'&':'?')+'retry='+Date.now():url
    const controller=new AbortController()
    let timer
    try{
      const deadline=new Promise((_,reject)=>{
        timer=setTimeout(()=>{
          reject(Error('Timed out loading '+url))
          controller.abort()
        },timeout)
      })
      return await Promise.race([read(source,controller.signal),deadline])
    }catch(error){
      controller.abort()
      if(attempt)throw error instanceof Error?error:Error('Could not load '+url)
    }finally{clearTimeout(timer)}
    if(delay)await new Promise(resolve=>setTimeout(resolve,delay))
  }
}
