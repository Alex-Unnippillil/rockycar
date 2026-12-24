import {RoadPair,readFrame} from './road-pair.js'
import {garage,platformFor} from './vehicles.js'
import {STAGE,LENGTH} from './route.js'
import {normalizeCode,validTicket} from './private-link.js'

export const capacity=4, grace=45000
const integer=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
const carOK=id=>integer(id,garage.length-1)
const labelOK=s=>typeof s==='string'&&s.length>0&&s.length<=16&&s===driverName(s)
export const driverName=value=>String(value??'').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu,'').replace(/ +/g,' ').slice(0,16).trim()
export const partyCode=s=>normalizeCode(String(s).split(/#party=/i).at(-1))
export function isSetup(v){
  return v&&integer(v.sector,5)&&integer(v.sky,3)&&integer(v.weather,12)&&integer(v.mode,1)
}
export function validRoster(r){
  if(!r||!isSetup(r.setup)||!integer(r.round,1e7)||!integer(r.start,9e15)||
    typeof r.locked!=='boolean'||!Array.isArray(r.drivers)||!r.drivers.length||r.drivers.length>capacity||
    new Set(r.drivers.map(x=>x?.seat)).size!==r.drivers.length||r.drivers[0]?.seat!==0)return false
  return r.drivers.every(d=>d&&integer(d.seat,capacity-1)&&labelOK(d.name)&&carOK(d.car)&&
    typeof d.online==='boolean'&&typeof d.ready==='boolean'&&integer(d.finish,9e15))
}
export function startPosition(roster,seat){
  const i=roster.drivers.findIndex(d=>d.seat===seat)
  const row=roster.drivers.length>2&&i<2?7:0
  return {d:roster.setup.sector*STAGE+row,l:i%2?1.67:-1.67}
}
export const canLaunch=r=>!r.start&&r.drivers.length>=2&&r.drivers.every(d=>d.online&&d.ready)

// Only the host owns this object. Resume tickets never appear in a roster.
// A sender is bound to a seat by its connection, never by fields in a frame.
export class PartyRoom{
  constructor(name,car,setup){
    if(!isSetup(setup)||!labelOK(name)||!carOK(car))throw Error('setup')
    this.setup={...setup}
    this.members=new Map([[0,{name,seat:0,car,ready:true,online:true,finish:0}]])
    this.locked=false
    this.round=0
    this.start=0
    this.removed=new Set()
  }
  snapshot(){
    const drivers=Array.from(this.members.values(),({seat,name,car,ready,online,finish})=>
      ({seat,name,car,ready,online,finish})).sort((a,b)=>a.seat-b.seat)
    return {setup:{...this.setup},locked:this.locked,round:this.round,start:this.start,drivers}
  }
  check(profile){
    if(!profile||!validTicket(profile.key)||!labelOK(profile.name)||!carOK(profile.car))return 'invalid'
    if(this.removed.has(profile.key))return 'removed'
    const known=[...this.members.values()].find(m=>m.key===profile.key)
    if(known)return known
    if(this.start)return 'started'
    if(this.locked)return 'locked'
    if(this.members.size>=capacity)return 'full'
    return null
  }
  admit(profile){
    const known=this.check(profile)
    if(typeof known==='string')return known
    if(known){known.online=true;known.until=0;return known}
    let seat=1
    while(this.members.has(seat))seat++
    const m={seat,key:profile.key,name:profile.name,car:profile.car,ready:false,online:true,finish:0}
    this.members.set(seat,m)
    return m
  }
  drop(seat,now){
    const m=this.members.get(seat)
    if(!seat||!m)return
    m.online=false
    m.until=now+grace
    if(!this.start)m.ready=false
  }
  remove(seat,block=false){
    const m=this.members.get(seat)
    if(!seat||!m)return false
    if(block&&this.removed.size<256)this.removed.add(m.key)
    return this.members.delete(seat)
  }
  expire(now){
    let changed=false
    for(const m of this.members.values())if(!m.online&&m.until<=now)changed=this.remove(m.seat)||changed
    return changed
  }
  change(setup){
    if(this.start||!isSetup(setup))return false
    this.setup={...setup}
    for(const m of this.members.values())m.ready=!m.seat
    return true
  }
  choose(seat,car){
    const m=this.members.get(seat)
    if(!m?.online||!carOK(car)||this.start)return false
    m.car=car
    m.ready=!seat
    return true
  }
  ready(seat,yes){
    const m=this.members.get(seat)
    if(!seat||!m?.online||this.start||typeof yes!=='boolean')return false
    m.ready=yes
    return true
  }
  launch(now){
    if(!canLaunch(this.snapshot()))return false
    this.round++
    this.start=Math.round(now)+3600
    const grid=this.snapshot()
    for(const m of this.members.values()){
      m.origin=startPosition(grid,m.seat)
      m.distance=m.origin.d;m.received=this.start
      m.frame=null
      m.stamp=0
      m.finish=0
    }
    return true
  }
  reset(){
    this.start=0
    for(const m of this.members.values()){m.finish=0;m.ready=!m.seat;m.frame=null}
  }
  // Keep all clocks, finishing order and plausibility checks at the host.
  // Rewinds are legal for repairs. A forward jump cannot skip a race.
  motion(seat,round,data,now){
    const m=this.members.get(seat)
    if(!this.start||this.round!==round||!m?.online)return false
    const v=partyFrame(data,m.car,now)
    if(!v||v.stamp<=m.stamp)return false
    if(this.setup.mode===1){
      const seconds=Math.max(0,now-this.start)*.001
      if(v.d>m.origin.d+seconds*132+2||v.d>(m.distance??m.origin.d)+Math.max(0,now-(m.received||this.start))*.132+15)return false
      if(v.finished&&(v.d<LENGTH-.01||now<this.start))return false
    }
    m.distance=v.d;m.received=now
    m.stamp=v.stamp;m.frame=data
    if(v.finished&&!m.finish&&v.d>=LENGTH-.01&&now>=this.start)m.finish=Math.max(1,Math.round(now-this.start))
    return true
  }
}

// Party cars run with contact disabled. A forged or delayed snapshot cannot
// apply an impulse to a different player's car. Preserve local rail damage.
export function partyFrame(data,car,clock,maxAge=5000){
  const row=readFrame(data)
  if(!row||!row.running||row.hits.length||row.ack||row.id!==platformFor(car)||Math.abs(row.stamp-clock)>maxAge)return null
  return row
}
export class PartyRoad{
  constructor(seat,roster){
    this.party=true
    this.solid=false
    this.seat=seat
    this.host=seat===0
    this.writer=new RoadPair(0,2)
    this.tracks=new Map()
    this.sync(roster)
  }
  sync(roster){
    this.roster=roster
    for(const [id,track] of this.tracks){
      if(!roster.drivers.some(d=>d.seat===id&&d.online)){
        track.peer.active=false
        this.tracks.delete(id)
      }
    }
    for(const d of roster.drivers)if(d.online&&d.seat!==this.seat&&!this.tracks.has(d.seat)){
      this.tracks.set(d.seat,new RoadPair(0,2))
    }
  }
  get racing(){return this.roster.setup.mode===1}
  get peer(){return [...this.tracks.values()].map(t=>t.peer).find(t=>t.active)||{active:false}}
  get peers(){return Array.from(this.tracks.values(),t=>t.peer)}
  resetCar(){this.writer.resetCar()}
  rail(hit,t){this.writer.rail(hit,t)}
  frame(s,p,t,paused){return this.writer.frame(s,p,t,paused)}
  receive(seat,data,clock){
    const track=this.tracks.get(seat),d=this.roster.drivers.find(m=>m.seat===seat)
    if(!track||!d||!partyFrame(data,d.car,clock)||!track.receive(data,clock))return false
    Object.assign(track.peer,{seat,name:d.name,vehicleId:d.car})
    return true
  }
  step(s,dt){for(const track of this.tracks.values())track.step(s,dt)}
  standings(s){
    return this.roster.drivers.map(d=>({...d,d:d.seat===this.seat?s.d:this.tracks.get(d.seat)?.peer.d??0}))
      .sort((a,b)=>(a.finish||Infinity)-(b.finish||Infinity)||b.d-a.d||a.seat-b.seat)
  }
}
