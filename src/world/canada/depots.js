// The terrain worker, delivery bays and scoring all use the same stations.
// The launch is on a straight approach. Neither stop is on an abutment.
export const deliveries=[
  {name:'Prairie express',start:18,pickup:258,end:1088,from:'Mail depot',to:'Creek post',cargo:'Mail bags',gold:44},
  {name:'Bow River rescue',start:5554,pickup:5844,end:6726,from:'Boat house',to:'Rescue base',cargo:'Rescue kits',gold:51},
  {name:'Summit relay',start:17028,pickup:17476,end:18480,from:'Weather lab',to:'Radar tower',cargo:'Radio batteries',gold:59}
]
export const depots=deliveries.flatMap(({pickup,end})=>[pickup,end])
