// Interpolate the last two 120 Hz poses for the display. Physics, contacts,
// sector clocks and replays always read the authoritative state.
const fields=['time','d','l','vel','pitch','roll','heave','steer','camYaw','camRoll','shake']
const angles=['yaw','frontWheel','rearWheel']
const blend=(a,b,t)=>a+(b-a)*t
function rotation(a,b,t){
  const delta=b-a
  return a+t*(Math.abs(delta)>Math.PI?delta-Math.sign(delta)*2*Math.PI:delta)
}
export class RenderPose {
  constructor(state){
    this.state=state
    this.pose=Object.create(state)
    this.old={}
    this.traffic=new WeakMap()
    this.reset()
  }
  reset(){this.valid=false}
  capture(){
    const s=this.state,p=this.old
    for(const key of fields)p[key]=s[key]
    for(const key of angles)p[key]=s[key]
    for(const car of s.nearby){
      let v=this.traffic.get(car)
      if(!v)this.traffic.set(car,v={})
      v.d=car.d;v.l=car.l;v.yaw=car.yaw;v.time=s.time
    }
    this.valid=true
  }
  sample(t){
    const s=this.state,p=this.old,out=this.pose
    if(!this.valid||s.finished||s.wrecked||Math.abs(s.d-p.d)>2||s.time<=p.time)return s
    t=Math.min(1,Math.max(0,t))
    for(const key of fields)out[key]=blend(p[key],s[key],t)
    for(const key of angles)out[key]=rotation(p[key],s[key],t)
    out.wheel=out.rearWheel
    for(const car of s.nearby){
      const v=this.traffic.get(car)
      if(!v||v.time!==p.time||Math.abs(car.d-v.d)>2)continue
      v.x=blend(v.l,car.l,t)
      v.station=blend(v.d,car.d,t)
      v.angle=rotation(v.yaw,car.yaw,t)
      v.frame=out.time
    }
    out.visualTraffic=this.traffic
    return out
  }
}
