// Pacing gates presentation only. The physics accumulator, controls and
// haptic events continue to run on every available animation callback.
export const frameRates=[60,30,0]
export class FramePacer {
  reset(){
    this.next=0
    this.step=0
    this.previous=null
    this.filtered=0
  }
  constructor(){this.reset()}
  present(now,rate,cut=false){
    const step=rate?1000/rate:0
    const elapsed=this.previous==null?Infinity:now-this.previous
    this.previous=now
    if(!rate||step!==this.step||cut||elapsed>125||elapsed<=0){
      this.step=step
      this.next=now+step
      this.filtered=0
      return true
    }
    // A monitor near or below the requested cadence should never miss a
    // refresh because one timestamp happened to arrive slightly early.
    if(!this.filtered)this.filtered=elapsed
    else this.filtered+=(Math.min(elapsed,step*2.15)-this.filtered)*.152
    if(this.filtered>=step*.941){
      this.next=now+step
      return true
    }
    if(now<this.next-.7)return false
    this.next=now-this.next>=step?now+step:this.next+step
    return true
  }
}
// Intervals above 157 ms count towards the live readout, but usually
// indicate a browser pause. Pixel count alone cannot remove those stalls.
export function resolutionDelta(window,target=60){
  if(window.seconds<.59)return 0
  const factor=60/(target||60)
  const speed=window.steady/window.seconds*factor
  if(speed<38)return -.135
  if(speed<52&&window.lag>window.steady*.14)return -.071
  if(speed>58&&window.fast>window.steady*.94)return .044
  return 0
}

// The original client wrote 60 to every save on startup, even if the player
// had never opened Video. Migrate that default once. Keep an explicit cap
// selected in this client across updates, including the 60 FPS option.
export const monitorMode=frameRates.indexOf(0)
export function savedFrameLimit(data){
  if(data?.frameLimit===1)return 1
  if(data?.frameLimit===0&&data?.displayVersion===1)return 0
  return monitorMode
}

// Estimate the adaptive pixel budget from *animation callbacks*. Never use
// this estimate to gate frames. Missed vsyncs under load only reduce the
// estimate when there is a new idle sample (e.g. a different display).
export class DisplayCadence {
  rate=60
  samples=[]
  pending=0
  reset(){this.samples.length=0;this.pending=0}
  observe(ms,idle){
    if(ms<1||ms>45||!Number.isFinite(ms))return false
    const buffer=this.samples
    buffer.push(ms)
    if(buffer.length<40)return false
    buffer.sort((a,b)=>a-b)
    const period=(buffer[8]+buffer[9]+buffer[10]+buffer[11])/4
    buffer.length=0
    const hz=1000/period
    const common=[24,30,48,50,60,72,75,80,90,100,120,144,165,180,200,240,280,300,360,480,540]
    const next=common.find(f=>Math.abs(f-hz)<.026*f)??Math.round(hz)
    if(Math.abs(next-this.rate)<.04*this.rate||next<this.rate&&!idle){
      this.pending=0
      return false
    }
    if(Math.abs(next-this.pending)>.04*next){this.pending=next;return false}
    this.pending=0
    this.rate=next
    return true
  }
}
