import assert from 'node:assert/strict'
import {garage} from '../src/vehicles.js'
import {Drive,TICK} from '../src/drive.js'
import {LENGTH} from '../src/route.js'
const drive=new Drive()
drive.trafficEnabled=false
drive.weather=0
for(let id=0;id<garage.length;id++){
  drive.select(id);drive.reset(0);drive.toggleCruise()
  let steps=0
  while(!drive.finished&&steps<175000){
    drive.tick()
    assert(Number.isFinite(drive.d+drive.vel+drive.l)&&Math.abs(drive.l)<4.69)
    steps++
  }
  assert(drive.finished&&drive.d>=LENGTH-.01)
  console.log(drive.car.name,drive.d,'m',steps,'ticks',Math.round(steps*TICK),'seconds',Math.round(drive.peak),'km/h peak')
}
