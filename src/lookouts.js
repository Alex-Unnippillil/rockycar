import {canada,world} from './world/world-registry.js'
import {stageAt,sections,groundPoint,sidePoint,channel,heading} from './route.js'

// Each station gives the driver a short approach to the subject. World
// distance is always meters, including when the HUD displays miles.
export const lookouts=(world.landmarks??[
  [2226,'Lakeside village','Follow the waterfront past the bell tower and stone houses.'],
  [2984,'Island fortress','Look left across the water from the viaduct to Rocca dell’Airone.'],
  [4068,'Forest falls','The cascade drops into the creek on the right, beyond the timber rail.'],
  [8180,'San Luca square','Pass the church and fountain in the old center of San Luca.'],
  [8708,'Old harbour','Look toward the boats and the vaulted boatyard on the left.'],
  [14068,'High viaduct','Drive out of the trees onto the long crossing above Val di Rocca.'],
  [17168,'Gondola line','Watch the cabins cross above the snowy pass.'],
  [18160,'Observatory','Look left at the moving telescope inside the zinc dome.'],
  [20813,'Sunset crossing','Take the elevated curve along Costa d’Oro toward the coast.'],
  [23910,'Punta Stella','Roll into the final bend beside the lighthouse and its turning beacon.']
]).map(([d,name,description,view])=>({d,name,description,view,section:sections[stageAt(d)].name}))

// Compose scenic starts around the landmark. The parked car
// remains at the entry point and the camera can orbit without moving it.
export function landmarkView(site){
  const common={title:site.name,focus:0,aperture:0,overlook:true}
  if(site.view==='depot'){
    const at=site.d+20,radar=at>17000,tower=at>18000
    return {...common,bearing:heading(at),target:groundPoint(at,13.4,tower?7.34:radar?5.46:3.15),
      azimuth:.84,pitch:radar?.09:.138,radius:tower?27:radar?24:19.3,fov:radar?43:39}
  }
  if(site.view==='pump')return {...common,bearing:heading(56),target:groundPoint(56,17,7.3),
    azimuth:1.07,pitch:.17,radius:29,fov:42}
  if(site.view==='dock'){
    const d=23454,a=heading(d),water=channel(d),target=sidePoint(d,water.right-17)
    target.x-=Math.cos(a)*2.59+Math.sin(a)*21.62
    target.z+=Math.cos(a)*21.62-Math.sin(a)*2.59
    target.y=water.level+1.88
    return {...common,bearing:a,target,azimuth:2.27,pitch:.276,radius:24,fov:37}
  }
  if(site.view==='truss')return {...common,bearing:heading(764),target:sidePoint(764,0,3.4),
    azimuth:.038,pitch:.062,radius:19.3,fov:47}
}
