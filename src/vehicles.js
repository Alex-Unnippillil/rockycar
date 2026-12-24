// Stable save and asset keys. Numeric slots stay private to the simulation,
// replay codec and matching collision footprints.
import vehicles from './vehicles.json' with {type:'json'}
export const lineup=vehicles.slice(0,3)
export const localVehicles=vehicles.slice(3).map(v=>'Raven '+v.name)
export const starter=lineup.findIndex(v=>v.id==='kairo-s')
export function restoredCar(data){
  if(data?.vehicle!==undefined){
    const slot=lineup.findIndex(v=>v.id===data.vehicle||v.legacy===data.vehicle)
    return slot<0?starter:slot
  }
  const old=data?.car
  return Number.isInteger(old)&&lineup[old]?old:starter
}
export function carFile(slot,lite=false){
  if(!vehicles[slot]||!lite&&!lineup[slot])throw RangeError('Invalid vehicle slot')
  return vehicles[slot].id+(lite?'-lite':'')+'.car'
}
