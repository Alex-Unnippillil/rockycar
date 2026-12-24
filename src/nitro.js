// All timers use simulated seconds. The reserve and button edge live outside
// resetChassis, so a repair or a paint change cannot mint a second tank.
export const burnTime=4, fillTime=12, delay=1.25
export class Nitro {
  constructor(){
    this.charge=1
    this.cooldown=this.power=0
    this.empty=this.latched=this.pressed=this.active=false
  }
  release(){
    this.active=this.latched=false
    this.power=0
  }
  add(fraction){
    const before=this.charge
    this.charge=Math.min(1,before+fraction)
    return this.charge-before
  }
  step(s,input,dt){
    const down=!!input.nitro
    if(!down)this.empty=false
    if(down&&!this.pressed&&s.tapNitro)this.latched=!this.latched
    this.pressed=down
    const cut=s.autopilot||s.wrecked||s.finished||s.gear<0||input.brake>.05||input.hand>.05
    if(cut||!s.tapNitro)this.latched=false
    if(this.latched&&!this.charge)this.latched=false
    const request=s.tapNitro?this.latched:down
    this.active=!!(request&&!cut&&!this.empty&&s.vel>5&&input.throttle>.15&&this.charge>0)
    if(this.active){
      this.charge=Math.max(0,this.charge-dt/burnTime)
      this.cooldown=delay
      if(this.charge<1e-7){
        this.charge=0
        this.empty=true
        this.latched=false
      }
    }else{
      const free=Math.max(0,dt-this.cooldown)
      this.cooldown=Math.max(0,this.cooldown-dt)
      if(free&&!s.wrecked)this.add(free/fillTime)
    }
    this.power=cut?0:this.power+((this.active?1:0)-this.power)*(1-Math.exp(-11*dt))
  }
}

// Free-drive objectives loop independently of the six timed stages. No
// deadlines or lost unlocks. Unavailable traffic is never a prerequisite.
export class RoadGoals {
  constructor(){
    this.round=0
    this.kind=0
    this.progress=0
    this.target=350
  }
  breakChain(){
    this.progress=0
  }
  pass(){if(this.kind===2)this.progress++}
  advance(s,before,dt){
    if(!s.goalsEnabled||s.mode!=='drive'||!s.started||s.autopilot||s.wrecked||s.hitTimer)return
    if(this.kind===2&&!s.trafficEnabled)this.next(s,0)
    if(this.kind===0)this.progress+=Math.max(0,s.d-before)
    if(this.kind===1)this.progress=s.kmh>=110?this.progress+dt:0
    if(this.progress+1e-8<this.target)return
    this.round++
    const gain=s.nitro.add(.35)
    this.next(s,(this.kind+1)%3)
    s.event('goal',{round:this.round,gain})
  }
  next(s,kind){
    this.kind=kind===2&&!s.trafficEnabled?0:kind
    this.progress=0
    const level=Math.min(3,Math.floor(this.round/3))
    this.target=[350+100*level,3+level,1][this.kind]
  }
}
