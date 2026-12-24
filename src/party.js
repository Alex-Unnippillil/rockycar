import {Vector3} from 'three'
import {PartyNet} from './party-net.js'
import {PartyRoad,driverName,partyCode,canLaunch,startPosition,capacity,partyFrame} from './party-road.js'
import {newTicket,roomText,validTicket} from './private-link.js'
import {weatherNames} from './climate.js'
import {garage} from './vehicles.js'
import {icon} from './icons.js'
import {scanCode} from './invite-qr.js'
import {sections,LENGTH,clamp,timeStr} from './route.js'
const $=id=>document.getElementById(id)
const messages={
  network:'No connection. Check the invite, keep both tabs open and retry on a network that allows WebRTC.',
  full:'All four seats are taken.',started:'This run has started. Ask the host to return to the lobby.',
  denied:'The host declined the request.',invalid:'Invalid invitation. Check the code and try again.',
  locked:'The party is locked. Ask the host to unlock it.',removed:'The host removed you from the party.',
  ended:'The host ended this party.',busy:'This seat is already in use.',replaced:'Your seat was opened in another tab.'
}
const modes=['Convoy','Race to the finish'],skies=['Journey','Afternoon','Sunset','Night']
const local=(k,value)=>{
  try{
    if(value===undefined)return sessionStorage.getItem('raven-'+k)
    if(value===null)sessionStorage.removeItem('raven-'+k)
    else sessionStorage.setItem('raven-'+k,value)
  }catch{}
}
const button=(action,title,pic='duo',tone='',right='')=>'<button class="row partyBtn '+tone+'" data-action="party-'+action+'">'+
  icon(pic)+'<span>'+title+'</span>'+(right?'<span class="end">'+right+'</span>':'')+'</button>'
const pair=(a,b)=>'<div class="partyActions">'+a+b+'</div>'
const adjust=(action,title,value,pic)=>button(action,title,pic,'',icon('left',14)+value+icon('arrow',14))
const tip=t=>'<p class="partyTip">'+t+'</p>'
const field=(id,label,placeholder,max)=>'<label class="partyLabel">'+label+
  '<input id="'+id+'" maxlength="'+max+'" type="text" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="'+placeholder+'"></label>'

export class Party{
  constructor(app,online){
    this.app=app
    this.online=online&&/^https?:$/.test(location.protocol)&&!window.__stradaFiles
    this.supported=this.online&&typeof RTCPeerConnection==='function'&&!!globalThis.crypto?.subtle
    this.code=''
    this.name=driverName(local('name'))
    this.notice=''
    this.locked=false
    this.round=0
    this.net=null
    this.pos=new Vector3()
    this.tags=new Map()
  }
  ready(){
    if(!this.online)return false
    const query=new URLSearchParams(location.hash.slice(1))
    if(!query.has('party'))return false
    this.code=partyCode(query.get('party'))
    if(!this.code)this.notice=messages.invalid
    history.replaceState(null,'',location.pathname+location.search)
    this.app.menu.show('party')
    return true
  }
  get url(){return location.origin+location.pathname+'#party='+this.net.code}
  get setup(){return this.net?.roster?.setup}
  get active(){return !!this.app.state.pair?.party}
  refresh(first=false){
    const menu=this.app.menu
    if(menu.page!=='party')return
    const stack=menu.root.querySelector('.partyStack'),top=stack?.scrollTop||0
    if(first)menu.index=0
    menu.build()
    if(!first&&stack)menu.root.querySelector('.partyStack').scrollTop=top
  }
  back(){
    if(!this.net)return false
    if(this.confirm||this.invite){this.confirm=this.invite=false;this.notice='';this.refresh(true);return true}
    if(this.net.running&&!this.app.state.finished){this.app.menu.close();return true}
    this.confirm=true
    this.refresh(true)
    return true
  }
  connect(host){
    if(this.net||!this.supported)return
    this.name=driverName($('partyName')?.value)||'Driver '+(100+crypto.getRandomValues(new Uint16Array(1))[0]%900)
    local('name',this.name)
    this.code=host?'':partyCode($('partyCode')?.value)
    if(!host&&!this.code){this.notice=messages.invalid;this.refresh();$('partyCode')?.focus();return}
    const a=this.app,p=a.prefs
    let key=newTicket()
    if(!host){
      const saved=local('seat')?.split(':')
      if(saved?.[0]===this.code&&validTicket(saved[1]))key=saved[1]
    }
    this.notice=''
    const net=this.net=new PartyNet({code:this.code,profile:{name:this.name,car:a.state.vehicleId,key},
      setup:host?{mode:0,sector:Math.min(a.state.sector,5),sky:p.sky,weather:p.weather}:null,
      events:{
        roster:(r,parked)=>this.sync(r,parked),
        receive:(seat,frame)=>{if(this.active)a.state.pair.receive(seat,frame,net.clock)},
        frame:t=>this.active?a.state.pair.frame(a.state,p,t,!!a.menu.page||document.hidden):null,
        change:()=>this.refresh(),end:reason=>this.ended(reason)
      }})
    this.refresh(true)
    void net.begin()
  }
  sync(r,parked){
    const a=this.app,s=a.state,n=this.net
    if(!n.host)local('seat',n.code+':'+n.profile.key)
    if(!r.start){
      this.clearTags()
      if(this.active){
        this.round=0;this.locked=false;this.confirm=false
        a.restart(Math.min(s.d,LENGTH-10),'drive')
        a.menu.show('party')
      }
      return
    }
    if(this.active&&r.round===this.round){s.pair.sync(r);return}
    this.round=r.round
    this.confirm=this.invite=false
    const mine=r.drivers.find(m=>m.seat===n.seat)
    const enter=()=>{
      if(this.net!==n||n.roster.round!==r.round||!n.running||this.active)return
      const start=startPosition(r,n.seat)
      const prev=parked&&partyFrame(parked,mine.car,n.clock,60000)
      s.pair=new PartyRoad(n.seat,n.roster)
      if(prev)s.pair.writer.resume(prev)
      this.locked=true
      a.restart(prev?clamp(prev.d,0,LENGTH-1):start.d,'pair')
      s.l=prev?clamp(prev.l,-3,3):start.l
      a.audio.cue('confirm')
      this.tickGate()
    }
    if(s.vehicleId!==mine.car){
      if(!this.loading)this.loading=a.select(mine.car).then(enter).catch(()=>n.close('network')).finally(()=>this.loading=null)
    }else enter()
  }
  tickGate(){
    const n=this.net,a=this.app,s=a.state
    if(!n||!s.pair?.party)return
    const remaining=n.roster.start-n.clock
    const label=n.offline?'Reconnecting':remaining>3000?'Ready':remaining>0?String(Math.ceil(remaining/1000)):remaining>-830?'Go':''
    const flag=$('duoCount')
    if(flag.textContent!==label){
      flag.textContent=label
      if(label&&!n.offline)a.audio.cue(label==='Go'?'confirm':'tap')
    }
    flag.hidden=!label
    const lock=remaining>0||!!n.offline
    if(this.locked!==lock){
      this.locked=lock
      // Release stale controls when a connection drops. At the green light
      // the driver may already be holding a key, pedal or touch target.
      if(lock)a.clearInput()
      else {a.step=0;a.last=0;a.pacer.reset();a.renderPose.reset()}
      a.invalidate()
    }
  }
  clearTags(){
    for(const tag of this.tags.values())tag.remove()
    this.tags.clear()
  }
  // Reuse each label and the camera that was just rendered. Keep out of
  // the top HUD band and hide distant tags or those behind the driver.
  project(game,s){
    for(const tag of this.tags.values())tag.hidden=true
    if(this.app.hud.compact||this.locked||this.app.hideHud)return
    const placed=[]
    for(const t of s.nearby){
      const car=game.trafficPool.get(t)
      if(!t.active||!car||!t.name||Math.abs(s.d-t.d)>120)continue
      const v=this.pos.copy(car.position)
      v.y+=1.85;v.project(game.camera)
      if(v.z<0||v.z>1||Math.abs(v.x)>.84||v.y>.54||v.y<-.6)continue
      const x=(v.x+1)*50
      let y=(1-v.y)*50
      for(const other of placed){
        if(Math.abs(x-other.x)*innerWidth<13800&&Math.abs(y-other.y)*innerHeight<2930)y=other.y-3000/innerHeight
      }
      if(y<21)continue
      placed.push({x,y})
      let tag=this.tags.get(t.seat)
      if(!tag){
        tag=document.createElement('div')
        tag.className='partyTag'
        this.app.hud.root.append(tag)
        this.tags.set(t.seat,tag)
      }
      const text=t.name+(t.finished?' · Finished':t.paused?' · Paused':'')
      if(tag.textContent!==text)tag.textContent=text
      tag.style.left=x+'%';tag.style.top=y+'%'
      tag.hidden=false
    }
  }
  status(){
    const n=this.net,s=this.app.state
    if(!n||!s.pair?.party)return ''
    if(n.offline)return 'Reconnecting · Your seat is reserved'
    const order=s.pair.standings(s),i=order.findIndex(d=>d.seat===n.seat)
    if(s.pair.racing)return 'P'+(i+1)+' / '+order.length+'   ·   '+timeStr(Math.max(0,n.clock-n.roster.start)/1000)
    const other=s.pair.peers.filter(t=>t.active).sort((a,b)=>Math.abs(a.d-s.d)-Math.abs(b.d-s.d))[0]
    if(!other)return order.length>1?'Connecting to convoy':'Convoy · Press O for party'
    const diff=other.d-s.d,imp=this.app.prefs.imperial
    return other.name+' · '+(other.finished?'Finished':other.paused?'Paused':Math.abs(diff)<3?'Alongside':
      Math.round(Math.abs(diff)*(imp?3.28084:1))+(imp?' ft':' m')+(diff>0?' ahead':' behind'))
  }
  ended(reason){
    const a=this.app,s=a.state,n=this.net
    this.clearTags()
    if(!n.host&&reason!=='network')local('seat',null)
    this.round=0;this.locked=false;this.net=null;this.confirm=false;this.invite=false
    this.notice=Object.hasOwn(messages,reason)?messages[reason]:reason?'Party closed.':''
    if(this.active){
      a.restart(Math.min(s.d,LENGTH-10),'drive')
      a.hud.toast(this.notice||'Back in free drive',3.5)
    }else this.refresh(true)
  }
  async act(action,step){
    const n=this.net,a=this.app,s=a.state
    if(this.busy)return
    if(action==='back'){a.menu.back();return}
    if(action==='host'||action==='join'){this.connect(action==='host');return}
    if(!n)return
    const r=n.roster
    if(action==='confirm'){this.confirm=true;this.refresh(true);return}
    if(action==='leave'){n.close();return}
    if(action==='cancel'){this.confirm=false;this.refresh(true);return}
    if(action==='resume'&&this.active&&!s.finished){a.menu.close();return}
    if(action==='invite'){this.invite=!this.invite;this.notice='';this.refresh(true);return}
    if(action==='copy'){
      try{await navigator.clipboard.writeText(this.url);this.notice='Invite link copied.'}
      catch{this.notice='Select the link below to copy it.';this.invite=true}
      this.refresh();$('partyURL')?.select();return
    }
    if(action==='share'){
      try{await navigator.share({title:'Canadian Rocky Racer',url:this.url})}catch{}
      return
    }
    if(!r)return
    if(action==='car'&&!r.start){
      if(!n.host)n.action('ready',false)
      this.busy=true;this.notice='Loading car…';this.refresh()
      const id=(s.vehicleId+step+garage.length)%garage.length
      try{
        await a.select(id)
        if(this.net===n){this.notice='';n.action('car',id)}
      }catch{this.notice='This car could not load. Try again.'}
      finally{this.busy=false;this.refresh()}
      return
    }
    if(action==='regroup'&&this.active&&!s.pair.racing){
      const t=s.pair.peer
      if(t.active){
        const reserve=s.nitro.charge
        s.pair.resetCar()
        a.restart(clamp(t.d-10,0,LENGTH-8),'pair')
        s.nitro.charge=reserve
        s.l=t.l<0?1.67:-1.67
      }
      return
    }
    const range={mode:2,sector:6,sky:4,weather:weatherNames.length}[action]
    this.notice=''
    if(range&&n.host&&!r.start){n.action('setup',{...r.setup,[action]:(r.setup[action]+range+step)%range});return}
    if(action==='ready')n.action('ready',!r.drivers.find(d=>d.seat===n.seat).ready)
    else{
      const [op,seat]=action.split('-')
      if(op==='reset'){this.confirm=false}
      n.action(op,Number(seat))
    }
  }
  bind(){
    const url=$('partyURL')
    if(url){url.value=this.url;url.onclick=()=>url.select()}
    for(const id of ['partyName','partyCode']){
      const input=$(id)
      if(!input)continue
      input.value=id==='partyName'?this.name:roomText(this.code)
      input.onkeydown=e=>{
        if(e.key==='Escape'){e.preventDefault();input.blur();this.app.menu.back()}
        if(e.key==='Enter'){e.preventDefault();this.connect(!$('partyCode').value.trim()&&id==='partyName')}
      }
    }
  }
  markup(){
    const n=this.net,s=this.app.state
    const stack=body=>'<div class="stack partyStack">'+(this.notice?'<div class="partyAlert" role="status">'+this.notice+'</div>':'')+body+'</div>'
    if(!this.supported)return stack(tip('Open the HTTPS game in a browser with WebRTC enabled to host or join a party.')+button('back','Back','left'))
    if(!n){
      const host=button('host','Host party','duo','primary','2–4 drivers')
      const join=field('partyCode','Invite code or link','XXXX XXXX XXXX',400)+button('join','Request to join','duoKey',this.code?'primary':'')
      return stack(field('partyName','Driver name','Choose a nickname',16)+
        (this.code?join+host:host+join)+tip('Race to Revelstoke or cruise together. The host approves each driver and must keep the tab open.')+
        tip('Connections use PeerJS and WebRTC. Other players may see your network address. Only share invites with people you trust.'))
    }
    if(this.confirm)return stack(tip(n.host?'End this party for everyone? The invite will stop working.':'Leave this party and return to free drive?')+
      button('cancel','Stay','left','primary')+button('leave',n.host?'End party':'Leave party','close'))
    const r=n.roster
    if(!r)return stack(tip(n.waiting?'Request sent. Waiting for host approval…':n.host?'Opening the party…':'Connecting to the host…')+
      button('leave','Cancel','close'))
    const me=r.drivers.find(d=>d.seat===n.seat),cfg=r.setup
    let body=''
    if(n.offline)body+=tip('Reconnecting to the host. Your seat is held for 45 seconds.')
    else if(!n.open)body+=tip('Reconnecting to the invite service. Existing connections can keep driving.')
    if(!r.start&&n.host){
      body+='<div class="partyPass"><div><small>INVITE CODE</small><strong>'+roomText(n.code)+'</strong></div><span>'+r.drivers.length+' / '+capacity+'</span></div>'+
        pair(button('copy','Copy link','duoCopy'),button('invite',this.invite?'Hide QR':'Invite QR','duoShare'))
      if(this.invite)body+='<div class="partyInvite">'+scanCode(this.url,'Join party')+'<input type="text" readonly aria-label="Invite link" id="partyURL"></div>'+
        (navigator.share?button('share','Share invite','duoShare'):'')
      for(const [id,c] of n.pending){
        const p=c.raven.profile
        body+='<div class="partyAsk"><b>'+p.name+'</b> wants to join · '+garage[p.car].name+'</div>'+
          pair(button('admit-'+id,'Admit','duo','primary'),button('decline-'+id,'Decline','close'))
      }
    }
    if(r.start&&!s.finished)body+=button('resume','Resume drive','resume','primary')
    const order=r.start&&s.pair?.party?s.pair.standings(s):r.drivers
    body+='<div class="partyRoster" aria-label="Drivers">'+order.map((d,i)=>{
      const tag=d.finish?timeStr(d.finish/1000):!d.online?'Rejoining':r.start?'Driving':!d.seat?'Host':d.ready?'Ready':'Waiting'
      const you=d.seat===n.seat?' · You':''
      return '<div><b>'+(r.start&&cfg.mode?'P'+(i+1):'0'+(d.seat+1))+'</b><span>'+d.name+you+'<small>'+garage[d.car].name+(!d.seat&&r.start?' · Host':'')+'</small></span>'+
        '<em class="'+(d.online&&d.ready?'good':'')+'">'+tag+'</em>'+
        (n.host&&d.seat?'<button aria-label="Remove '+d.name+'" data-action="party-remove-'+d.seat+'">'+icon('close',16)+'</button>':'')+'</div>'
    }).join('')+'</div>'
    if(!r.start){
      if(n.host){
        body+=canLaunch(r)?button('start','Start '+(cfg.mode?'race':'convoy'),'flag','primary'):
          tip(n.pending.size?'Review join requests above.':r.drivers.length===1?'Invite another driver to start.':'Waiting for all drivers to get ready.')
      }else{
        body+=tip(modes[cfg.mode]+' · '+sections[cfg.sector].name+' · '+skies[cfg.sky]+' · '+weatherNames[cfg.weather])
        body+=button('ready',me.ready?'Cancel ready':'Ready up','flag',me.ready?'':'primary')
      }
      body+=adjust('car','Car',garage[s.vehicleId].name,'car')
      if(n.host){
        body+=adjust('mode','Mode',modes[cfg.mode],'flag')+adjust('sector','Start',sections[cfg.sector].name,'pin')+
          adjust('sky','Light',skies[cfg.sky],'sun')+adjust('weather','Weather',weatherNames[cfg.weather],'tune')+
          button('lock',r.locked?'Unlock party':'Lock party','duoKey','',r.locked?'Locked':'Open')
      }
      body+=tip('Non-contact driving. Course changes reset ready checks.')
    }else{
      if(!cfg.mode&&s.pair?.peer.active&&!s.finished)body+=button('regroup','Regroup','duo')
      body+=tip(modes[cfg.mode]+' · '+sections[cfg.sector].name+(n.latency?' · '+n.latency+' ms':''))
      if(n.host)body+=button('reset','Return everyone to lobby','restart')
      else if(s.finished)body+=tip('Stay connected for a rematch. The host can return everyone to the lobby.')
    }
    return stack(body+button('confirm',n.host?'End party':'Leave party','close'))
  }
}
