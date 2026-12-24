import {test} from 'node:test'
import assert from 'node:assert/strict'
import {carFile,garage,proxyFor,lineup,restoredCar,starter} from '../src/vehicles.js'
import vehicles from '../src/vehicles.json' with {type:'json'}
import {existsSync} from 'node:fs'

test('Stable IDs restore playable cars and safely migrate legacy numeric selections',()=>{
  assert.equal(lineup[starter].id,'kairo-s')
  for(const [i,v] of lineup.entries()){
    assert.equal(restoredCar({vehicle:v.id}),i)
    assert.equal(restoredCar({vehicle:v.legacy}),i)
    assert.equal(restoredCar({car:i}),i)
  }
  for(const data of [null,{}, {car:-1},{car:3},{car:"1"},{vehicle:'retired',car:0},{vehicle:vehicles[5].id}]){
    assert.equal(restoredCar(data),starter)
  }
})

test('Every manifest key resolves to the published STR1 variants',()=>{
  assert.equal(new Set(vehicles.map(v=>v.id)).size,vehicles.length)
  for(const [i,v] of vehicles.entries()){
    for(const lite of i<lineup.length?[true,false]:[true]){
      const name=carFile(i,lite)
      assert.ok(name.startsWith(v.id)&&existsSync(new URL('../public/models/'+name,import.meta.url)))
    }
  }
  assert.equal(garage.length,6)
  for(const [i,v] of garage.entries()){
    assert.equal(restoredCar({vehicle:v.id}),i)
    assert.equal(carFile(i),v.id+'.car')
    assert.equal(carFile(proxyFor(i),true),v.id+'-lite.car')
    assert.ok(existsSync(new URL('../public/models/'+carFile(i),import.meta.url)))
  }
  assert.throws(()=>carFile(garage.length),RangeError)
})
