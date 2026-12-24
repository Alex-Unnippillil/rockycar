// Run against a production build. Use the studio to keep the road stationary
// while exercising real menu markup at phone, tablet and desktop sizes.
import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'

const server=await preview({preview:{host:'127.0.0.1',port:4254}})
const args=process.env.SWIFT?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]
const browser=await chromium.launch({executablePath:process.env.CHROME,args})
const errors=[]
try{
  for(const touch of [true,false]){
    const page=await browser.newPage({viewport:{width:440,height:280},isMobile:touch,hasTouch:touch})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|WebGL: INVALID/.test(m.text()))errors.push(m.text())})
    await page.goto(server.resolvedUrls.local[0]+'?test=1&hud=1')
    await page.waitForFunction(()=>window.ready,null,{timeout:360000})
    await page.evaluate(()=>document.fonts.ready)
    for(const [width,height] of [[320,568],[390,844],[568,320],[667,375],[844,390],[768,1024],[1024,576],[1280,720],[1440,900]]){
      await page.setViewportSize({width,height})
      const issues=await page.evaluate(()=>{
        const issues=[]
        const box=sel=>document.querySelector(sel)?.getBoundingClientRect()
        function overlap(a,b){
          return a?.width&&b?.width&&a.bottom>b.top+1&&a.right>b.left+1&&b.bottom>a.top+1&&b.right>a.left+1
        }
        app.menu.jobIndex=1
        app.menu.sprintIndex=5
        for(const name of ['pause','settings','route','lookouts','workshop','garage','controls','couriers','job','sprints','sprintInfo','race','trial','photo','restart']){
          app.menu.show(name)
          for(const el of document.querySelectorAll('.row,.panel,.hints,h1,.specTitle,.vehiclePicker,.settingTabs,.panel .brand')){
            const r=el.getBoundingClientRect()
            if(r.width&&(r.left< -2||r.right>innerWidth+2||el.scrollWidth>el.clientWidth+2))
              issues.push([name,el.dataset.action||el.className,'overflow'])
          }
          if(overlap(box('.breadcrumb'),box('.panel .brand')))issues.push([name,'logo'])
          if(overlap(box('.hints'),box('.panel nav,.panel .stack')))issues.push([name,'footer'])
        }
        app.menu.close()
        // Studio mode skips the live signaling service. Reserve space for
        // the real Pages shortcut as well when checking the start row.
        app.hud.online=true
        for(const d of [0,9420,14302]){
          state.reset(d)
          app.hud.update(state,performance.now(),0)
          if(overlap(box('.routeUnit'),box('.quick')))issues.push(['hud',d,'quick actions'])
        }
        const shortcuts=box('.quickPlay')
        if(shortcuts.width&&shortcuts.right>innerWidth)issues.push(['hud','event shortcuts'])
        state.reset(18,'courier')
        state.d=state.courier.next+13
        state.started=true
        app.hud.update(state,performance.now(),0)
        if(!box('#remain').width)issues.push(['courier','missing distance'])
        if(overlap(box('#timer'),box('.routeUnit')))issues.push(['courier','clock'])
        if(overlap(box('#timer'),box('.quick')))issues.push(['courier','pause button'])
        if(overlap(box('#signal'),box('.quick')))issues.push(['courier','repair button'])
        if(overlap(box('#timer'),box('#signal')))issues.push(['courier','return shortcut'])
        if(!document.getElementById('signal').textContent.includes('return'))issues.push(['courier','no return'])
        state.reset(0,'drive')
        app.hud.update(state,performance.now(),0)
        if(matchMedia('(pointer:coarse)').matches){
          const n=box('[data-hold=nitro]')
          for(const name of ['hand','throttle','brake','steer']){
            if(overlap(n,box('[data-hold='+name+']')))issues.push(['nitro',name])
          }
          const hit=document.elementFromPoint(n.x+n.width/2,n.y+n.height/2)
          if(hit?.closest('[data-hold]')?.dataset.hold!=='nitro')issues.push(['nitro','covered'])
        }
        return issues
      })
      if(issues.length)errors.push({touch,width,height,issues})
    }
    console.log(touch?'Touch':'Mouse',JSON.stringify(errors))
    await page.close()
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  await server.close()
}
