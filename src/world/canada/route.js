import {depots} from './depots.js'
// Stations in meters along the original driveline. Relief and signs are
// authored to this fictional compression of the westbound corridor.
export const stages=[
  ['Calgary Foothills','Prairie ranches'],
  ['Kananaskis and Canmore','Bow River'],
  ['Banff and Bow Valley','Wildlife corridor'],
  ['Lake Louise and Continental Divide','Glacial lakes'],
  ['Yoho and Golden','Kicking Horse Canyon'],
  ['Rogers Pass and Revelstoke','Columbia River']
].map(([name,label],i)=>({name,label,start:i*4000}))
export const landmarks=[
  [0,'Calgary Foothills','Head west through the ranches toward the Front Ranges.'],
  [34,'Prairie windpump','Watch for the steel windpump above the ranch fence on the right.','pump'],
  [238,'Mail depot','Look for the red timber depot and its bank of parcel lockers.','depot'],
  [680,'Jumpingpound Creek','Cross the first valley with the plains behind you.'],
  [738,'Creek truss','Drive between the red steel frames over Jumpingpound Creek.','truss'],
  [1068,'Creek post','Find the receiving office on the high bank past the creek.','depot'],
  [4050,'Kananaskis Falls','Find the cascade on the right past the timber rail.'],
  [5824,'Boat house','Look for a pair of canoes under the orange windsock.','depot'],
  [5840,'Bow River','Look across the turquoise water from the bridge.'],
  [6706,'Rescue base','Visit the rescue crew’s blue station in the forest.','depot'],
  [8880,'Banff railway','Look over the side of the arch toward the railway.'],
  [9412,'Wildlife crossing','Approach the forested overpass in the Bow Valley.'],
  [13996,'Lake Louise','Follow the lakeshore to the viewpoint on the viaduct.'],
  [15880,'Continental Divide','Leave Alberta for British Columbia.'],
  [17168,'Yoho high country','Watch the gondola cabins cross the snowy pass.'],
  [17456,'Weather lab','Find the weather instruments just above Wapta Lake.','depot'],
  [17770,'Kicking Horse Canyon','Cross above the river and the rail line.'],
  [18460,'Radar tower','The large white radome overlooks the canyon near Golden.','depot'],
  [20210,'Rogers snow shed','Drive through the avalanche gallery.'],
  [23432,'Columbia float dock','Look below the village for a high-wing floatplane moored beside the sailboats.','dock'],
  [23720,'Revelstoke','Follow the Columbia into the last bend.']
]
export const crossings=[9462,11682]
export const sheds=[20312,22162]
export const ranches=[112,329,1182,1840,2654,3608]
export const cabins=[8410,9790,12346,15548,21815,23380,23883,23941,24015]
export const pads=[...ranches,...cabins,...depots]
export const granaries=[[81,-22],[354,26],[1210,19],[1876,-23],[2694,26],[3571,-22]]
export const fireTowers=[[5632,19],[9539,24],[12031,19],[16862,21],[20277,16],[23202,21]]
export const marinas=[8779,12635,13945,14590,15662,17251,23454]
export const windpumps=[[56,17],[428,-19],[1248,-18],[1895,19],[2559,-21],[3625,-18]]
export const floatDocks=[8779,13945,17251,23454]
export const trussSpans=[[764,860],[5936,6024],[17904,18024],[22560,22656]]
export const railStations=[9124,17988]

// Keep the foundations and the approach from the road free of tree trunks.
export function landmarkClearing(d,l){
  if(l<0&&l> -47&&marinas.some(at=>d>at-52&&d<at+25))return true
  if(l>0&&l<23&&depots.some(at=>d>at-34&&d<at+14))return true
  if(l>0&&l<33&&fireTowers.some(([at])=>d>at-36&&d<at+12))return true
  return windpumps.some(([at,x])=>Math.abs(at-d)<10&&Math.abs(l-x)<7)||granaries.some(([at,x])=>Math.abs(at-d)<13&&Math.abs(l-x)<10)
}
// Banks expressed as positive distances to the left of the centerline.
// Bridge decks and abutments retain their original survey.
export const reaches=[
  [618,1122,56,23,'Jumpingpound Creek'],[2740,3210,83,49,'Ghost River'],
  [3780,4810,78,30,'Kananaskis'],[5660,6570,61,38,'Bow River'],
  [7460,7890,102,54,'Three Sisters'],[8550,9530,76,45,'Bow Valley'],
  [11160,11730,58,24,'Castle River'],[12380,12860,95,65,'Moraine Lake'],
  [13230,14728,119,99,'Lake Louise'],[15040,15800,98,58,'Divide Lake'],
  [16900,17420,73,41,'Wapta Lake'],[17510,18480,53,25,'Kicking Horse'],
  [19500,20060,68,33,'Golden'],[20490,21090,57,25,'Illecillewaet'],
  [21400,21950,87,34,'Beaver River'],[22430,22830,78,42,'Albert Canyon'],
  [23280,24400,73,47,'Columbia River']
]
