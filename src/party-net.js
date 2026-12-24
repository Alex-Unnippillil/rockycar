import {newRoom,newTicket,validTicket} from './private-link.js'
import {PartyRoom,validRoster,grace} from './party-road.js'

// Use a single WebRTC star. The broker sees an opaque rendezvous ID.
// Authenticate the host before sending a driver's private resume ticket.
const utf=new TextEncoder(),now=()=>performance.now()
const bytes=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
const auth=async(code,role,nonce)=>{
  const key=await crypto.subtle.importKey('raw',utf.encode(code),{name:'HMAC',hash:'SHA-256'},false,['sign'])
  return bytes(await crypto.subtle.sign('HMAC',key,utf.encode('raven/party/v1/'+role+'/'+nonce)))
}
const serverOptions=()=>{
  const url=import.meta.env?.VITE_PARTY_SERVER
  if(!url)return {secure:true}
  const u=new URL(url),secure=u.protocol==='https:'
  return {host:u.hostname,port:+u.port||(secure?443:80),path:u.pathname,secure}
}
function send(c,data,optional=false){
  if(!c?.open||optional&&c.dataChannel?.bufferedAmount>16384)return
  try{c.send(JSON.stringify(data))}catch{c.close()}
}
function reject(c,reason){
  send(c,{type:'end',reason})
  setTimeout(()=>c.close(),140)
}
export class PartyNet{
  constructor({profile,setup,code,events}){
    this.profile=profile
    this.host=!!setup
    this.room=setup?new PartyRoom(profile.name,profile.car,setup):null
    this.code=code||newRoom()
    this.events=events
    this.seat=this.host?0:-1
    this.peers=new Map()
    this.all=new Set()
    this.pending=new Map()
    this.seq=0
    this.offset=0
    this.samples=[]
    this.open=false
    this.closed=false
    this.attempts=0
    this.offline=0
    this.recover=()=>{if(!this.closed)this.pulse()}
  }
  get clock(){return now()+this.offset}
  get running(){return !!this.roster?.start}
  get accepted(){return this.seat>=0}
  async begin(){
    this.born=now()
    this.waitSince=this.born
    this.timer=setInterval(()=>this.pulse(),1000)
    this.drive=setInterval(()=>this.transmit(),50)
    globalThis.addEventListener?.('online',this.recover)
    try{
      const [{Peer},hash]=await Promise.all([import('peerjs'),crypto.subtle.digest('SHA-256',utf.encode('raven/host/v1/'+this.code))])
      if(this.closed)return
      this.Peer=Peer
      this.hostId='raven1-'+bytes(hash).replaceAll('_','a').replaceAll('-','b')
      this.openBroker()
    }catch{this.close('network')}
  }
  openBroker(){
    if(this.closed||!this.Peer)return
    const id=this.host?this.hostId:'raven1-guest-'+newRoom().toLowerCase()+newRoom().toLowerCase()
    let broker
    try{broker=this.broker=new this.Peer(id,serverOptions())}catch{this.close('network');return}
    broker.on('open',()=>{
      if(this.closed||this.broker!==broker)return
      this.open=true
      this.retryAt=0
      if(this.host)this.publish()
      else if(!this.upstream)this.dial()
      this.events.change()
    })
    broker.on('connection',c=>{
      if(this.closed||this.broker!==broker||!this.host||this.all.size>=10||c.label!=='raven-v1'||c.serialization!=='raw'){c.close();return}
      this.watch(c)
    })
    broker.on('call',call=>call.close())
    const lost=()=>{
      if(this.closed||this.broker!==broker)return
      this.open=false
      this.retryAt=now()+3000
      this.events.change()
    }
    broker.on('disconnected',lost)
    broker.on('close',lost)
    broker.on('error',e=>{
      if(this.closed||this.broker!==broker)return
      if(e.type==='peer-unavailable'){
        if(!this.host&&!this.upstream?.open)this.upstream?.close()
        return
      }
      if(e.type==='unavailable-id'&&this.host){this.close('busy');return}
      if(!broker.open||broker.disconnected||broker.destroyed)lost()
    })
  }
  dial(){
    if(this.closed||!this.open||this.upstream||this.host)return
    this.attempts++
    const c=this.broker.connect(this.hostId,{label:'raven-v1',reliable:true,serialization:'raw'})
    if(!c)return
    this.upstream=c
    this.watch(c)
  }
  watch(c){
    this.all.add(c)
    const link={last:now(),born:now(),seat:-1,budget:80,until:now()+1000}
    c.raven=link
    c.on('error',()=>{this.lost(c);c.close()})
    c.on('close',()=>this.lost(c))
    c.on('open',()=>{
      if(!this.all.has(c))return c.close()
      link.last=now()
      if(!this.host){
        link.nonce=newTicket()
        send(c,{type:'hello',nonce:link.nonce})
      }
    })
    c.on('data',raw=>{
      if(this.closed||!this.all.has(c))return
      const time=now()
      if(time>=link.until){link.until=time+1000;link.budget=80}
      if(typeof raw!=='string'||raw.length>(this.host?2450:8500)||--link.budget<0){c.close();return}
      let msg
      try{msg=JSON.parse(raw)}catch{c.close();return}
      if(!msg||typeof msg.type!=='string')return
      link.last=time
      if(this.host)this.fromGuest(c,msg)
      else if(this.upstream===c)this.fromHost(c,msg)
    })
  }
  lost(c){
    if(!this.all.delete(c)||this.closed)return
    const {seat,request}=c.raven
    if(this.host){
      if(request)this.pending.delete(request)
      if(this.peers.get(seat)===c){
        this.peers.delete(seat)
        this.room.drop(seat,now())
        this.publish()
      }else this.events.change()
    }else if(this.upstream===c){
      this.upstream=null
      if(this.waiting)this.waitSince=now()
      this.waiting=false
      if(!this.offline)this.offline=now()
      this.nextDial=now()+Math.min(4800,750+this.attempts*590)
      this.events.change()
    }
  }
  fromGuest(c,m){
    const link=c.raven,{seat}=link,r=this.room
    if(m.type==='hello'&&!link.proving&&validTicket(m.nonce)){
      link.proving=true
      link.nonce=newTicket()
      Promise.all([auth(this.code,'host',m.nonce),auth(this.code,'guest',link.nonce)]).then(([proof,answer])=>{
        link.answer=answer
        send(c,{type:'challenge',proof,nonce:link.nonce})
      }).catch(()=>c.close())
      return
    }
    if(m.type==='join'&&link.answer&&seat<0&&!link.request){
      if(m.proof!==link.answer)return reject(c,'invalid')
      link.answer=null
      const p={name:m.name,key:m.key,car:m.car}
      const result=r.check(p)
      if(typeof result==='string')return reject(c,result)
      link.profile=p
      if(result){this.admit(c);return}
      if([...this.pending.values()].some(other=>other.raven.profile.key===p.key))return reject(c,'busy')
      link.request=++this.seq
      this.pending.set(link.request,c)
      send(c,{type:'pending'})
      this.events.change()
      return
    }
    if(m.type==='ping'&&Number.isFinite(m.t)){send(c,{type:'pong',t:m.t,at:now()});return}
    if(m.type==='leave'){
      if(this.peers.get(seat)===c)r.remove(seat)
      this.lost(c);c.close();return
    }
    if(seat<1||this.peers.get(seat)!==c)return
    if(m.type==='motion'&&this.running){
      const done=r.members.get(seat)?.finish
      if(r.motion(seat,m.round,m.frame,this.clock)){
        this.events.receive(seat,m.frame)
        if(!done&&r.members.get(seat).finish)this.publish()
      }
    }
    if((m.type==='ready'&&r.ready(seat,m.value))||(m.type==='car'&&r.choose(seat,m.id)))this.publish()
  }
  fromHost(c,m){
    const link=c.raven
    if(m.type==='challenge'&&link.nonce&&validTicket(m.nonce)){
      const nonce=link.nonce
      link.nonce=null
      Promise.all([auth(this.code,'host',nonce),auth(this.code,'guest',m.nonce)]).then(([expected,proof])=>{
        if(m.proof!==expected){c.close();return}
        link.verified=true
        send(c,{type:'join',...this.profile,proof})
        send(c,{type:'ping',t:now()})
      }).catch(()=>c.close())
      return
    }
    if(!link.verified)return
    if(m.type==='end'){this.close(typeof m.reason==='string'?m.reason:'ended');return}
    if(m.type==='pong'&&Number.isFinite(m.t)&&Number.isFinite(m.at)){
      const t=now(),lag=t-m.t
      if(lag<0||lag>4500||m.at<0||m.at>=9e12)return
      this.samples.push([lag,m.at-(m.t+t)*.5])
      if(this.samples.length>9)this.samples.shift()
      const best=this.samples.reduce((a,b)=>a[0]<b[0]?a:b)
      this.offset=best[1];this.latency=Math.round(lag)
      return
    }
    if(m.type==='pending'){this.waiting=true;this.offline=0;this.events.change();return}
    if(m.type==='roster'&&validRoster(m.state)&&m.seat>0&&m.state.drivers.some(d=>d.seat===m.seat)){
      if(!this.samples.length&&Number.isFinite(m.at)&&m.at>=0&&m.at<9e12)this.offset=m.at-now()
      this.seat=link.seat=m.seat
      this.offline=this.attempts=0
      this.waiting=false
      this.roster=m.state
      this.events.roster(this.roster,m.parked)
      this.events.change()
    }
    if(m.type==='pack'&&this.running&&this.roster.round===m.round&&Array.isArray(m.cars)&&m.cars.length<=3){
      for(const row of m.cars)if(Array.isArray(row)&&row.length===2)this.events.receive(row[0],row[1])
    }
  }
  admit(c){
    if(!this.all.has(c))return
    const link=c.raven
    this.pending.delete(link.request)
    const driver=this.room.admit(link.profile)
    if(typeof driver==='string'){reject(c,driver);this.events.change();return}
    const seat=link.seat=driver.seat,old=this.peers.get(seat)
    this.peers.set(seat,c)
    if(old&&old!==c)reject(old,'replaced')
    this.publish(seat)
  }
  publish(resume=-1){
    const snapshot=this.roster=this.room.snapshot()
    for(const [seat,c] of this.peers)send(c,{type:'roster',state:snapshot,seat,at:this.clock,
      parked:seat===resume?this.room.members.get(seat)?.frame:undefined})
    this.events.roster(snapshot)
    this.events.change()
  }
  action(name,value){
    if(this.closed)return
    if(!this.host){
      if(name==='ready')send(this.upstream,{type:'ready',value})
      if(name==='car'){this.profile.car=value;send(this.upstream,{type:'car',id:value})}
      return
    }
    const r=this.room
    if(name==='admit'||name==='decline'){
      const c=this.pending.get(value)
      if(!c)return
      if(name==='admit')this.admit(c)
      else{this.pending.delete(value);reject(c,'denied');this.events.change()}
      return
    }
    if(name==='lock'){
      r.locked=!r.locked
      if(r.locked)this.clearRequests('locked')
    }else if(name==='remove'){
      if(!r.remove(value,true))return
      const c=this.peers.get(value)
      this.peers.delete(value)
      if(c)reject(c,'removed')
    }else if(name==='car')r.choose(0,value)
    else if(name==='setup')r.change(value)
    else if(name==='start'){
      if(!r.launch(this.clock))return
      this.clearRequests('started')
    }else if(name==='reset')r.reset()
    else return
    this.publish()
  }
  clearRequests(reason){
    for(const c of this.pending.values())reject(c,reason)
    this.pending.clear()
  }
  transmit(){
    if(!this.running||this.closed||this.offline)return
    const round=this.roster.round,frame=this.events.frame(this.clock)
    if(!frame)return
    if(!this.host){send(this.upstream,{type:'motion',round,frame},true);return}
    const r=this.room,done=r.members.get(0).finish
    r.motion(0,round,frame,this.clock)
    if(!done&&r.members.get(0).finish)this.publish()
    for(const [id,c] of this.peers){
      const cars=[]
      for(const d of r.members.values())if(d.online&&d.seat!==id&&d.frame&&this.clock-d.stamp<1800)cars.push([d.seat,d.frame])
      if(cars.length)send(c,{type:'pack',round,cars},true)
    }
  }
  pulse(){
    const t=now()
    if(this.closed)return
    if(!this.roster&&!this.waiting&&t-this.waitSince>45000){this.close('network');return}
    if(!this.open&&this.broker&&this.retryAt&&t>this.retryAt){
      this.retryAt=t+4200
      if(this.broker.destroyed)this.openBroker()
      else if(this.broker.disconnected)try{this.broker.reconnect()}catch{}
    }
    if(this.host){
      if(this.room.expire(t))this.publish()
      for(const c of this.all)if(c.open)send(c,{type:'alive'})
    }else{
      if(this.offline&&t-this.offline>grace){this.close('network');return}
      if(!this.upstream&&t>(this.nextDial||0))this.dial()
      if(this.upstream?.open)send(this.upstream,{type:'ping',t})
    }
    for(const c of this.all){
      const link=c.raven
      if(t-link.last>16000||link.seat<0&&t-link.born>(link.request||this.waiting?90000:16000)){
        this.lost(c);c.close()
      }
    }
  }
  close(reason){
    if(this.closed)return
    this.closed=true
    globalThis.removeEventListener?.('online',this.recover)
    clearInterval(this.drive);clearInterval(this.timer)
    for(const c of this.all)send(c,this.host?{type:'end',reason:'ended'}:{type:'leave'})
    this.all.clear();this.peers.clear();this.pending.clear()
    setTimeout(()=>this.broker?.destroy(),180)
    this.events.end(reason)
  }
}
