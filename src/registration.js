import {CanvasTexture,Vector2} from 'three'

// Heights measured in the undeformed Y-up shells. Front faces read in
// the opposite direction so the serial is legible from either side.
export function registrationHeight(variant){
  return new Vector2([.389,.407,.344,.428,.457,.475][variant],
                     [.35,.35,.35,.389,.426,.398][variant])
}

function alberta(ctx){
  const sky=ctx.createLinearGradient(0,0,0,384)
  sky.addColorStop(0,'#88bff0')
  sky.addColorStop(.25,'#fbfcf6')
  sky.addColorStop(.78,'#c7e3ec')
  sky.addColorStop(1,'#56cacf')
  ctx.fillStyle=sky
  ctx.fillRect(0,0,768,384)
  for(const [color,path] of [
    ['#aebfd3','M0 59L141 132L195 109L241 144L304 111L375 176L440 119L502 148L578 89L665 133L768 90V277H0Z'],
    ['#f5f9fc','M0 59L141 132L195 109L241 144L304 111L357 160L306 135L237 173L196 132L113 167Z'],
    ['#7c9ba8','M0 104L224 273L363 290L489 280L768 106V302H0Z'],
    ['#377375','M0 222L192 299L392 310L0 342Z'],
    ['#a79976','M768 216L620 298L492 315L768 395Z']]){
    ctx.fillStyle=color
    ctx.fill(new Path2D(path))
  }
  ctx.fillStyle='#ec6c90'
  for(let i=0;i<5;i++)ctx.beginPath(),ctx.arc(345+10*Math.sin(i*1.257),201+10*Math.cos(i*1.257),8,0,7),ctx.fill()
}

export function drawPlate(canvas){
  canvas.width=768
  canvas.height=384
  const ctx=canvas.getContext('2d')
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  function text(s,x,y,font,w,color='#153d78'){
    ctx.fillStyle=color
    ctx.font=font
    ctx.fillText(s,x,y,w)
  }
  alberta(ctx)
  text('Alberta',384,66,'italic bold 73px Georgia,serif',304)
  text('RKV',177,207,'bold 218px Arial,sans-serif',272)
  text('4826',558,207,'bold 218px Arial,sans-serif',349)
  ctx.font='bold 40px Arial,sans-serif'
  ctx.lineWidth=7
  ctx.strokeStyle='#fff'
  ctx.strokeText('Strong and Free',384,347,327)
  text('Strong and Free',384,347,ctx.font,327)
  ctx.lineWidth=6
  ctx.strokeStyle='#ffffffcc'
  ctx.beginPath()
  ctx.roundRect(7,7,754,370,23)
  ctx.stroke()
}

let enamel
export function plateTexture(){
  if(typeof document==='undefined')return null
  if(!enamel){
    const canvas=document.createElement('canvas')
    drawPlate(canvas)
    enamel=new CanvasTexture(canvas)
    enamel.anisotropy=4
  }
  return enamel
}
