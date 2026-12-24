// The player can pick up a wake on the approach and carry it out of the
// lane. Timing uses physics ticks so the window is the same at any refresh.
export const draftSeconds=1.1,passSeconds=6,clearance=7.5,passCharge=.12
export class Slipstream {
  constructor(){this.clear()}
  clear(){
    this.leader=null
    this.strength=this.progress=this.remaining=0
    this.alongside=false
  }
  crossed(car){
    // Called once, from the existing clean pass detector at the axles.
    if(this.remaining>0&&this.leader===car)this.alongside=true
  }
  advance(s,input,dt){
    if(!s.started||s.mode!=='drive'||s.wrecked||s.finished||s.pair||!s.trafficEnabled||
       !s.goalsEnabled||s.autopilot||s.hitTimer>0||s.gear<0||s.vel<14||
       input.brake>.15||input.hand>.1||Math.abs(s.yaw)>.38)return this.clear()
    if(this.leader&&(!this.leader.active||this.leader.wrecked||this.leader.sign!==1||
        this.leader.speed<9||Math.abs(s.d-this.leader.d)>57))this.clear()
    if(this.remaining>0){
      this.remaining=Math.max(0,this.remaining-dt)
      if(!this.remaining)return this.clear()
      if(this.alongside&&s.d-this.leader.d>=clearance){
        const gain=s.nitro.add(passCharge)
        this.clear()
        s.event('draftPass',{gain})
        return
      }
    }
    // Never reward driving closer than the near cutoff or rapidly closing
    // on a slower car. Ignore opponents, oncoming traffic and stopped cars.
    let source=null,wake=0
    for(const t of s.nearby){
      if(!t.active||t.sign!==1||t.remote||t.wrecked||t.passed||t.speed<9)continue
      const gap=t.d-s.d
      if(gap<14||gap>=46||gap<(s.vel-t.speed)*1.25+5)continue
      const width=1.46-Math.abs(t.l-s.l)
      const factor=Math.min(1,(gap-14)/6,(46-gap)/13)*Math.min(1,width/.85)
      if(factor>wake){source=t;wake=factor}
    }
    // Only reduce drag while in the wake. Leaving the lane costs the
    // aerodynamic benefit immediately, but preserves a completed charge.
    this.strength=wake
    if(this.remaining>0)return
    if(!source){
      this.progress=Math.max(0,this.progress-1.8*dt)
      if(!this.progress)this.leader=null
      return
    }
    if(source!==this.leader){this.leader=source;this.progress=0}
    this.progress=Math.min(1,this.progress+wake*dt/draftSeconds)
    if(this.progress>=1-1e-8){
      this.progress=1
      this.remaining=passSeconds
    }
  }
}
