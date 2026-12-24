// Budgets expressed in world space. Only pixel density responds to frame
// time: the view of a hillside must not change when the GPU gets busy.
function preset(label,scale,pixels,mirror,probe,air,shadow,density,ahead,back,forest,crown,limbs,stone,verge){
  const road=Math.ceil(ahead/80)
  const rear=Math.ceil(back/80)
  const sight=Math.round(ahead*.908)
  return Object.freeze({label,scale,pixels,mirror,probe,air,shadow,density,ahead,back,forest,crown,limbs,stone,verge,road,rear,sight})
}
export const profiles=Object.freeze([
  //             size   pixel cap  road  cube air   sun   near    road rear wood 3D  forks rock plant
  preset('Auto',   0,    2100000, 0,     256,0,    0,     .87,    930,467, 734, 57,17.5,174,  1.07),
  preset('Low',    .74,  1630000, .344,  192,.72,  1280,  .68,    774,467, 568, 43,13.2,127,   .81),
  preset('Medium', .935, 2350000, .487,  256,.935, 1792,  .935,   935,467, 754, 64,18.3,188,  1.16),
  // High preserves the old Ultra resolution and reflection budget.
  preset('High',   1,    4020000, .64,   320,1,    2304,  1.,    1088,549, 924, 81,23.5,226,  1.37),
  preset('X-High', 1.067,5120000, .763,  384,1.14, 3072,  1.18,  1250,625,1082,102,31.0,282,  1.58),
  preset('Ultra',  1.17, 8294400, .875,  512,1.28, 3840,  1.38,  1410,709,1235,126,37.5,336,  1.83)
])
export const qualityNames=profiles.map(q=>q.label)
export function pixelBudget(index,adaptive,parked,dynamic=index===0){
  const view=profiles[index]||profiles[0]
  const ceiling=view.scale||1
  const driving=dynamic&&!parked
  const scale=driving?Math.min(ceiling,adaptive):ceiling
  let mirrorScale=view.mirror||(scale>.93?.463:.354)
  if(parked&&index!==1)mirrorScale=Math.max(mirrorScale,.712)
  // A wet road only samples the low frequencies of the reflection.
  // Scale this pass separately while protecting the finest preset at rest.
  if(driving&&scale<1)mirrorScale=Math.min(mirrorScale,.219+scale*.363)
  return {view,scale,mirrorScale,driving}
}

// Limit the offscreen buffers on high-DPI handsets, independently of photo export.
export function renderPixelCap(view,handheld){
  if(handheld&&view===profiles[0])return 1280000
  if(handheld&&view===profiles[1])return 960000
  return view.pixels
}

// Preserve automatic scaling when a dense display is already pixel-capped.
// Fixed oversampling stops at the GPU budget even on a large monitor.
export function screenScale(width,height,dpr,scale,maxPixels){
  const limit=Math.sqrt(maxPixels/(width*height))
  return Math.min(dpr*scale,limit*Math.min(1,scale))
}

// World placement, coverage and lens are independent of off-screen buffers.
// The light can cover 76 m with a 30 mm texel while the moving view is
// sub-HD. Changes are amortized at the next complete shadow publication.
export function effectPlan(view,scale,adaptive,exportPixels=0){
  const driven=adaptive&&!exportPixels
  const air=view.air||scale
  const detail=driven?Math.min(air,.545+scale*.471):air
  const atlas=driven&&scale<.88?Math.min(view.shadow,scale<.673?2560:3072):view.shadow
  const paint=driven&&scale<.896?Math.min(view.probe,scale<.673?224:288):view.probe
  return {detail,atlas,paint}
}

// A puddle projects a fixed patch of the world. Distance and rotation
// invalidate that projection ahead of the normal multi-frame cadence.
// Refresh one face of the body probe on a different frame. A shadow
// refresh can borrow the spare slot, unless motion forces a refresh.
export function reflectionSchedule(frame,skip,moving,busy,roadTravel,headingChange,paintTravel,roadAge,paintAge){
  if(!moving)return (Number(!skip||frame%2===0||roadTravel>1.636||headingChange>.072))|
    (Number(paintTravel>.38&&(!skip||frame%2===1||paintTravel>1.795))<<1)
  const road=roadTravel>3.1||headingChange>.052||roadAge>=4||roadAge>=3&&!busy
  const paint=paintTravel>3.77||paintTravel>.62&&(paintAge>=4||paintAge>=2&&!road&&!busy)
  return Number(road)|(Number(paint)<<1)
}

// One CPU-side buffer outside the visible corridor. Give faster cars a
// longer lead and never allocate speculative geometry when parked.
export function approachingChunk(d,velocity,width,view){
  if(!Number.isFinite(velocity)||Math.abs(velocity)<1)return null
  const at=Math.floor(d/width),offset=d-at*width
  const lead=Math.min(.85*width,12+.64*Math.abs(velocity))
  if(velocity>0)return width-offset<=lead?at+view.road+1:null
  return offset<=lead?at-view.rear-1:null
}

// A 12 cm guardrail fold no longer resolves once its projected size
// drops below a pixel. Zoomed photos and high-DPI views keep it longer.
export function railDetailDistance(height,fov){
  return Math.max(156,.06*height/Math.tan(Math.PI*fov/360))
}

// Keep the main pass at monitor cadence. Reproject only for small motions
// under one 60 Hz interval. Camera rotation is a quaternion dot product,
// so q and -q represent the same view. Missing history fails closed.
export function reusePavement(age,travel,side,yaw,alignment,zoom){
  return age>0&&age<.0165&&Math.abs(travel)<.92&&Math.abs(side)<.135&&
    Math.abs(yaw)<.019&&Math.abs(alignment)>.999967&&Math.abs(zoom)<.42
}

// At high refresh rates the projected surface remains valid for one more
// frame on straight sections. A skipped presentation, turn, wet weather
// transition or a lateral slide takes the ordinary refresh path instead.
export function steadyReflection(step,age,travel,side,yaw,alignment,zoom){
  return step>0&&step<.012&&age>0&&age<.025&&Math.abs(travel)<.76&&
    Math.abs(side)<.072&&Math.abs(yaw)<.009&&Math.abs(alignment)>.999986&&Math.abs(zoom)<.20
}

// A single cube face is refreshed on each accepted update. Force a new
// sample after 82 cm, a sideways slide or a gap in presentation.
export function keepProbe(step,age,travel,side){
  return step>0&&step<.012&&age>0&&age<.026&&Math.abs(travel)<.82&&Math.abs(side)<.104
}
