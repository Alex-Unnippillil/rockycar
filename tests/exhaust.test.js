import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Motor,vehicleData} from '../src/motor.js'
import {outlets} from '../src/exhaust.js'

const original=globalThis.fetch,masters=[],proxies=[]
try{
  globalThis.fetch=async path=>new Response(await readFile(new URL('../public/'+path,import.meta.url)))
  for(let id=0;id<3;id++){
    masters.push(await vehicleData(id))
    proxies.push(await vehicleData(id,true))
  }
}finally{globalThis.fetch=original}

for(const data of masters){
  const {id,body,label}=data
  test(label+' has open, seated exhaust liners on the player model only',()=>{
    const car=new Motor(data,{},'',1),part=car.shell.getObjectByName('Rolled exhaust liners')
    assert.equal(part.material,car.material)
    assert.equal(new Motor(proxies[id],{},'',1).updateExhaust,undefined)
    const {position:p,normal:n}=part.geometry.attributes
    assert.ok(part.geometry.index.count/3<=640)
    const seen=new Set()
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
      const seat=outlets[id].find(([cx,cy,cz,r])=>{
        const d=Math.hypot(Math.abs(x)-cx,y-cy)
        return d>r*.90&&d<r*1.08&&Math.abs(z-cz)<15
      })
      assert.ok(seat)
      seen.add(Math.sign(x)*seat[0])
      assert.ok(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)<1e-5)
    }
    assert.equal(seen.size,2*outlets[id].length)
    const bent=body.clone()
    car.shell.geometry=bent
    car.updateExhaust()
    assert.ok(part.visible)
    const v=bent.attributes.position
    for(let i=0;i<v.count;i++)if(v.getZ(i)>2)v.setZ(i,v.getZ(i)-.021)
    car.updateExhaust()
    assert.equal(part.visible,false)
    car.shell.geometry=body
    car.updateExhaust()
    assert.ok(part.visible)
    bent.dispose()
  })
}
