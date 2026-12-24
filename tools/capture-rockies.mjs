import {chromium} from 'playwright'
import {preview} from 'vite'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {writeFile,mkdir} from 'node:fs/promises'
const reference=process.argv.includes('--reference'),portable=process.argv.includes('--portable')
const metrics=process.argv.includes('--metrics')
const target=process.env.OUTPUT||'docs/screens'
if(!metrics)await mkdir(target,{recursive:true})
const server=portable?null:await preview({build:{outDir:process.env.DIST||'dist'},preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox',...(process.env.SWIFT?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']:[])]})
const field=process.argv.includes('--field')
const viewport=metrics?{width:1024,height:576}:field?{width:1600,height:900}:{width:960,height:540}
const page=await browser.newPage({viewport})
const errors=[]
page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,900));errors.push(m.text())}})
page.on('pageerror',e=>{console.error(e);errors.push(e)})
page.on('request',r=>{if(portable&&/^http/.test(r.url()))errors.push(r.url())})
const url=server?server.resolvedUrls.local[0]:pathToFileURL(resolve('play/Canadian-Rocky-Racer.html')).href
const t0=Date.now()
try{
 await page.goto(url+'?test=1')
 await page.waitForFunction(()=>window.ready,{},{timeout:90000})
 console.log('Ready',Date.now()-t0,'ms',browser.version())
 if(field||metrics){
   // name, station, weather, season, camera, sky, car, photo pose
   const takes=[
     ['ranch',69,3,0,0,'afternoon',1,{azimuth:-.64,pitch:.18,height:.88,radius:7.4,fov:35}],
     ['cut',4810,3,0,0,'afternoon',1,{azimuth:.53,pitch:.168,height:.758,radius:7.32,fov:39}],
     ['timber',9782,3,1,0,'afternoon',2,{azimuth:.83,pitch:.228,height:.86,radius:9.2,fov:44}],
     ['bend',4892,3,0,0,'afternoon',0],
     ['falls',4040,3,3,0,'afternoon',0],
     ['bow',5946,3,0,0,'afternoon',1,{azimuth:-1.41,pitch:.79,height:1,radius:32,fov:69,overlook:true}],
     ['boats',8775,3,0,0,'afternoon',0,{azimuth:1.36,pitch:.89,height:.91,radius:149,fov:76,overlook:true}],
     ['lookout',12025,3,1,0,'afternoon',2,{azimuth:.78,pitch:.94,height:.91,radius:61,fov:71,overlook:true}],
     ['wildlife',9420,3,0,0,'afternoon',1],
     ['lake',14302,3,0,0,'afternoon',0,{azimuth:-1.38,pitch:.61,height:.91,radius:30,fov:64,overlook:true}],
     ['divide',15926,3,0,0,'afternoon',0],
     ['lake-west',14232,3,0,0,'afternoon',0,{azimuth:-1.08,pitch:.69,height:.91,radius:23,fov:63,overlook:true}],
     ['river',9110,3,0,0,'afternoon',0,{azimuth:-1.25,pitch:.58,height:1,radius:37,fov:62,overlook:true}],
     ['snow',17168,10,2,0,'afternoon',1],
     ['canyon',17904,3,0,1,'sunset',2],
     ['shed',20259,3,0,1,'afternoon',1],
     ['finish',23835,1,0,0,'sunset',2,{azimuth:.39,pitch:.222,height:1,radius:7.35,fov:38}],
     ['fog',20762,8,0,3,'afternoon',2],
     ['cockpit',17404,3,0,4,'afternoon',2],
     ['rain',4102,2,0,2,'afternoon',1],
     ['autumn',11900,3,1,0,'afternoon',0],
     ['night',16248,1,0,0,'night',0]
   ]
   // Count the second draw of each fixed view. Include narrow car views
   // and broad overlooks. This measures submissions, not GPU time.
   const views=metrics?[
     ['front',69,3,0,0,'afternoon',1,{azimuth:2.566,pitch:.175,height:.618,radius:6.293,fov:29}],
     ['rear',4065,3,0,0,'afternoon',0,{azimuth:.61,pitch:.114,height:.641,radius:6.74,fov:33}],
     ...takes.filter(([name])=>['ranch','falls','wildlife','lake','divide','snow','canyon','finish','night'].includes(name))
   ]:takes
   for(const take of views){
     if(process.env.ONLY&&!process.env.ONLY.split(',').includes(take[0]))continue
     const data=await page.evaluate(async ({metrics,take:[name,d,w,season,v,style,id,orbit]})=>{
       await app.select(id)
       state.season=game.rig.season=season
       game.rig.weather=w
       show(d,style,v,orbit)
       if(metrics){
         const {calls,triangles}=game.r.info.render
         if(!calls||!triangles||game.r.getContext().getError())throw Error('Invalid render at '+name)
         return {calls,triangles}
       }
       return game.r.domElement.toDataURL('image/webp',.79)
     },{metrics,take})
     if(metrics){
       console.log(take[0],take[1],data.calls,data.triangles)
       continue
     }
     await writeFile(target+'/'+take[0]+'.webp',Buffer.from(data.split(',')[1],'base64'))
     console.log(take[0],take[1],data.length)
   }
 }else for(let run=0;run<Number(process.env.LOOPS||1);run++){
  for(const d of [0,4000,8000,12000,14000,16000,20000,23960]){
   const {stats,data}=await page.evaluate(({d,run})=>{
    show(d);const r=game.r.info
    return {stats:[d,r.render.calls,r.render.triangles,r.memory.geometries,r.memory.textures],data:run?null:game.r.domElement.toDataURL('image/webp',.94)}
   },{d,run})
   console.log(...stats)
   if(data)await writeFile(target+'/'+(reference?'before':'after')+'-'+d+'.webp',Buffer.from(data.split(',')[1],'base64'))
  }
 }
 if(errors.length)throw Error(errors.length+' browser errors')
}finally{await browser.close();await server?.close()}
