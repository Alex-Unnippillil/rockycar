// Render the public title from the shipped game with the in-game photo lens.
// One supersample cycle, one instant. No stretched source or HTML decorations.
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const output=process.env.OUTPUT||'public/plates'
const frames={
  wide:{width:3840,height:2160,samples:8,file:'west-4k',
    d:15653,l:1.49,dusk:.34,orbit:{azimuth:.391,pitch:.114,height:.93,shift:.084,fov:35.5,radius:6.52}},
  portrait:{width:1440,height:2880,samples:5,file:'west-portrait',
    d:15653,l:1.49,dusk:.34,orbit:{azimuth:.298,pitch:.158,height:1.37,fov:36,radius:6.84}}
}
const select=process.argv.slice(2)
for(const name of select)assert(Object.hasOwn(frames,name),'Unknown camera '+name)
await mkdir(output,{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({executablePath:process.env.CHROME,args:process.env.SWIFT?
  ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-gpu-watchdog']:[]})
try{
  const page=await browser.newPage({viewport:{width:960,height:540}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{
    if(m.type()==='error')errors.push(m.text().slice(0,520))
    if(m.text().startsWith('Title ')||m.type()==='error')console.log(m.text().slice(0,520))
  })
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.goto(server.resolvedUrls.local[0]+'?test=1',{timeout:90000})
  await page.waitForFunction(()=>window.ready||document.getElementById('load').classList.contains('error'),null,{timeout:300000})
  assert.deepEqual(errors,[])
  for(const [name,settings] of Object.entries(frames)){
    if(select.length&&!select.includes(name))continue
    const {width,height,file}=settings
    await page.setViewportSize({width:width/4,height:height/4})
    await page.evaluate(async ({width,height,d,l,dusk,orbit})=>{
      if(game.car.data.slot!==1)await game.changeCar(1)
      Object.assign(app.prefs,{quality:5,dynamic:false,traffic:false,motion:false,weather:1})
      app.applyPrefs()
      state.select(1)
      state.weather=game.rig.weather
      state.reset(d);state.l=l
      state.started=true;state.vel=0;state.time=1
      game.rig.style='afternoon'
      game.rig.twilight=dusk
      game.camIndex=0;game.force=true
      game.resize(width*height)
      const gl=game.r.getContext()
      if(gl.drawingBufferWidth!==width||gl.drawingBufferHeight!==height||
         game.mainTarget.width!==width||game.mainTarget.height!==height)throw Error('Render target size changed')
      console.log('Title capture',width,height,game.view.label,game.car.data.label)
      game.draw(state,state.time,orbit,true)
      gl.finish()
      if(gl.isContextLost()||gl.getError())throw Error('WebGL error on base sample')
    },settings)
    for(let i=1;i<settings.samples;i++){
      const images=await page.evaluate(({i,last,width,height})=>{
        game.refine(state,i)
        const gl=game.r.getContext(),canvas=game.r.domElement
        gl.finish()
        if(gl.isContextLost()||gl.getError())throw Error('WebGL error at '+i)
        console.log('Title sample',i+1,'of',last)
        if(i+1!==last)return
        if(canvas.width!==width||canvas.height!==height)throw Error('Output size changed')
        const encoded=[canvas.toDataURL('image/webp',.942)]
        if(width===3840){
          const hd=document.createElement('canvas')
          hd.width=1920;hd.height=1080
          const context=hd.getContext('2d',{alpha:false})
          context.imageSmoothingQuality='high'
          context.drawImage(canvas,0,0,hd.width,hd.height)
          encoded.push(hd.toDataURL('image/webp',.92))
        }
        return encoded
      },{i,last:settings.samples,width,height})
      if(!images)continue
      assert.deepEqual(errors,[])
      for(const [j,data] of images.entries()){
        assert.match(data,/^data:image\/webp;base64,/)
        const bytes=Buffer.from(data.split(',')[1],'base64')
        assert(bytes.length>85000,'Missing detail in capture')
        const path=output+'/'+(j?'west-hd':file)+'.webp'
        await writeFile(path,bytes)
        console.log(path,bytes.length)
      }
    }
  }
}finally{await browser.close();server.httpServer.close()}
