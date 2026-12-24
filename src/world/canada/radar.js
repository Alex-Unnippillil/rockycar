// Each station represents one westbound, solar-powered speed feedback board.
// Both the amber display and gameplay round to the same integer km/h.
export const speedSites=[
  [574,90],[1852,80],[2756,100],[4428,90],[6394,80],[7588,70],
  [8860,90],[10312,70],[11856,80],[13320,100],[15148,70],
  [17236,80],[20224,100],[22024,90]
].map(([d,target],i)=>Object.freeze({d,target,i}))
export const tolerance=5
export const matches=(site,kmh)=>Math.abs(Math.round(kmh)-site.target)<=tolerance
export const eligible=s=>s.goalsEnabled&&s.mode==='drive'&&!s.pair&&!s.autopilot&&!s.wrecked&&s.started&&!s.finished

// The display follows the nearest site. Scoring advances monotonically,
// including missed or automated crossings, even after reverse or repair.
export function nearbySite(d){
  for(const site of speedSites)if(site.d>=d-192)return site.d<=d+452?site:null
  return null
}
export class SpeedChecks{
  constructor(d){
    this.next=0
    this.streak=this.hits=0
    while(speedSites[this.next]?.d<=d)this.next++
  }
  get site(){return speedSites[this.next]}
  advance(s,previous){
    const site=this.site
    if(!site||s.d<site.d)return
    do{this.next++}while(this.site?.d<=s.d)
    if(!eligible(s)||previous>=site.d||s.d-previous>3||s.hitTimer>0||s.vel<=0){
      this.streak=0
      return
    }
    const speed=Math.round(s.kmh),ok=matches(site,speed)
    this.streak=ok?this.streak+1:0
    this.hits+=Number(ok)
    const gain=ok?s.nitro.add(speed===site.target?.25:.15):0
    s.event('speedCheck',{ok,speed,goal:site.target,streak:this.streak,gain})
  }
}
