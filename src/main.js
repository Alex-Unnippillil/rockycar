import {EventBook,SprintBook} from './sprints.js'
import {savedPlate} from './registration.js'
import {starter,restoredCar} from './vehicles.js'
import {installInspector} from './world/inspector.js'
import {canada,world} from './world/world-registry.js'
import {profiles,pixelBudget,renderPixelCap} from './fidelity.js'
import {showPlates} from './plates.js'
import {warmDevice,loaderProgress} from './warmup.js'
import {Journey} from './journey.js'
import {RenderPose} from './render-pose.js'
import {DisplayCadence,savedFrameLimit,monitorMode,FramePacer,frameRates} from './pacing.js'
import {nextScale,resolutionPlan,WorkTimer} from './driving-resolution.js'
import {stillSamples} from './lens.js'
import {impactRate,captureImpact,wreckDuration} from './incident.js'
import {designFor,normalizedPaint} from './livery.js'
import {SectorBook} from './sectors.js'
import {Trial} from './trial.js'
import {climate} from './climate.js'
import {Renderer} from './renderer.js'
import {Drive,TICK} from './drive.js'
import {garage,colors,paint} from './motor.js'
import {clamp,tunnelShade,sections} from './route.js'
import {Input} from './input.js'
import {HUD} from './hud.js'
import {Menu} from './menu.js'
import {Party} from './party.js'
import {Duo} from './duo.js'
import {AudioDirector,tracks} from './audio.js'

const params=new URLSearchParams(location.search)
const staging=params.get('test')==='1'
const canvas=document.getElementById('world')
const loader=document.getElementById('load')
const saveKey=world.key+'-1'
function settings(){
  const p={
    ...savedPlate(),
    sky:0,weather:0,season:0,layout:0,difficulty:0,camera:0,car:starter,assist:0,gearbox:0,goals:true,nitroMode:matchMedia('(pointer:coarse)').matches?1:0,chase:0,quality:0,minHeight:0,highBeams:false,dynamic:true,frameLimit:monitorMode,traffic:true,hands:true,imperial:!canada,vibration:false,cinematic:!matchMedia('(prefers-reduced-motion: reduce)').matches,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,
    steering:0,reach:1,controlSize:1,contrast:1,leftPedals:false,
    muted:false,track:0,rival:0,sfx:.8,music:.38,fps:false,best:0,paints:garage.map(c=>c.tint),designs:garage.map(()=>designFor())
  }
  if(staging)return p
  let data
  try{data=JSON.parse(localStorage.getItem(saveKey))}catch{}
  if(!data)return p
  const caps={steering:1,reach:2,controlSize:2,contrast:2,layout:1,difficulty:1,sky:canada?3:2,weather:canada?12:3,season:3,car:garage.length-1,assist:1,gearbox:1,nitroMode:1,chase:2,camera:4,quality:profiles.length-1,minHeight:4,frameLimit:2,rival:2,track:tracks.length-1}
  for(const key in p){
    const value=data[key]
    if(typeof value==='boolean'&&typeof p[key]==='boolean')p[key]=value
    if(typeof p[key]==='number'&&Number.isFinite(value)){
      if(key in caps)p[key]=clamp(Math.round(value),0,caps[key])
      else p[key]=clamp(value,0,key==='best'?1e6:1)
    }
  }
  p.frameLimit=savedFrameLimit(data)
  p.car=restoredCar(data)
  Object.assign(p,savedPlate(data))
  p.paints=p.paints.map((col,i)=>normalizedPaint(colors,col,data.paints?.[i]))
  p.designs=garage.map((_,i)=>designFor(data.designs?.[i]))
  return p
}
function fatal(e){
  console.error(e)
  loader.hidden=false;loader.className='error'
  const retry=document.getElementById('retryLoad')
  if(retry)retry.hidden=false
  document.getElementById('loadMessage').textContent=/webgl|context/i.test(e?.message)?
    'WebGL 2 is unavailable. Enable graphics acceleration in your browser and refresh this page.':
    'The game could not load. '+(e?.message||'Please check the game files and refresh.')
}
export class Strada {
  constructor(){
    this.prefs=settings()
    this.pacer=new FramePacer()
    this.hud=new HUD(name=>this.action(name))
    this.state=new Drive((type,data)=>this.event(type,data))
    this.display=new DisplayCadence()
    this.renderPose=new RenderPose(this.state)
    this.trial=new Trial()
    this.sprints=new SprintBook(staging)
    this.couriers=new EventBook(staging,'courier')
    this.sectors=new SectorBook(staging)
    this.journey=new Journey(staging)
    this.audio=new AudioDirector(this.prefs)
    this.audio.onTrack=id=>{
      this.save()
      if(!this.menu.page)this.hud.toast('Now playing   /   '+tracks[id],3)
    }
    this.input=new Input(this)
    this.menu=new Menu(this)
    this.duo=new Duo(this,staging)
    this.party=new Party(this,canada&&!staging)
    this.hud.online=this.party.online
    this.hideHud=false
    this.record=false
    this.fps=0
    this.reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
    this.still=true;this.samples=0;this.saving=false
    this.step=0
    this.last=0;this.lastDraw=0;this.autoScale=.88;this.cooldown=0
    this.resetStats()
    this.frame=this.frame.bind(this)
    this.dirty=true
  }
  async prepare(){
    const report=loaderProgress(loader,document.getElementById('loadMessage'),!!window.__stradaFiles)
    report(0,'Opening the route')
    const game=this.game=new Renderer(canvas,v=>report(.54*v,v<.49?'Loading the landscape':'Preparing the road'))
    await Promise.all([game.prepare(this.prefs.quality,()=>{game.force=true;this.invalidate()},this.prefs.car),this.trial.prepare(this.prefs.best,staging)])
    this.hud.chart.attach(game)
    this.workTimer=new WorkTimer(game.r.getContext())
    const sample=this.audio.surfaceMaps(game.rig.u,game.r,game.funivia?.run)
      .then(()=>{this.state.sampleWater=game.trails.sample=this.audio.sonic.water})
    this.state.select(this.prefs.car)
    this.applyDesign()
    this.applyPrefs()
    this.state.reset()
    this.journey.begin(this.state)
    report(.55,'Preparing the light')
    await Promise.all([sample,warmDevice(game,(v,stage)=>report(.55+.4*v,stage),this.prefs.camera===4)])
    if(game.r.getContext().isContextLost())throw Error('Graphics context interrupted during startup')
    report(.97,'Ready at '+sections[0].name)
    game.draw(this.state,0,null,true)
    this.samples=1;this.dirty=false
    this.hud.update(this.state,performance.now(),0)
    if(game.r.getContext().isContextLost())throw Error('Graphics context interrupted on first frame')
    report(1,'Ready at '+sections[0].name)
    this.hud.root.hidden=staging&&!params.has('hud')
    if(staging)loader.hidden=true
    else{
      loader.classList.remove('stalled')
      const retry=document.getElementById('retryLoad')
      if(retry)retry.hidden=true
      loader.classList.add('done')
      setTimeout(()=>{if(loader.classList.contains('done'))loader.hidden=true},470)
    }
    this.ready=true
    if(canada)this.inspector=installInspector(this)
    if(!this.party.ready())this.duo.ready()
    if(staging||import.meta.env.DEV||params.has('diagnostics')){
      Object.assign(window,{game,state:this.state,app:this,ready:true})
      if(staging)this.installStudio()
    }
    if(!staging)requestAnimationFrame(this.frame)
    const checkpoint=()=>this.state.pair?this.duo.checkpoint():this.journey.checkpoint(this.state,true)
    addEventListener('pagehide',checkpoint)
    addEventListener('resize',()=>{this.plan=null;this.quality();game.resize();this.invalidate()})
    document.addEventListener('fullscreenchange',()=>{
      if(this.menu.page==='settings')this.menu.build()
    })
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)checkpoint()
      if(document.hidden&&this.state.started&&!this.menu.page&&!staging)this.menu.show('pause')
      this.audio.sleep(document.hidden)
      this.last=0
      this.clearInput()
      this.invalidate()
    })
    canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault()
      this.lost=true
      this.audio.sleep(true)
      if(!this.menu.page)this.menu.show('pause')
      loader.hidden=false;loader.className='error'
      const retry=document.getElementById('retryLoad')
      if(retry)retry.hidden=false
      document.getElementById('loadMessage').textContent='Graphics paused. Waiting for the browser to restore WebGL.'
    })
    canvas.addEventListener('webglcontextrestored',()=>{
      game.force=true
      this.workTimer=new WorkTimer(game.r.getContext())
      this.lost=false;this.last=0
      this.audio.sleep(false)
      loader.hidden=true
      this.invalidate()
    })
  }
  installStudio(){
    const g=this.game,s=this.state
    g.scale=1;g.nature.density=1;g.resize()
    window.show=(d=0,style='afternoon',view=0,orb=null,l=1.38)=>{
      const cpuStart=performance.now()
      s.select(g.car.data.slot??g.car.data.id)
      s.weather=g.rig.weather
      s.reset(d);s.l=l;s.lamps=tunnelShade(d)
      g.rig.style=style;g.camIndex=view
      this.hud.updatePrefs({...this.prefs,camera:view})
      g.force=true
      g.draw(s,0,orb)
      g.draw(s,0,orb)
      for(let i=1;i<Math.min(8,Number(params.get('samples')));i++)g.refine(s,i)
      this.hud.nextMap=0
      if(!this.hud.root.hidden)this.hud.update(s,performance.now(),0)
      this.inspector?.refresh(performance.now()-cpuStart)
    }
    window.show()
  }
  save(){
    if(!staging)try{localStorage.setItem(saveKey,JSON.stringify({...this.prefs,displayVersion:1,vehicle:garage[this.prefs.car].id}))}catch{}
  }
  invalidate(){this.dirty=true}
  clearInput(){this.pacer.reset();this.renderPose.reset();this.display.reset();this.input.clear();this.state.request=0;this.step=0;this.last=0;this.resetStats()}
  resetStats(){this.stats={start:0,count:0,steady:0,seconds:0,fast:0,lag:0}}
  restart(distance=this.state.courier?.route.start??this.state.sprint?.route.start??0,mode=this.state.mode){
    this.state.difficulty=this.prefs.difficulty
    this.state.reset(distance,mode)
    this.journey.begin(this.state)
    this.trial.start(this.state)
    this.sectors.result=null
    this.record=false
    this.game.crashes.reset()
    this.hud.peer('')
    this.hud.expire(Infinity)
    this.game.trails.reset()
    this.game.leaves.reset()
    this.game.cockpit.repair?.()
    this.game.force=true
    this.hud.nextMap=0
    this.audio.bird=3
    this.menu.close()
    this.applyPrefs()
  }
  async select(id){
    if(id===this.state.vehicleId||(this.state.competing||this.state.racing||this.state.courier||this.state.sprint)&&this.state.started)return
    await this.game.changeCar(id,this.prefs.paints[id])
    this.state.select(id)
    this.prefs.car=id
    this.applyDesign()
    this.save()
    this.invalidate()
  }
  applyDesign(){
    const id=this.state.vehicleId
    this.game.car.setPaint(this.prefs.paints[id])
    this.state.railPaint=paint(this.prefs.paints[id]).toArray()
    this.game.car.setDesign(this.prefs.designs[id])
    const {province,frontPlate}=this.prefs
    this.game.car.setPlate(province,frontPlate)
    this.game.reflector.setPlate(province,false)
  }
  setPaint(){
    this.applyDesign()
    this.save()
    this.invalidate()
  }
  quality(){
    const g=this.game,q=this.prefs.quality
    const rate=frameRates[this.prefs.frameLimit]||this.display.rate
    const minimum=this.prefs.minHeight
    if(!this.plan||q!==this.plan.profile||rate!==this.plan.rate||minimum!==this.plan.minimum){
      g.images?.select(q)
      this.plan=resolutionPlan(profiles[q],g.canvas.clientWidth,g.canvas.clientHeight,devicePixelRatio,rate,
        minimum,renderPixelCap(profiles[q],g.handheld))
      Object.assign(this.plan,{profile:q,rate,minimum})
      this.autoScale=this.plan.initial
      this.cooldown=0
    }
    const {view,scale,mirrorScale,driving}=pixelBudget(q,this.autoScale,this.still,this.prefs.dynamic)
    if(g.view!==view||g.scale!==scale||g.mirrorScale!==mirrorScale||g.adaptive!==driving){
      this.workTimer?.reset()
      g.setFidelity(view,scale,mirrorScale,driving)
    }
  }
  applyPrefs(){
    const p=this.prefs,g=this.game,s=this.state
    const light=s.pair&&(s.pair.party?this.party:this.duo).setup||p
    const style=['journey','afternoon','sunset','night'][light.sky]
    if(g.rig.style!==style||g.rig.weather!==light.weather)g.force=true
    s.weather=g.rig.weather=light.weather
    s.season=g.rig.season=s.pair?0:(p.season||0)
    climate(s,light.weather,s.d)
    g.rig.style=style
    g.camIndex=p.camera;g.motion=p.motion
    g.highBeams=p.highBeams
    g.boostFov=p.motion&&!this.reducedMotion.matches
    g.chaseOffset=[0,1.12,-.56][p.chase]
    if(s.pair||!p.cinematic||this.reducedMotion.matches)s.incident=null
    g.cockpit.imperial=!!p.imperial
    g.cockpit.hands=p.hands
    this.quality()
    s.assist=p.assist?'sport':'tour'
    s.manual=p.gearbox===1
    s.tapNitro=p.nitroMode===1
    s.goalsEnabled=!!p.goals
    if(!s.manual)s.request=0
    if(!s.competing)s.difficulty=p.difficulty
    s.trafficEnabled=p.traffic&&!s.racing&&!s.competing&&!s.courier&&!s.sprint&&!s.pair
    s.updateTraffic(0)
    this.trial.show(s,p.rival)
    this.audio.apply()
    this.hud.updatePrefs(p)
    this.hud.nextMap=0
    this.save()
    this.invalidate()
  }
  async fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{this.hud.toast('Fullscreen is unavailable in this browser')}
    this.invalidate()
  }
  async photo(){
    if(this.saving||this.lost||this.menu.page!=='photo')return
    const {state:s,game:g}=this
    const orbit=this.menu.orbit
    const button=this.menu.root.querySelector('[data-action="download"]')
    const label=button?.innerHTML
    const name=sections[Math.min(5,s.sector)].name
    const pixels=matchMedia('(pointer:coarse)').matches?2073600:3686400
    this.saving=true
    if(button){button.disabled=true;button.textContent='Exposing…'}
    try{
      g.resize(pixels)
      g.draw(s,s.time,{...orbit},true)
      // One GPU submission per refresh keeps large captures responsive.
      for(let i=1;i<stillSamples(orbit,true);i++){
        await new Promise(resolve=>requestAnimationFrame(resolve))
        if(this.lost||this.menu.page!=='photo'||this.menu.orbit!==orbit||g.force)return
        g.refine(s,i)
      }
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
      if(!blob)throw new Error('Empty image')
      const a=document.createElement('a')
      a.href=URL.createObjectURL(blob)
      a.download='Canadian Rocky Racer - '+name+' - '+Date.now()+'.png'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),3000)
    }catch(error){
      console.warn('Photo unavailable',error)
      this.hud.toast('Could not save this photo')
    }finally{
      if(button){button.disabled=false;button.innerHTML=label}
      this.saving=false
      if(!this.lost)g.resize()
      this.invalidate()
    }
  }
  action(name){
    if(!this.ready||this.menu.page)return
    const s=this.state,p=this.prefs
    if(name==='pause'||name==='photo'){
      this.audio.cue('confirm')
      this.menu.show(name)
    }
    if(name==='party'&&this.party.online&&(s.mode==='drive'||s.pair?.party))this.menu.show('party')
    if(name==='couriers'&&canada&&s.mode==='drive')this.menu.show('couriers')
    if(name==='sprints'&&canada&&s.mode==='drive')this.menu.show('sprints')
    if(name==='sound'){
      p.muted=!p.muted
      this.applyPrefs()
      this.audio.cue('tap')
    }
    if(name==='hud'){
      this.hideHud=!this.hideHud
      this.hud.root.hidden=this.hideHud
      this.hud.nextMap=0
    }
    if(name==='leftSignal'||name==='rightSignal'){
      s.indicate(name==='leftSignal'?-1:1)
      this.invalidate()
    }
    if(name==='garage'&&!s.pair){
      if(s.mode==='drive'||!s.started)this.menu.show('garage',s.vehicleId)
      else this.hud.toast('Finish this event to change cars')
    }
    if(name==='beams'){
      this.game.highBeams=p.highBeams=!p.highBeams
      this.save()
      this.hud.toast(p.highBeams?'High beams on':'Automatic headlights',1.4)
    }
    if(name==='handling'){
      p.assist=1-p.assist
      this.applyPrefs()
      this.hud.toast(p.assist?'Sport handling':'Tour handling',1.3)
    }
    if(name==='recover')s.recover()
    if(name==='upshift'||name==='downshift')s.paddle(name==='upshift'?1:-1)
    if(name==='pilot'){
      if(s.pair?.racing)this.hud.toast('Cruise is off during online races')
      else if(s.courier)this.hud.toast('Cruise is off during deliveries')
      else if(s.sprint)this.hud.toast('Cruise is off during sprints')
      else if(s.competing)this.hud.toast('Cruise is off during races')
      else if(s.racing)this.hud.toast('Cruise is off during time trials')
      else s.toggleCruise()
    }
    if(name==='camera'){
      if(s.wrecked&&s.incident){s.incident=null;this.invalidate();return}
      p.camera=(p.camera+1)%5
      this.applyPrefs()
    }
    if(name==='next'){
      p.muted=false
      if(!p.music)p.music=.38
      this.audio.switchTrack((p.track+1)%tracks.length)
      this.applyPrefs()
    }
    if(name==='full')this.fullscreen()
    this.invalidate()
  }
  event(type,data){
    const {state:s,hud,game:g}=this
    this.audio.cue(type,data)
    if(type==='pickup'){
      this.audio.cue('confirm')
      hud.toast('Loaded'+(data.bonus?'   −2 s':'')+(data.gain>.009?'   +'+Math.round(100*data.gain)+'% nitro':''),1.55)
    }
    if(type==='goal'){
      const bonus=Math.round(data.gain*100)
      hud.toast('Goal '+data.round+' complete'+(bonus?'   +'+bonus+'% nitro':''),1.9)
    }
    if(type==='speedCheck'){
      const bonus=Math.round(data.gain*100)
      const status=data.ok?(data.speed===data.goal?'Perfect speed':'On target')+(data.streak>1?' ×'+data.streak:''):
        (data.speed>data.goal?'Over by ':'Under by ')+Math.abs(data.speed-data.goal)+' km/h'
      hud.toast(status+(bonus?'   +'+bonus+'% nitro':''),1.85)
    }
    if(type==='gate'){
      const label=data.miss?'Gate missed':data.slow?'Below target':data.perfect?'Perfect':'Clean gate'
      const value=data.penalty?'+'+data.penalty+' s':(data.combo>1?'×'+data.combo+'   ':'')+(data.reward?'−'+data.reward.toFixed(2)+' s':'')
      hud.toast(label+'   '+value+(data.fill>.009?'   +'+Math.round(data.fill*100)+'% N₂O':''),1.38)
    }
    if(type==='draftPass'){
      const gain=Math.round(data.gain*100)
      hud.toast('Slingshot pass'+(gain?'   +'+gain+'% nitro':'   Nitro full'),2.15)
    }
    if(type==='overtake'){
      const streak=data>1?'Clean passes   ×'+data:'Clean pass'
      const label=data<3?'Clean passes   '+data+' / 3':data===3?'Three clean passes!':streak
      hud.toast(canada?label:streak,2.1)
    }
    if(type==='blowout')this.input.feedback.blowout()
    if(type==='impact'){
      hud.expire(Infinity)
      if(data.critical)s.incident=captureImpact(s,data,!s.pair&&this.prefs.cinematic&&!this.reducedMotion.matches)
      this.input.feedback.impact(data)
      g.crashes.impact(data)
      g.cockpit.impact?.(data)
      if(data.penalty>0)hud.toast('Impact   +'+data.penalty+' s',1.45)
    }
    if(type==='recover'){
      this.hud.nextMap=0
      this.renderPose.reset()
      this.input.feedback.stop()
      g.crashes.reset(s)
      g.trails.reset()
      g.leaves.reset()
      g.cockpit.repair?.()
      g.force=true
      hud.toast(data?.penalty?'Car repaired   +'+data.penalty+' s':'Car repaired',1.55)
    }
    if(type==='shiftLimit')hud.toast('Too fast for that gear',1.18)
    if(type==='pilot')this.audio.cue(data?'confirm':'back')
    if(type==='split')hud.toast(this.sectors.notice(s,this.trial,this.prefs.rival,this.prefs.imperial),3)
    if(type==='finish'){
      if(s.pair){this.menu.show(s.pair.party?'party':'duoFinish');return}
      if(s.courier||s.sprint){
        this.record=(s.courier?this.couriers:this.sprints).finish(s)
        this.menu.show('finish')
        return
      }
      if(s.racing&&s.valid&&(!this.prefs.best||s.timing<this.prefs.best)){
        this.record=true;this.prefs.best=s.timing;this.save()
      }
      this.journey.finish(s)
      this.sectors.finish(s,this.trial,this.prefs.rival)
      this.trial.finish(s,this.record,!staging)
      this.menu.show('finish')
    }
  }
  measure(now,dt){
    const f=this.stats
    const target=frameRates[this.prefs.frameLimit]||this.display.rate
    if(!f.start){f.start=now;return}
    f.count++
    // Include every interval in displayed FPS. Use only normal frame
    // intervals to decide whether fewer shaded pixels would actually help.
    if(dt>0&&dt<.157){
      f.steady++;f.seconds+=dt
      if(dt*target>1.32)f.lag++
      if(dt*target<1.08)f.fast++
    }
    const elapsed=now-f.start
    if(elapsed<1160)return
    this.fps=1000*f.count/elapsed
    if(this.prefs.dynamic&&now>this.cooldown&&f.seconds>.59){
      const next=nextScale(this.autoScale,this.plan,f,target,this.workTimer.cost())
      if(next!==this.autoScale){
        this.cooldown=now+(next>this.autoScale?3390:1060)
        this.autoScale=next
        this.quality()
      }
    }
    this.resetStats()
  }
  frame(now){
    requestAnimationFrame(this.frame)
    if(document.hidden||this.lost||this.saving)return
    const s=this.state,g=this.game
    const seconds=this.last?(now-this.last)*.001:0
    this.last=now
    if(this.display.observe(seconds*1000,this.still)&&this.prefs.frameLimit===monitorMode){
      this.quality()
      this.resetStats()
    }
    const input=this.input.read()
    this.hud.pad=this.input.controller
    const session=s.pair?.party?this.party:this.duo
    if(s.pair)session.tickGate()
    if(g.look.update(input,seconds,!!this.menu.page,this.reducedMotion.matches))this.invalidate()
    const parked=!s.pair&&!s.time&&!s.started&&!s.autopilot&&s.rain<.01&&!(s.snow>.01)&&
      !s.indicator&&!input.brake&&!input.hand&&!input.nitro&&!input.throttle&&!input.turn
    const still=this.inspector?.open||!!this.menu.page||parked||session.locked
    if(this.still!==still){
      this.still=still
      this.dirty=true
      this.fps=0
      this.resetStats()
      this.quality()
    }
    if(!still){
      this.step+=clamp(seconds,0,.1)
      while(this.step>=TICK&&!s.finished){
        const budget=TICK/impactRate(s)
        if(this.step<budget)break
        this.step-=budget
        this.renderPose.capture()
        s.tick(input)
        this.input.feedback.sample(s,TICK)
        if(s.racing)this.trial.tick(s)
        if(s.wrecked&&s.wreckTime>wreckDuration)s.recover()
      }
      this.journey.checkpoint(s)
      this.input.feedback.flush(now)
      if(s.racing&&!s.finished)this.trial.show(s,this.prefs.rival)
      const active=!!s.pair||s.wrecked||s.autopilot||Math.abs(s.vel)>.12||s.idle<1.6||(s.racing||s.competing||s.courier||s.sprint)&&s.started
      if(!active&&!this.dirty&&now-this.lastDraw<65)return
      if(!this.pacer.present(now,frameRates[this.prefs.frameLimit],this.dirty||s.finished))return
      if(active)this.measure(now,(now-this.lastDraw)*.001)
      else{this.fps=0;this.resetStats()}
      this.audio.update(s)
      if(!this.hud.root.hidden){
        if(s.pair&&now>=this.hud.nextMap)this.hud.peer(session.status())
        this.hud.update(s,now,this.fps)
      }
    }else{
      if(!this.menu.page&&this.dirty){
        this.audio.update(s)
        if(!this.hud.root.hidden)this.hud.update(s,now,0)
      }
      this.hud.expire(now)
      if(!this.dirty){
        if(this.samples<stillSamples(this.menu.page==='photo'?this.menu.orbit:null))g.refine(s,this.samples++)
        return
      }
    }
    this.lastDraw=now
    this.dirty=false
    this.samples=1
    const measure=!still&&this.prefs.dynamic&&this.workTimer.begin()
    const drawStart=performance.now()
    const pose=still?s:this.renderPose.sample(this.step*impactRate(s)/TICK)
    try{g.draw(pose,pose.time,this.menu.page?this.menu.orbit:null,still)}
    finally{if(measure)this.workTimer.end();this.inspector?.refresh(performance.now()-drawStart)}
    if(s.pair?.party&&!this.menu.page)this.party.project(g,s)
  }
}

async function start(){
  const release=showPlates(loader)
  try{const app=new Strada();await app.prepare()}finally{release()}
}
export function launch(){return start().catch(fatal)}
