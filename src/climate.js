import {canada,world} from './world/world-registry.js'
import {altitude} from './route.js'
import {presets} from './world/canada/conditions.js'
import {smooth,tunnelShade} from './route.js'

// Distance fixes each rain band to the landscape. The player can double
// back through a front, or jump to a sector without waiting for a fade.
export const weatherNames=canada?['Changing','After rain','Heavy rain','Clear',...presets.map(p=>p[0])]:['Changing','After rain','Rain','Dry']
const front=(x,a,b,c,d)=>smooth(a,b,x)*(1-smooth(c,d,x))

export function climate(out,mode,d){
  let rain=0,cover=0,damp=1
  if(mode===0){
    // Cool air gathers beneath the canopy and again on the upper climb.
    // Mist arrives before the first drops. Pavement takes longer to dry.
    rain=.867*front(d,4440,4690,4970,5310)
       +.56*front(d,5760,6010,6510,6900)
       +front(d,12370,12910,13725,14310)
       +.39*front(d,18510,18780,19150,19660)
    cover=.912*front(d,4110,4700,5150,5790)
         +.665*front(d,5530,5950,6570,7380)
         +.966*front(d,11580,12870,13750,14920)
         +.475*front(d,18020,18610,19130,19890)
    damp=1-.725*front(d,7800,9250,11450,12520)-.822*front(d,14370,16600,17900,18670)
  }else if(mode===2){
    rain=1
    cover=.974
  }else if(mode===3){
    damp=0
  }
  let snow=0,fog=0,ice=0
  const season=out.season??0
  if(canada){
    if(mode===0){
      const divide=smooth(147,296,altitude(d))
      const clouds=front(d,19900,21000,22500,23900)
      rain=Math.max(rain,.48*clouds)
      cover=Math.max(cover,.56*clouds)
      fog=clouds*.21+(season===1?.16:0)
      if(season===2){
        snow=Math.min(1,.17+.66*rain+.29*divide)
        ice=.28+.19*divide+.14*Math.sin(d*.027)
        cover=Math.max(cover,.43);rain=0;damp=.52
      }
      if(season===3)damp=Math.max(damp,.67)
    }else if(presets[mode-4]){
      const row=presets[mode-4]
      ;[,rain,cover,damp,snow,fog,ice]=row
    }
  }
  const open=1-tunnelShade(d)
  out.snow=snow*open
  out.mountainFog=fog*open
  out.ice=ice*open
  out.coverage=Math.max(snow,season===2?.55:0)*open
  out.traction=1-.135*out.coverage-.224*out.ice
  out.wetness=damp
  out.rain=rain*(1-tunnelShade(d))
  out.cover=cover
  return out
}
