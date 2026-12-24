import {Box3,Frustum,Matrix4,Vector3} from 'three'

// A strip can be kilometres long but still count as one draw. Cache
// bounds in index order, including both edges of every shared row.
export function stripBounds(g,triangles,lower=false){
  const boxes=[],step=triangles*3
  const index=g.index.array,p=g.attributes.position,point=new Vector3()
  for(let i=0;i<index.length;i+=step){
    const box=new Box3(),end=Math.min(i+step,index.length)
    for(let k=i;k<end;k++)box.expandByPoint(point.fromBufferAttribute(p,index[k]))
    // The near relief shader buries its overlap below the road tiles.
    if(lower)box.min.y=Math.min(-10,box.min.y-.528)
    boxes.push(box)
  }
  return {boxes,step}
}

export class StripView {
  constructor(){
    this.vp=new Matrix4()
    this.frustum=new Frustum()
  }
  set(camera){
    this.frustum.setFromProjectionMatrix(this.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    // Leave room for the subpixel offsets of later still / photo samples.
    for(const plane of this.frustum.planes)plane.constant+=12
  }
  clip(g,{boxes,step},start=0,end=g.index.count){
    const hi=Math.min(end,g.index.count)
    let a=Math.floor(start/step),b=Math.ceil(hi/step)-1
    while(a<=b&&!this.frustum.intersectsBox(boxes[a]))a++
    while(b>=a&&!this.frustum.intersectsBox(boxes[b]))b--
    // Keep everything between the two ends, including switchbacks. No
    // index buffer uploads, additional mesh groups or per-frame bounds.
    const first=Math.max(start,a*step)
    if(b<a)g.setDrawRange(0,0)
    else g.setDrawRange(first,Math.min(hi,(b+1)*step)-first)
  }
}
