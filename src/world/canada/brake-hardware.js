// Millimeter profiles for the floating brake bell in art/coachwork.py.
// Share the original axle and pitch circle with the rotor. The plate is
// conical, so the shank runs under its face and the hex recess stops above it.
const ring=[[45.1,8.1],[51.8,8.1],[53.1,6.7],[53.1,3.7],[51.6,3.2],[50.9,0]]
export function makeButtons(lip){
  const v=[],i=[],pitchRadius=lip*.782*.432
  const sides=12
  for(let n=0;n<10;n++){
    const angle=n*Math.PI/5+.15
    const y=pitchRadius*Math.sin(angle),z=-pitchRadius*Math.cos(angle)
    const start=v.length/4
    for(const [j,[depth,r]] of ring.entries()){
      for(let k=0;k<(r?sides:1);k++){
        const a=angle+k*Math.PI/6
        const radius=r*.001*(j>=3&&k%2?Math.sqrt(.75):1)
        v.push(10*depth,1e4*(y+radius*Math.cos(a)),1e4*(z+radius*Math.sin(a)),j<4?5:2)
      }
    }
    for(let j=1;j<ring.length;j++){
      const row=start+(j-1)*sides
      for(let k=0;k<sides;k++){
        const a=row+k,b=row+(k+1)%sides
        if(j===ring.length-1)i.push(a,b,row+sides)
        else i.push(a,b,a+sides,b,b+sides,a+sides)
      }
    }
  }
  return {v,i}
}
