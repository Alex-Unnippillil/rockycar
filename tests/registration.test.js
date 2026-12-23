import {test} from 'node:test'
import assert from 'node:assert/strict'
import {provinces,region,savedPlate,registrationHeight} from '../src/registration.js'
import {Motor} from '../src/motor.js'
import {fullCar} from '../tools/coach-lod.mjs'

test('Province and front override restore together, invalid data falls back safely',()=>{
  const fallback={province:'AB',frontPlate:false}
  assert.deepEqual(savedPlate(),fallback)
  assert.deepEqual(savedPlate({province:'old',frontPlate:true}),fallback)
  assert.equal(provinces.length,10)
  assert.equal(new Set(provinces.map(p=>p.name)).size,10)
  assert.deepEqual(provinces.filter(p=>p.front).map(p=>p.code),['BC','MB','ON'])
  for(const p of provinces){
    assert.equal(region(p.code),p)
    assert.match(p.serial,/^[A-Z0-9]{3,4} [A-Z0-9]{3,4}$/)
    const province=p.code
    assert.deepEqual(savedPlate({province,frontPlate:1}),{province,frontPlate:p.front})
    for(const frontPlate of [true,false])assert.deepEqual(savedPlate({province,frontPlate}),{province,frontPlate})
  }
})

test('Each front carrier clears the nose, uses the same shader and survives plate changes',async()=>{
  for(let i=0;i<3;i++){
    const data=await fullCar(i)
    const car=new Motor(data,{},'',0)
    car.setPlate('ON',true)
    const mount=car.frontPlate,center=registrationHeight(i)
    assert.equal(mount.parent,car.shell)
    assert.equal(mount.material,car.material)
    const {position:p,finish:f,normal:n}=mount.geometry.attributes
    let back=-Infinity,count=0
    for(let j=0;j<p.count;j++){
      if(f.getX(j)!==12||n.getZ(j)>-.95)continue
      assert.ok(Math.abs(p.getX(j))<.1525&&Math.abs(p.getY(j)-center.y)<.0763)
      back=Math.max(back,p.getZ(j))
      count++
    }
    assert.ok(count>20)
    const b=data.body.attributes.position
    for(let j=0;j<b.count;j++){
      if(Math.abs(b.getX(j))<=.165&&Math.abs(b.getY(j)-center.y)<=.087)assert.ok(back+.01<b.getZ(j))
    }
    car.setPlate('NL',false)
    assert.equal(mount.visible,false)
    car.setPlate('BC',true)
    assert.equal(mount.visible,true)
    assert.equal(car.frontPlate,mount)
  }
})
