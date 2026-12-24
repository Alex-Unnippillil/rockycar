import {deliveries} from './world/canada/depots.js'

export const lane=2.1,halfBay=8,halfLane=1.65,serviceTime=.65
export class Courier {
  constructor(start){
    this.route=deliveries.find(r=>r.start===start)??deliveries[0]
    this.stops=[]
    this.dwell=this.bonus=0
    this.holdBrake=false
  }
  get next(){return this.stops.length?this.route.end:this.route.pickup}
  get target(){return this.stops.length?this.route.to:this.route.from}
  inBay(s){
    return Math.abs(this.next-s.d)<=halfBay&&Math.abs(lane-s.l)<=halfLane
  }
  result(s){return Math.max(0,s.timing-this.bonus)}
  cue(s){
    const distance=this.next-s.d
    if(distance< -halfBay)return 'Reverse'
    if(distance<=halfBay){
      if(!this.inBay(s))return s.l<lane?'Move right':'Move left'
      if(this.dwell)return (this.stops.length?'Unloading ':'Loading ')+Math.floor(100*this.dwell/serviceTime)+'%'
      return 'Stop in the box'
    }
    // Include reaction time and lower grip on snow or wet pavement.
    const speed=Math.max(0,s.vel)
    const decel=7.3*(s.traction??1)*(1-.14*s.wetness)
    return distance<speed*speed/(2*decel)+.48*speed+3?'Brake now':this.stops.length?'Deliver':'Pick up'
  }
  recover(d){
    this.dwell=0
    this.holdBrake=false
    return d>this.next+halfBay?this.next-32:d
  }
  advance(s,dt){
    if(s.brake<.125||s.throttle>.18)this.holdBrake=false
    if(!s.started||s.finished||s.wrecked||s.hitTimer||!this.inBay(s)||
       Math.hypot(s.vel,s.sideVel)>.55||Math.abs(s.yaw)>.55){
      this.dwell=0
      return
    }
    // Holding the service brake in the box must not engage reverse.
    if(s.brake>.47)this.holdBrake=true
    this.dwell+=dt
    if(this.dwell+1e-9<serviceTime)return
    const error=Math.abs(s.d-this.next)
    const bonus=error<=1.75&&Math.abs(lane-s.l)<=1.05?2:0
    this.stops.push({error:Math.hypot(error,lane-s.l),bonus})
    this.bonus+=bonus
    this.dwell=0
    if(this.stops.length===1){
      const gain=s.nitro.add(.5)
      s.event('pickup',{bonus,gain})
    }else{
      s.finished=true
      s.event('finish')
    }
  }
}
