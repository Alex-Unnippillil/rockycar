import test from 'node:test'
import assert from 'node:assert/strict'
import {Drive,TICK} from '../src/drive.js'
import {clamp} from '../src/route.js'
import {canada} from '../src/world/world-registry.js'
import {Sprint,SprintBook,courses,medal} from '../src/sprints.js'
import {GateMarkers} from '../src/gate-markers.js'

test('Gate crossing uses the line intersection and grants a streak bonus only once',()=>{
  const events=[]
  const run=new Sprint({gates:[{d:10,l:0},{d:15,l:1},{d:20,l:-1,speed:90},{d:25,l:-1}]})
  const s={d:11,l:2,penalty:0,kmh:84,event:(name,e)=>events.push(e)}
  run.advance(s,9,-2)
  assert.equal(run.hits,0)
  s.started=true
  run.advance(s,9,-2)
  assert.equal(run.perfect,1)
  run.advance(s,12,-2)
  s.d=16;s.l=1
  run.advance(s,11,1)
  assert.equal(run.bonus,1.15)
  s.d=21;s.l=-1
  run.advance(s,16,-1)
  assert(events[2].slow)
  assert.equal(run.combo,0)
  s.d=26;s.l=2
  run.advance(s,21,2)
  assert(events[3].miss)
  assert.equal(run.hits,2);assert.equal(run.longest,2)
  assert.equal(s.penalty,5);assert.equal(events.length,4)
  assert.equal(medal(courses[0],courses[0].gold),'Gold')
  assert.equal(medal(courses[0],courses[0].gold*1.5),'Bronze')
})

test('No sprint clock before launch, traffic, cruise control or mid-run car switch',()=>{
  const s=new Drive()
  const course=courses[2]
  s.reset(course.start,'sprint')
  s.tick({turn:1,brake:1},.5)
  assert.equal(s.d,course.start);assert.equal(s.runTime,0)
  assert.equal(s.toggleCruise(),false)
  s.tick({throttle:1,brake:0,turn:0,hand:0})
  assert.equal(s.runTime,TICK)
  assert.equal(s.nearby.length,0)
  const id=s.carId
  s.select((id+1)%3)
  assert.equal(s.carId,id)
  s.recover()
  assert.equal(s.penalty,3)
  const flags=new GateMarkers()
  flags.update(s)
  assert(flags.visible&&flags.children[0].visible)
  assert(!flags.children[3].visible)
  s.d=course.end-20;s.sprint.index=course.gates.length
  flags.update(s)
  assert(!flags.children[0].visible&&flags.children[3].visible)
  s.reset(0,'drive')
  flags.update(s)
  assert.equal(s.sprint,null);assert(!flags.visible)
  assert(s.nearby.length>0)
})

test('Every Alpine sprint can be finished with each playable vehicle and records stay separate',{skip:!canada},()=>{
  const book=new SprintBook(true)
  for(const route of courses)for(const id of [0,1,2,3,4,5]){
    const s=new Drive()
    s.weather=0;s.select(id);s.reset(route.start,'sprint')
    assert.equal(book.best(route,s.car.id),0)
    assert(!book.finish(s))
    // Follow the same speed planner as the touring driver but aim for the
    // marked side of the lane. Use only steering, throttle and brake inputs.
    for(let i=0;i<90/TICK&&!s.finished;i++){
      const ctl=s.pace(),gate=s.sprint.next,l=gate?.l??0
      const target=l+(s.l-l)*clamp(((gate?.d??0)-s.d-12)/45,0,.9)
      ctl.turn=clamp((target-s.l)*.46-s.lat*.11,-.93,.93)
      s.tick(ctl)
    }
    const label=route.name+' · '+s.car.name
    assert(s.finished&&!s.wrecked,label)
    assert.equal(s.sprint.index,route.gates.length,label)
    assert(s.sprint.hits>=route.gates.length-1,label)
    const time=s.sprint.result(s)
    assert(time>10&&time<route.gold*1.53,label)
    assert(book.finish(s))
    s.runTime+=1
    assert(!book.finish(s))
    assert.equal(book.best(route,s.car.id),time)
  }
  assert.equal(Object.keys(book.records).length,36)
})

test('Series points use the fastest run in each car, with no extra points from repeat finishes',()=>{
  const book=new SprintBook(true),id='vesta-r'
  for(const [i,route] of courses.entries()){
    const s={finished:true,sprint:{route,result:()=>route.gold*(1+i%3*.21)},car:{id}}
    assert(book.finish(s))
    assert(!book.finish(s))
    if(i!==courses.length-1)assert.equal(book.standings(id).time,0)
  }
  assert.equal(book.standings(id).total,12)
  assert(book.standings(id).time>0)
  assert.equal(book.standings('kairo-s').total,0)
})
