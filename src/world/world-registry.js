import {stages,landmarks} from './canada/route.js'
// Vite also substitutes this value in the inline worker. Node asset
// generators and test processes read the same selection at import time.
const id=import.meta.env?.VITE_STRADA_WORLD??globalThis.process?.env?.VITE_STRADA_WORLD
export const canada=id!=='reference'
export const world=canada?
  {id:'canada',name:'Canadian Rockies',key:'strada-canada',stages,landmarks,finish:'Revelstoke',suffix:'-ca'}:
  {id:'reference',name:'Passo Sera',key:'strada-passo-sera',suffix:''}
