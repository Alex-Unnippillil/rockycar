// Stable save and asset keys. Numeric slots stay private to the simulation,
// replay codec and matching collision footprints.
import vehicles from './vehicles.json' with {type:'json'}
export const lineup=vehicles.slice(0,3)
// The first three garage entries also define the mechanical platforms.
export const garage=[...lineup,...vehicles.slice(6)]
export const platformFor=slot=>slot%lineup.length
export const proxyFor=slot=>slot<3?slot:slot+3
export const localVehicles=vehicles.slice(3,6).map(v=>'Raven '+v.name)
export const starter=lineup.findIndex(v=>v.id==='kairo-s')
export function restoredCar(data){
  if(data?.vehicle!==undefined){
    const slot=garage.findIndex(v=>v.id===data.vehicle||v.legacy===data.vehicle)
    return slot<0?starter:slot
  }
  const old=data?.car
  return Number.isInteger(old)&&lineup[old]?old:starter
}
export function carFile(slot,lite=false){
  if(!(lite?vehicles:garage)[slot])throw RangeError('Invalid vehicle slot')
  return (lite?vehicles:garage)[slot].id+(lite?'-lite':'')+'.car'
}
