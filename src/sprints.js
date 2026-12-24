import {world} from './world/world-registry.js'

// Station, offset in road meters, and optional minimum speed in km/h.
// Each start and finish is inside one sector so split records stay separate.
function course(name,start,length,gold,targets){
  const gates=targets.map(([at,l,speed=0])=>({d:start+at,l,speed}))
  return {name,start,end:start+length,gold,gates}
}
export const courses=[
  course('Foothill weave',0,860,27,[
    [58,1.4],[157,-1.45],[247,1.55],[344,0,89],[453,-1.5],[553,0],[649,1.6],[758,-1.45]
  ]),
  course('Bow River rush',5590,1040,32,[
    [82,1.2],[211,-1.4],[314,0,95],[426,0,109],[524,1.65],[621,0,100],[725,-1.55],[828,1.5],[944,-1.4]
  ]),
  course('Banff switchback',8620,1060,32,[
    [64,-1.45],[162,-1.6],[256,1.5],[360,.05],[446,-1.6],[547,1.4],[637,1.5,87],[765,-1.45],[881,0],[972,1.5]
  ]),
  course('Lake Louise dash',13760,960,29,[
    [72,1.6],[180,-1.4,85],[285,-1.6],[395,1.45],[483,-1.4],[588,0],[693,0,102],[799,0,114],[886,1.5]
  ]),
  course('Yoho hairpins',17090,1150,40,[
    [77,-1.35],[150,1.35],[254,0],[340,-1.55],[433,1.5],[540,-1.4],[642,1.45],[746,-1.45],[839,1.35],[946,-1.35],[1043,-1.45]
  ]),
  course('Rogers Pass run',20190,1320,40,[
    [67,1.15],[127,-1.3],[231,-1.55],[344,1.6],[428,1.4,100],[522,0,109],[609,-1.4],[718,0,91],[803,1.6],[933,-1.5],[1068,0,105],[1198,0,120]
  ])
]
export const gateRadius=1.65
export function medal(route,time){
  return time<=route.gold?'Gold':time<=route.gold*1.22?'Silver':time<=route.gold*1.53?'Bronze':'Finished'
}
export class Sprint {
  constructor(route){
    this.route=route
    this.index=this.hits=this.combo=this.longest=this.perfect=this.bonus=0
  }
  get next(){return this.route.gates[this.index]}
  result(s){return Math.max(0,s.timing-this.bonus)}
  advance(s,prevD,prevL){
    if(!s.started||s.d<=prevD)return
    while(this.next&&this.next.d<=s.d){
      const g=this.next
      const u=Math.max(0,(g.d-prevD)/(s.d-prevD))
      const error=Math.abs(prevL+(s.l-prevL)*u-g.l)
      const miss=error>gateRadius||s.wrecked||prevD>g.d
      const slow=!miss&&s.kmh<g.speed
      this.index++
      if(miss||slow){
        const penalty=miss?3:2
        s.penalty+=penalty
        this.combo=0
        s.event('gate',{miss,slow,penalty})
      }else{
        this.hits++
        this.combo++
        this.longest=Math.max(this.longest,this.combo)
        const perfect=error<=.55
        if(perfect)this.perfect++
        const fill=s.nitro?.add(perfect?.16:.06)??0
        const reward=(perfect?.5:0)+Math.min(4,this.combo-1)*.15
        this.bonus+=reward
        s.event('gate',{perfect,reward,combo:this.combo,fill})
      }
    }
  }
}

// Storage is optional. Session bests still work in a file browser that
// rejects localStorage, and each vehicle has its own records.
export class EventBook {
  constructor(staging=false,kind='sprint'){
    this.kind=kind
    this.key=world.key+'-'+kind+'s-1'
    this.records={}
    this.staging=staging
    if(!staging)try{
      const data=JSON.parse(localStorage.getItem(this.key))
      if(data&&typeof data==='object'&&!Array.isArray(data))this.records=data
    }catch{}
  }
  best(route,id){
    const t=this.records[id+'-'+route.start]
    return Number.isFinite(t)&&t>0?t:0
  }
  finish(s){
    const run=s[this.kind]
    if(!s.finished||!run)return false
    const {route}=run,id=s.car.id
    const value=run.result(s),previous=this.best(route,id)
    if(!Number.isFinite(value)||value<=0||previous&&previous<=value)return false
    this.records[id+'-'+route.start]=value
    if(!this.staging)try{localStorage.setItem(this.key,JSON.stringify(this.records))}catch{}
    return true
  }
}
export class SprintBook extends EventBook {
  standings(id){
    const stages=courses.map(route=>{
      const best=this.best(route,id)
      const award=best?medal(route,best):''
      const points=({Gold:3,Silver:2,Bronze:1})[award]??0
      return {best,award,points}
    })
    const total=stages.reduce((sum,t)=>sum+t.points,0)
    const complete=stages.every(t=>t.best)
    const time=complete?stages.reduce((sum,t)=>sum+t.best,0):0
    return {stages,total,time}
  }
}
