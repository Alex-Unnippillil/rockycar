// Run from the project root. SWIFT=1 uses Chromium software WebGL in CI.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import vehicles from '../src/vehicles.json' with {type:'json'}

const dir=process.env.OUTPUT??'temp/inspection'
await mkdir(dir,{recursive:true})
const vite=await createServer({server:{host:'127.0.0.1',port:5183,watch:null,hmr:false}})
await vite.listen()
const errors=[]
let browser
try{
  const args=process.env.SWIFT?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]
  browser=await chromium.launch({executablePath:process.env.CHROME,args})
  const page=await browser.newPage({viewport:{width:960,height:540}})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('pageerror',e=>errors.push(String(e)))
  await page.goto(vite.resolvedUrls.local[0]+'inspection.html')
  await page.waitForFunction(()=>window.ready,null,{timeout:90000})
  const need=process.argv.slice(2)
  for(const [i,{id}] of vehicles.entries()){
    for(const [name,...args] of [
      ['badge',0,.731,3.46,i%3===2?14:17,i%3===2?.648:.54],
      ['hood',0,i%3===2?2.24:1.26,-2.93,11,i%3===2?-3.07:-.91],
      ['front',0,1.28,-6.25,26,.69],['rear',0,1.18,6.3,26,.69],
      ['side',6.6,1.22,0,26,.72],['quarter',4,1.78,5.32,27,.68],
      ['top',0,7,.6,46,.5],
      ['nose',0,.40,-3.26,21,.34,'BC'],
      ['plate',0,.45,3.28,21,[.389,.407,.344,.428,.457,.475,.389,.407,.344][i],'NL']]){
      if(need.length&&!need.includes(i+name)&&!need.includes(name))continue
      const result=await page.evaluate(args=>window.inspect(...args),[i,...args])
      if(result.error||errors.length)throw Error('WebGL error '+result.error)
      console.log(id,name,result.calls,result.triangles)
      await page.screenshot({path:dir+'/'+id+'-'+name+'.png'})
    }
  }
}finally{
  await browser?.close()
  await vite.close()
  if(errors.length)throw Error([...new Set(errors)].slice(0,3).join('\n'))
}
