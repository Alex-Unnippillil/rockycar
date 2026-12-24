import {passSeconds} from './world/canada/slipstream.js'
import {eligible,matches,tolerance} from './world/canada/radar.js'
import {canada} from './world/world-registry.js'
import {icon} from './icons.js'
import {halfBay} from './courier.js'
import {tireMessage} from './casing.js'
import {touchLayout,setTouch} from './touch.js'
import {Chart} from './chart.js'
import {timeToRepair} from './incident.js'
import {clamp,sections,stageAt,STAGE,LENGTH,finishName,timeStr} from './route.js'
import {outlinedSpeed,dial,startAngle,sweep} from './instruments.js'
import {compass} from './navigation.js'
export {dial}
const $=id=>document.getElementById(id)
const text=(el,v)=>{if(el.textContent!==v)el.textContent=v}
const attribute=(el,key,v)=>{if(el.getAttribute(key)!==v)el.setAttribute(key,v)}

export function lengthLabel(m,imperial=false){
  const n=Math.max(0,m)
  const long=n*(imperial?1/1609.344:.001)
  if(long<.1)return imperial?Math.ceil(n*3.28084)+' ft':Math.ceil(n)+' m'
  return long.toFixed(1)+(imperial?' mi':' km')
}
const waypoint=`<svg viewBox="0 0 24 24" fill="none" class="waypoint" aria-hidden="true">
  <path d="M12 1.65 22.35 12 12 22.35 1.65 12Z" stroke="currentColor" stroke-width="2.35"/>
  <path d="M12 8.95 15.05 12 12 15.05 8.95 12Z" fill="currentColor"/>
</svg>`

// Picture the car looking forward. Keep an individual marker even if two
// tires fail at once and the text has switched to a count.
function axleDiagram(mask,ruptured){
  let wheels=''
  for(let i=0;i<4;i++){
    const ink=ruptured&(1<<i)?'#ff6246':mask&(1<<i)?'#ffc552':'#b0bdc0'
    wheels+='<rect x="'+(i%2?17.1:.9)+'" y="'+(i<2?3.5:18.5)+'" width="4" height="8" rx="1.25" fill="'+ink+'"/>'
  }
  return '<svg class="axle" viewBox="0 0 22 30" aria-hidden="true"><path fill="none" stroke="#dce8e7" stroke-width="1.2" stroke-linejoin="round" d="M7 25.5V6Q7 2 11 2T15 6V25.5Q15 28 11 28T7 25.5ZM7.3 10H15M7.3 21H15"/>'+wheels+'</svg>'
}

export class HUD{
  constructor(onAction){
    const hud=this.root=$('hud')
    hud.innerHTML=`
      <div class="objective">
        <aside id="standing" hidden><span>Position</span><div><strong id="rank">6</strong><small id="field">/ 6</small></div></aside>
        <div class="routeUnit">
          <div class="objectiveTitle"><span id="stage" aria-label="Stage"></span><span id="place"></span><span class="trackRule"><i id="progress"></i></span></div>
          <div class="nextLeg">`+waypoint+`<span id="next"></span><span id="remain">4.0 km</span></div>
          <div class="quickPlay"><button id="quickSprint" data-do="sprints" hidden>`+icon('flag',16)+`Alpine sprints<kbd>T</kbd></button>
          <button id="quickCourier" data-do="couriers" hidden>`+icon('parcel',16)+`Courier<kbd>K</kbd></button>
          <button id="quickOnline" data-do="party" hidden>`+icon('duo',16)+`Online<kbd>O</kbd></button></div>
          <div id="roadGoal" hidden></div>
          <div id="draft" hidden><span id="draftHint"></span><i></i></div>
          <div id="partner"  hidden></div>
          <div class="now" id="now" role="status"></div>
        </div>
      </div>
      <div class="corner">
        <aside id="timer" hidden>
          <span id="discipline">Time trial</span><strong id="chrono">00:00.000</strong>
          <small id="rival"></small><small id="penalty"></small>
        </aside>
        <div class="quick">
          <button class="tapCamera" data-hold="back" aria-label="Hold for rear view">`+icon('rear',18)+`</button>
          <button class="tapCamera" data-do="camera" aria-label="Change camera">`+icon('view',18)+`</button>
          <button data-do="sound" id="sound" aria-label="Toggle audio" title="Toggle audio · M"></button>
          <button data-do="pause" aria-label="Pause" title="Pause · Escape">`+icon('pause',18)+`</button>
        </div>
        <div id="fps" hidden></div>
      </div>
      <div class="navigator"><canvas id="map" width="448" height="448" aria-label="Route ahead"></canvas></div>
      <div class="instruments">
        `+dial()+`
        <div class="blinkers" aria-hidden="true"><i></i><i></i></div>
        <span id="gear">1</span>
        <span id="speed">0</span>
        <svg id="speedFace" viewBox="-78 -36 156 72" fill="none" stroke="currentColor" stroke-width="6.2" stroke-linecap="butt" stroke-linejoin="round" aria-hidden="true"></svg>
        <span id="units">km/h</span>
        <span id="vehicleName"></span>
        <div class="assists"><span id="abs">ABS</span><span id="driveMode">Tour</span><span id="tcs">TCS</span></div>
      </div>
      <div id="nitroMeter" aria-label="Nitro">
        <div><svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1h6L9 7h4l-10 9 3-7H2Z"/></svg>
        <b id="boostState">Nitro</b><kbd id="nitroKey">Shift</kbd><span id="charge"></span></div>
        <div class="reservoir"><i></i></div>
      </div>
      <strong id="duoCount"  hidden aria-live="polite"></strong>
      <button class="signal" id="signal" aria-live="polite" data-do="recover" hidden disabled></button>
      `+touchLayout()
    this.chart=new Chart()
    this.drawMap=compass($('map'),this.chart)
    this.redline=7850
    this.showTime=0;this.nextMap=0
    this.announce=''
    this.isTouch=matchMedia('(pointer:coarse)')
    this.wideCabin=matchMedia('(min-aspect-ratio:4/3)')
    this.mapFrame=hud.querySelector('.navigator')
    hud.querySelectorAll('button[data-do]').forEach(b=>b.onclick=()=>{onAction(b.dataset.do);b.blur()})
  }
  updatePrefs(p){
    $('sound').innerHTML=icon(p.muted?'muted':'volume',20)
    $('sound').setAttribute('aria-pressed',String(!p.muted))
    $('units').textContent=p.imperial?'mph':'km/h'
    $('fps').hidden=!p.fps
    $('paddles').hidden=!p.gearbox
    setTouch(this.root,p)
    this.tap=p.nitroMode===1
    this.imperial=p.imperial
    this.compact=p.layout===1
    this.root.classList.toggle('compact',this.compact)
    this.root.querySelector('.instruments').hidden=p.camera===4
    this.dialVisible=p.camera!==4
    this.nextMap=0
  }
  peer(value){
    const partner=$('partner')
    text(partner,value)
    partner.hidden=!value
    if(!value)$('duoCount').hidden=true
  }
  toast(value,seconds=2){
    text($('now'),value)
    $('now').classList.add('in')
    this.showTime=performance.now()+seconds*1000
  }
  expire(now){
    if(this.showTime&&now>this.showTime){$('now').classList.remove('in');this.showTime=0}
  }
  update(s,now,fps){
    const section=stageAt(s.d)
    const run=s.sprint,job=s.courier
    const dest=job?.next??run?.route.end??Math.min(LENGTH,(section+1)*STAGE)
    const v=s.kmh*(this.imperial?.621371:1)
    const racing=s.competing&&s.race
    const quick=canada&&!s.started&&s.mode==='drive'&&!s.autopilot&&!this.compact
    if($('quickOnline').hidden===!!(quick&&this.online))$('quickOnline').hidden=!(quick&&this.online)
    if($('quickCourier').hidden===quick)$('quickCourier').hidden=!quick
    if($('quickSprint').hidden===quick)$('quickSprint').hidden=!quick
    if(this.current!==section||this.mode!==s.mode||this.run!==run||this.job!==job){
      this.job=job
      this.root.classList.toggle('courier',!!job)
      this.run=run
      this.root.classList.toggle('sprinting',!!run)
      this.current=section;this.mode=s.mode
      text($('stage'),String(section+1).padStart(2,'0'))
      text($('place'),job?job.route.name:run?run.route.name:sections[section].name)
      text($('next'),sections[section+1]?.name||finishName)
      $('timer').hidden=!(s.racing||racing||run||job)
      $('standing').hidden=!racing
      text($('discipline'),job?'Courier':run?'Sprint':racing?'Road race':'Time trial')
      this.root.classList.toggle('inEvent',!!(racing||s.racing||run||job))
      this.nextMap=0
    }
    this.root.classList.toggle('rolling',s.started)
    this.expire(now)
    const n=s.nitro
    if(n){
      const percent=Math.round(100*n.charge)
      if(this.percent!==percent){
        this.percent=percent
        this.root.style.setProperty('--charge',percent+'%')
        text($('charge'),percent+'%')
        text($('reserve'),percent+'%')
      }
      this.root.classList.toggle('boosting',n.active)
      text($('boostState'),n.active?'Boost':n.empty?'Release':n.latched?'Armed':n.cooldown>0?'Cooling':percent<100?'Refill':'Nitro')
      text($('nitroKey'),(this.tap?'Tap ':'')+(this.pad?'B':'Shift'))
    }
    if(now>=this.nextMap){
      const goal=s.goals,show=!!goal&&s.mode==='drive'&&s.goalsEnabled&&s.started&&!s.wrecked&&!s.autopilot&&!this.compact
      $('roadGoal').hidden=!show
      const wake=s.draft,meter=$('draft')
      meter.hidden=!(show&&wake&&wake.progress>.025)
      if(!meter.hidden){
        const ready=wake.remaining>0
        meter.classList.toggle('ready',ready)
        meter.style.setProperty('--tow',String(ready?wake.remaining/passSeconds:wake.progress))
        text($('draftHint'),ready?
          (wake.alongside?'Clear the car':'Pass for extra nitro')+' · '+wake.remaining.toFixed(1)+' s':
          'Slipstream · '+Math.round(wake.progress*100)+'%')
      }
      const check=s.speedChecks?.site
      const target=show&&check&&eligible(s)&&check.d-s.d<=220&&check.d>=s.d
      const line=$('roadGoal')
      line.classList.toggle('onTarget',!!target&&matches(check,s.kmh))
      if(target){
        const range=this.imperial?Math.ceil((check.d-s.d)*3.28084)+' ft':Math.ceil(check.d-s.d)+' m'
        const speed=this.imperial?Math.round(check.target*.621371)+' mph':check.target+' ±'+tolerance+' km/h'
        text(line,'Match '+speed+' · '+range)
      }else if(show){
        const rem=Math.max(0,goal.target-goal.progress)
        const task=goal.kind===0?'Stay clean · '+lengthLabel(rem,this.imperial):
          goal.kind===1?'Hold '+(this.imperial?'68 mph':'110 km/h')+' · '+rem.toFixed(1)+' s':'Make a clean pass'
        text($('roadGoal'),'Goal '+(goal.round+1)+'  ·  '+task)
      }
      // The Aster and Kairo show the route on their passenger-side
      // display. Keep the HUD map on the classic car and on narrow views
      // where the in-dash display is outside the camera's field of view.
      const onDash=!this.dialVisible&&s.carId!==2&&this.wideCabin.matches
      if(this.mapFrame.hidden!==onDash)this.mapFrame.hidden=onDash
      if(!this.compact&&!onDash)this.drawMap(s,dest)
      this.nextMap=now+48
      const next=run?.next
      if(run){
        const target=next?.speed?' ≥ '+Math.round(next.speed*(this.imperial?.621371:1))+(this.imperial?' mph':' km/h'):''
        text($('next'),next?(next.l<-.5?'Left':next.l>.5?'Right':'Center')+target:'Finish')
        this.root.classList.toggle('speedGate',!!target)
      }
      if(job)text($('next'),job.target)
      text($('remain'),lengthLabel(job?Math.abs(dest-s.d):(next?.d??dest)-s.d,this.imperial))
      $('progress').style.transform='scaleX('+clamp(job?(s.d-job.route.start)/(job.route.end-job.route.start):run?(s.d-run.route.start)/(dest-run.route.start):(s.d-section*STAGE)/STAGE,.01,1)+')'
      if(!$('fps').hidden)text($('fps'),fps>0?Math.round(fps)+' FPS':'— FPS')
    }
    if(job){
      const cue=job.cue(s)
      this.root.classList.toggle('loaded',!!job.stops.length)
      this.root.classList.toggle('braking',cue==='Brake now'||cue==='Reverse')
      text($('chrono'),timeStr(job.result(s)))
      text($('rival'),(job.stops.length?'2':'1')+' / 2   '+cue)
      $('rival').classList.toggle('ahead',job.dwell>0)
      text($('penalty'),s.penalty?'+'+s.penalty+' s':'')
    }else if(run){
      text($('chrono'),timeStr(run.result(s)))
      text($('rival'),run.hits+' / '+run.route.gates.length+' gates'+(run.combo>1?'   ×'+run.combo:''))
      $('rival').classList.toggle('ahead',run.combo>1)
      text($('penalty'),s.penalty?'+'+s.penalty+' s':'')
    }else if(racing){
      text($('chrono'),timeStr(s.timing))
      const first=racing.place===1,gap=first?racing.behind:racing.ahead
      text($('rank'),String(racing.place))
      text($('field'),'/ '+racing.total)
      $('rival').classList.toggle('ahead',first)
      text($('rival'),s.started&&gap!=null?(first?'Lead  ':'Next  ')+lengthLabel(gap,this.imperial):'')
      text($('penalty'),'')
    }else if(s.racing){
      text($('chrono'),timeStr(s.timing))
      const target=s.rival,delta=target?.delta??0
      const lead=delta<-.0049
      $('rival').classList.toggle('ahead',lead)
      text($('rival'),target?target.label+'   '+(s.started?(lead?'−':'+')+Math.abs(delta).toFixed(2):timeStr(target.target)):'')
      text($('penalty'),s.penalty?'+'+s.penalty+' s':'')
    }
    if(this.redline!==s.maxRPM){
      this.redline=s.maxRPM
      this.root.querySelector('.rpm').outerHTML=dial(s.maxRPM)
    }
    if(this.dialVisible){
      text($('vehicleName'),s.car.name)
      attribute(this.root,'data-indicator',String(s.signalPhase||0))
      const rpm=clamp(s.rpm/(1000*Math.ceil(s.maxRPM/1000)),0,1)
      if(!this.compact){
        attribute($('needle'),'transform','rotate('+(startAngle+sweep*rpm).toFixed(3)+' 132 132)')
        attribute($('rpmPath'),'stroke-dasharray',(rpm*100).toFixed(4)+' 100')
        $('rpmPath').classList.toggle('atLimit',s.rpm>.89*s.maxRPM)
      }
      const n=Math.round(v)
      if(n!==this.lastSpeed){
        this.lastSpeed=n
        text($('speed'),String(n))
        $('speedFace').innerHTML=outlinedSpeed(n)
      }
      const manual=s.manual&&!s.autopilot&&s.gear>0
      text($('gear'),s.gear<0?'R':manual?'M'+s.gear:String(s.gear))
      $('gear').classList.toggle('sequential',manual)
      $('gear').classList.toggle('shiftReady',manual&&s.rpm>s.maxRPM*.92)
      text($('driveMode'),s.autopilot?'Cruise':s.assist)
      $('tcs').classList.toggle('active',s.tcs>.14)
      $('abs').classList.toggle('active',s.abs>.14)
    }
    const fade=Math.max(s.ride?.frontFade??0,s.ride?.rearFade??0)
    this.hot=fade>(this.hot?.054:.124)
    const tire=tireMessage(s)
    const mechanical=!!(tire||s.engineDamage>.27||s.tireDamage?.some(w=>w>.38))
    const touch=this.isTouch.matches
    const missed=job&&s.d-job.next>halfBay&&!s.wrecked&&!tire&&!mechanical
    const repair=!!(missed||s.wrecked||tire||mechanical&&!this.hot)
    const note=s.wrecked?'Recovering in '+Math.max(1,Math.ceil(timeToRepair(s)))+' s':
      missed?'Stop behind you':tire||(this.hot?'Brake temperature high':mechanical?(s.engineDamage>.27?'Engine damage':'Wheel damage'):'')
    let mask=s.ride?.burstMask||0
    if(note)for(let i=0;i<4;i++)if(s.tireDamage?.[i]>.38||s.ride?.wheels[i]?.pressure<.81)mask|=1<<i
    const burst=s.ride?.burstMask||0
    const key=note?note+','+mask+','+burst+','+touch:''
    if(key!==this.announce){
      this.announce=key
      const el=$('signal')
      el.hidden=!note
      el.disabled=!repair
      if(!note){el.textContent='';el.removeAttribute('aria-label');return}
      // Only fixed HUD copy and locally computed numerical values are drawn.
      const mark=missed?icon('restart',22):mask?axleDiagram(mask,burst):icon(this.hot&&!repair?'brake':'car',22)
      const hint=missed?(touch?'Tap to return +3 s':'R to return +3 s'):touch?'Tap to repair':'Press R to repair'
      el.setAttribute('aria-label',note+(repair?'. '+hint:''))
      el.classList.toggle('severe',!!burst||s.wrecked)
      el.innerHTML=mark+'<span><b>'+note+'</b>'+(repair?'<small>'+hint+'</small>':'')+'</span>'
    }
  }
}
