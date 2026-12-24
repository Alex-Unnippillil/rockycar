import test from 'node:test'
import assert from 'node:assert/strict'
import {newRoom,newTicket,roomText} from '../src/private-link.js'
import {PartyRoom,PartyRoad,startPosition,canLaunch,driverName,partyCode,validRoster,grace,partyFrame} from '../src/party-road.js'
import {PartyNet} from '../src/party-net.js'
import {Drive} from '../src/drive.js'
import {profiles,screenScale} from '../src/fidelity.js'
import {LENGTH} from '../src/route.js'
import {garage} from '../src/vehicles.js'
import {Renderer} from '../src/renderer.js'

const setup={sector:0,sky:1,weather:3,mode:1}
const driver=(name,car=4)=>({name,car,key:newTicket()})
const host=()=>new PartyRoom('Ridge',4,setup)
const guest=()=>driver('West',5)
const prefs={paints:garage.map(v=>v.tint),designs:garage.map(()=>[0,0,0])}
function grid(cars=[4,5,4,3]){
  const room=host()
  for(const [i,id] of cars.entries())if(i){
    room.admit(driver('R'+i,id))
    room.ready(i,true)
  }
  assert.ok(room.launch(100))
  return room
}
function build(r,seat){
  const car=new Drive(()=>{})
  car.select(r.drivers.find(d=>d.seat===seat).car)
  car.pair=new PartyRoad(seat,r)
  const position=startPosition(r,seat)
  car.reset(position.d,'pair');car.l=position.l
  return car
}
test('Invite codes round trip through links and manual entry. Names never insert markup',()=>{
  const code=newRoom()
  assert.equal(partyCode('https://example.test/drive/#party='+code),code)
  assert.equal(partyCode(roomText(code).toLowerCase()),code)
  assert.equal(partyCode(''), '')
  assert.equal(driverName('<b>Emile</b>'), 'bEmileb')
  assert.equal(driverName('  Naomi   47    '),'Naomi 47')
  assert.equal(driverName('x'.repeat(200)).length,16)
  assert.throws(()=>new PartyRoom('<img>',1,setup))
  assert.throws(()=>new PartyRoom('Good',1,{...setup,weather:99}))
})
test('Seats are reserved by ticket and only the public roster is shared',()=>{
  const room=host(),west=guest()
  assert.equal(room.check({...west,name:'<invalid>'}),'invalid')
  assert.equal(room.check({...west,car:6}),'invalid')
  assert.equal(room.check({...west,key:'spoof'}),'invalid')
  assert.equal(room.admit(west).seat,1)
  assert.equal(room.admit(west).seat,1)
  assert.equal(room.members.size,2)
  room.admit(driver('North'))
  room.admit(driver('East'))
  assert.equal(room.admit(driver('Fifth')),'full')
  const r=room.snapshot()
  assert.ok(validRoster(r))
  assert.ok(!JSON.stringify(r).includes(west.key))
  assert.ok(!validRoster({...r,drivers:[r.drivers[0],r.drivers[0]]}))
  assert.ok(!validRoster({...r,setup:{...r.setup,sector:6}}))
  assert.ok(!validRoster({...r,drivers:[{...r.drivers[0],name:'<img>'}]}))
  r.setup.weather=0
  assert.equal(room.setup.weather,3)
})
test('Locks, removal and admission cannot be bypassed by a stale request',()=>{
  const room=host(),a=guest()
  assert.equal(room.check(a),null)
  room.locked=true
  assert.equal(room.admit(a),'locked')
  room.locked=false
  room.admit(a)
  assert.ok(!room.remove(0,true))
  room.remove(1,true)
  assert.equal(room.check(a),'removed')
  assert.equal(room.admit(driver('New')).seat,1)
})
test('Ready checks and start gate reset on course changes, car changes and a rematch',()=>{
  const room=host(),a=guest()
  assert.ok(!room.launch(200))
  room.admit(a)
  assert.ok(!room.launch(200))
  room.ready(1,true)
  assert.ok(canLaunch(room.snapshot()))
  room.change({...setup,sector:1})
  assert.ok(!room.launch(200))
  room.ready(1,true)
  room.choose(1,4)
  assert.ok(!room.launch(200))
  room.ready(1,true)
  assert.ok(room.launch(200))
  assert.equal(room.start,3800)
  assert.ok(!room.change(setup))
  assert.ok(!room.choose(1,1))
  assert.equal(room.admit(driver('Late')),'started')
  room.reset()
  assert.equal(room.start,0)
  assert.ok(!room.launch(300))
  room.ready(1,true);room.launch(4000)
  assert.equal(room.round,2)
})
test('A dropped driver gets 45 seconds and can rejoin a locked race. The seat expires afterward',()=>{
  const room=host(),a=guest()
  room.admit(a);room.ready(1,true);room.launch(1000)
  room.locked=true
  room.drop(1,5000)
  assert.ok(!room.expire(5000+grace-1))
  assert.equal(room.admit(a).seat,1)
  assert.ok(room.members.get(1).online)
  room.drop(1,60000)
  assert.ok(room.expire(60000+grace))
  assert.equal(room.admit(a),'started')
  assert.ok(room.members.has(0))
})
test('Guests cannot start, reset, remove, admit, reassign or configure a host lobby',()=>{
  const net=new PartyNet({profile:driver('Host'),setup,events:{change(){},roster(){}}})
  const m=net.room.admit(guest())
  net.room.ready(m.seat,true)
  const c={raven:{seat:m.seat}}
  net.peers.set(m.seat,c)
  const prev=net.room.snapshot()
  for(const type of ['admit','lock','remove','reset','start','setup','roster'])net.fromGuest(c,{type,seat:0})
  assert.deepEqual(net.room.snapshot(),prev)
  net.fromGuest(c,{type:'car',seat:0,id:2})
  assert.equal(net.room.members.get(0).car,4)
  assert.equal(net.room.members.get(1).car,2)
  assert.equal(net.room.members.get(1).ready,false)
})
test('All six models move through the same validated format, including mixed and duplicate selections',()=>{
  for(const cars of [[4,5,4,3],[4,0,1,2]]){
    const room=grid(cars),r=room.snapshot(),carsOnRoad=cars.map((_,i)=>build(r,i))
    assert.equal(new Set(carsOnRoad.map(c=>[c.l,c.d].join())).size,4)
    for(const [i,s] of carsOnRoad.entries()){
      assert.ok(!s.toggleCruise())
      const f=s.pair.frame(s,prefs,5000,false)
      assert.ok(room.motion(i,1,f,5020))
      assert.equal(room.motion(i,1,f,5030),false)
      for(const [j,remote] of carsOnRoad.entries())if(i!==j)assert.ok(remote.pair.receive(i,f,5010))
    }
    for(const [i,s] of carsOnRoad.entries()){
      s.updateTraffic(.016)
      assert.equal(s.nearby.length,3)
      assert.equal(s.pair.solid,false)
      for(const p of s.nearby){
        assert.equal(p.vehicleId,cars[p.seat])
        assert.notEqual(p.seat,i)
        assert.ok(p.visualRide)
      }
      s.updateTraffic(2)
      assert.equal(s.nearby.length,0)
    }
    const g={data:garage,partners:new Map([[4,'one'],[2*garage.length+4,'two']])}
    assert.equal(Renderer.prototype.partner.call(g,{id:1,vehicleId:4,seat:0}),'one')
    assert.equal(Renderer.prototype.partner.call(g,{id:1,vehicleId:4,seat:2}),'two')
  }
})
test('Snapshots reject malformed input, remote impulses, stale clocks, wrong vehicles and impossible finishes',()=>{
  const room=grid(),r=room.snapshot(),a=build(r,1)
  const frame=()=>a.pair.frame(a,prefs,5000,false)
  const f=frame()
  assert.equal(partyFrame('no',5,5000),null)
  assert.equal(partyFrame(f,5,12000),null)
  assert.equal(partyFrame(f,4,5000),null)
  assert.ok(!room.motion(1,2,f,5000))
  const row=JSON.parse(f)
  row[22]=1
  assert.ok(!room.motion(1,1,JSON.stringify(row),5000))
  row[22]=0;row[25]=[[1,1,...Array(15).fill(0)]]
  assert.ok(!room.motion(1,1,JSON.stringify(row),5000))
  a.d=LENGTH;a.finished=true
  assert.ok(!room.motion(1,1,frame(),5020))
  assert.equal(room.members.get(1).finish,0)
})
test('Host records finish order once. Old snapshots cannot score after a rematch',()=>{
  const room=grid([4,5]),r=room.snapshot(),s=build(r,1)
  s.d=LENGTH;s.finished=true
  const f=t=>s.pair.frame(s,prefs,t,false)
  assert.ok(room.motion(1,1,f(333000),333000))
  const result=room.members.get(1).finish
  assert.equal(result,333000-room.start)
  assert.ok(room.motion(1,1,f(334000),334000))
  assert.equal(room.members.get(1).finish,result)
  s.pair.sync(room.snapshot())
  assert.equal(s.pair.standings(s)[0].seat,1)
  room.reset();room.ready(1,true);room.launch(340000)
  assert.ok(!room.motion(1,1,f(345000),345000))
  assert.equal(room.members.get(1).finish,0)
})
test('The Ultra budget accepts native 4K and still scales when the frame budget is tight',()=>{
  const ultra=profiles.at(-1)
  assert.equal(screenScale(3840,2160,1,ultra.scale,ultra.pixels),1)
  assert.ok(screenScale(3840,2160,1,.82,ultra.pixels)<.83)
  assert.ok(profiles[0].pixels<ultra.pixels)
})

test('Launch retains held controls without applying countdown time. A disconnect clears stale input',async()=>{
  const {Party}=await import('../src/party.js')
  const original=globalThis.document
  const flag={hidden:true,textContent:''}
  globalThis.document={getElementById:()=>flag}
  try{
    let clears=0
    const net={roster:{start:3600},clock:2800,offline:0}
    const app={state:{pair:{party:true}},step:.5,last:2450,audio:{cue(){}},invalidate(){},pacer:{reset(){}},
      renderPose:{reset(){}},clearInput(){clears++}}
    const party={app,net,locked:true}
    Party.prototype.tickGate.call(party)
    assert.equal(flag.textContent,'1')
    assert.equal(party.locked,true)
    net.clock=3600
    Party.prototype.tickGate.call(party)
    assert.equal(flag.textContent,'Go')
    assert.equal(clears,0)
    assert.equal(app.last,0)
    assert.equal(app.step,0)
    assert.equal(party.locked,false)
    net.offline=3700
    Party.prototype.tickGate.call(party)
    assert.equal(party.locked,true)
    assert.equal(clears,1)
  }finally{
    if(original)globalThis.document=original
    else delete globalThis.document
  }
})
