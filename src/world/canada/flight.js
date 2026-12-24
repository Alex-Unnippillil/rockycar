import {RAIL,widening,smooth} from '../../route.js'

// Four staggered perches per colony, each centered on a steel post cap.
// The takeoff starts when the car reaches the verge, or earlier under
// high beams. Flight is a function of simulated time, including in Photo.
export const perches=[204,1200,2616,4876,9560,13468,15980,18424,22180]
export class VergeFlight{
  lastTime=-1
  lastD=-1000
  launch=Infinity
  site=null
  update(d,time,velocity,beams){
    let site=null
    for(const post of perches)if(d>post-250&&d<post+245){site=post;break}
    if(site!==this.site||time<this.lastTime||Math.abs(d-this.lastD)>45)this.launch=Infinity
    if(site!=null&&this.launch===Infinity){
      const reach=beams?86:Math.min(76,20+Math.abs(velocity)*1.22)
      const trigger=site-reach
      if(d>=trigger&&(beams||Math.abs(velocity)>2||d>site-9)){
        const dt=time-this.lastTime
        // Interpolate the crossing, but never rewind a light switch,
        // route jump or a camera cut into a previous drive.
        const cross=dt>0&&dt<.16&&this.lastD<trigger&&d>this.lastD&&this.site===site
        this.launch=cross?time-dt*(d-trigger)/(d-this.lastD):time
        if(d>site-8)this.launch-=2
      }
    }
    this.site=site;this.lastD=d;this.lastTime=time
    return site!=null&&time-this.launch<7
  }
  pose(i,time,out){
    const at=this.site+(i-1)*4
    const t=Math.max(0,time-this.launch-i*.082)
    const lift=smooth(0,.28,t),glide=smooth(.46,1.94,t)
    const speed=6.8+i*.71
    // Clear the outside lane vertically before banking over the road.
    const dx=Math.max(0,t-.83)
    out.d=at+speed*(t-.5*(1-Math.exp(-2*t)))
    out.l=RAIL+.108+widening(at)-dx*dx*3.06/(1+.27*dx)
    out.y=.871+(4.93+.31*i)*t/(1+.168*t)+.21*Math.sin(3*t+i)*glide
    out.bank=-(.21+.023*i)*glide
    out.yaw=-Math.atan2(6.12*dx+.8262*dx*dx,speed*(1+.27*dx)**2)
    out.pitch=.39*lift-.245*glide
    out.fold=1-lift
    out.beat=t*22+i*.751
    out.scale=.83*(1-smooth(4.8,6.43,t))*(1-smooth(185,245,Math.abs(this.site-this.lastD)))
    return out
  }
}
