import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {writeFile} from 'node:fs/promises'
import path from 'node:path'

// A cached page can outlive its deployment. Only retain immutable public
// chunks used by the last two distinct releases, never their entire trees.
const published=/^(?:assets\/[\w-]+\.(?:js|css|woff2)|models\/set-[\w-]+-[0-9a-f]{16}\.bin)$/
const git=(...args)=>execFileSync('git',args,{maxBuffer:32*1024*1024,stdio:['ignore','pipe','pipe']})
export async function retainPagesBuilds(root,ref='refs/remotes/origin/gh-pages'){
  try{git('rev-parse','--verify',ref+'^{commit}')}catch{
    console.warn('No local gh-pages history. Fetch origin gh-pages before publishing an update.')
    return
  }
  const revisions=git('log','-2','--format=%H',ref,'--','index.html').toString().trim().split('\n').filter(Boolean)
  let count=0
  for(const rev of revisions){
    const html=git('show',rev+':index.html').toString()
    const files=git('ls-tree','-r','--name-only',rev,'--','assets','models').toString().trim().split('\n')
    // A lazy import is only mentioned in its parent JS chunk.
    const entries=files.filter(file=>published.test(file)&&html.includes('./'+file))
    const scripts=entries.filter(file=>file.endsWith('.js')).map(file=>git('show',rev+':'+file).toString())
    for(const file of files){
      if(!published.test(file)||existsSync(path.join(root,file)))continue
      if(!entries.includes(file)&&!(file.startsWith('assets/')&&scripts.some(js=>js.includes(path.basename(file)))))continue
      await writeFile(path.join(root,file),git('show',rev+':'+file),{flag:'wx'})
      count++
    }
  }
  console.log('Retained',count,'cached release assets')
}

// This must execute before the module tag. A missing entry module can't
// use the game's own error screen. Preserve the party invitation and hash.
export function recoverEntry(){
  const url=new URL(location.href)
  const fresh=()=>{
    url.searchParams.set('revive',String(Date.now()))
    location.replace(url.href)
  }
  // Run independently of the module. It may never start if a proxy
  // stalls the JS request or a cached entry can't be parsed.
  let previous='',last=performance.now()
  const watch=setInterval(()=>{
    const root=document.getElementById('load')
    if(!root)return
    if(root.hidden||root.matches('.done,.error')){
      clearInterval(watch)
      return
    }
    const progress=document.getElementById('bar').getAttribute('aria-valuenow')
    const now=performance.now()
    if(previous!==progress||document.hidden){
      previous=progress
      last=now
    }
    // Offer recovery without discarding an expensive shader compile.
    const waiting=now-last>=18000||!navigator.onLine
    if(root.classList.contains('stalled')!==waiting){
      root.classList.toggle('stalled',waiting)
      document.getElementById('retryLoad').hidden=!waiting
    }
    if(waiting){
      const status=document.getElementById('loadAdvice')
      const text=navigator.onLine?'Still loading. You can wait or retry.':'Offline. Reconnect, then retry.'
      if(status.textContent!==text)status.textContent=text
    }
  },1000)
  addEventListener('error',event=>{
    const entry=document.getElementById('race-entry')
    if(!entry||(event.target!==entry&&event.filename!==entry.src))return
    const loader=document.getElementById('load')
    if(!loader||loader.hidden||loader.matches('.done,.error'))return
    if(navigator.onLine&&!url.searchParams.has('revive'))return fresh()
    loader.className='error'
    document.getElementById('loadMessage').textContent='The game download was interrupted.'
    document.getElementById('retryLoad').hidden=false
  },true)
  addEventListener('click',e=>{if(e.target?.id==='retryLoad')fresh()})
}

export function pageShell(source,css){
  if(/<\/style/i.test(css)||!css.includes('#world')||!css.includes('#load'))throw Error('Unexpected game stylesheet')
  if(!source.includes('<script type="module"')||!source.includes('<link rel="stylesheet"'))throw Error('Missing entry assets')
  return source.replace(/<link rel="stylesheet"[^>]*>/,()=>'<style>'+css+'</style>')
    .replace('<script type="module"',()=>'<script>('+recoverEntry.toString()+')()</script>\n  <script id="race-entry" type="module"')
    .replace('<span class="loadNumber"','<span id="loadAdvice" role="status"></span><button type="button" hidden id="retryLoad">Reload game</button><span class="loadNumber"')
}
