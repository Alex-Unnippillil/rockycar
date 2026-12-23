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
  ctx.fillStyle='#c94069'
  for(let i=0;i<5;i++){
    ctx.beginPath()
    ctx.arc(345+14*Math.sin(i*1.257),200+14*Math.cos(i*1.257),11,0,7)
    ctx.fill()
  }
  ctx.fillStyle='#ffe78e'
  ctx.beginPath()
  ctx.arc(345,200,6,0,7)
  ctx.fill()
}

// Original miniature passenger artwork. See docs/PLATES.md for references.
// A fixed, fictional registration keeps the texture deterministic in replays.
export const provinces=[
  ['AB','Alberta','RKV 4826','#153d78'],
  ['BC','British Columbia','B47 2CA','#164482'],
  ['MB','Manitoba','KVM 418','#1d3971'],
  ['NB','New Brunswick','KPV 246','#aa1b32'],
  ['NL','Newfoundland and Labrador','JXH 941','#253d83'],
  ['NS','Nova Scotia','HVL 381','#204887'],
  ['ON','Ontario','CVRK 718','#134981'],
  ['PE','Prince Edward Island','352 RKV','#006144'],
  ['QC','Quebec','AKV 72H','#182d63'],
  ['SK','Saskatchewan','427 NVR','#086043']
].map(([code,name,serial,ink])=>({code,name,serial,ink,front:['BC','MB','ON'].includes(code)}))
export const region=code=>provinces.find(p=>p.code===code)??provinces[0]
export function savedPlate(data){
  const p=region(data?.province)
  return {province:p.code,frontPlate:p.code===data?.province&&typeof data.frontPlate==='boolean'?data.frontPlate:p.front}
}

export function drawPlate(canvas,code){
  canvas.width=768
  canvas.height=384
  const c=canvas.getContext('2d')
  const {serial,ink}=region(code)
  const [left,right]=serial.split(' ')
  const rect=(color,...coords)=>{c.fillStyle=color;c.fillRect(...coords)}
  const shape=(color,path)=>{c.fillStyle=color;c.fill(new Path2D(path))}
  const band=(a,b,y,h)=>{
    const g=c.createLinearGradient(0,y,0,y+h)
    g.addColorStop(0,a)
    g.addColorStop(1,b)
    rect(g,0,y,768,h)
  }
  const text=(s,x,y,size,width,font='bold sans-serif',color=ink,outline=false)=>{
    c.font=font.replace(' ', ' '+size+'px ')
    c.fillStyle=color
    if(outline){
      c.lineWidth=7
      c.strokeStyle='#fafafa'
      c.strokeText(s,x,y,width)
    }
    c.fillText(s,x,y,width)
  }
  c.textAlign='center'
  c.textBaseline='middle'
  rect('#f9f9f5',0,0,768,384)
  let border='#c2c5bf',gap=68,mid=384,y=208
  switch(code){
    case 'BC':
      text('Beautiful British Columbia',384,62,48,646,'bold serif')
      rect('#284b94',334,167,100,67)
      for(let i=0;i<3;i++)rect('#fff',334,197+i*13,100,6)
      shape('#fff','M334 167L434 192V196L334 174ZM334 192L434 167V174L334 196Z')
      rect('#fff',334,178,100,7)
      rect('#fff',379,167,10,30)
      rect('#bd2337',334,180,100,4)
      rect('#bd2337',381,167,6,30)
      shape('#fabb35','M344 234L339 212L364 221L363 201L381 217L392 200L402 219L426 206L423 234Z')
      gap=119
      shape('#c22f32','M20 313Q384 300 748 313V321Q385 308 20 321Z')
      break
    case 'MB':
      band('#f4f9f3','#cbe7fa',74,186)
      shape('#21915b','M0 348V167L80 111L216 273L328 300L605 240L724 113L768 140V350Z')
      shape('#96dce3','M0 276L294 302L768 273V339H0Z')
      band('#ffe7a3','#e6a734',332,52)
      for(let i=0;i<95;i++)rect('#c59437',i*8,342+13*Math.sin(i),2,36)
      text('Friendly',280,55,45,164,'italic serif')
      text('Manitoba',483,55,56,223)
      shape('#30261e','M672 41Q692 12 716 32L739 36L739 57L727 51L721 70H712L710 53H683L680 70H672Z')
      break
    case 'NB':
      band('#82c9e6','#fff',0,111)
      shape('#d7a044','M0 101Q384 3 768 101V115Q384 12 0 115Z')
      shape('#fff','M0 115Q384 12 768 115V132H0Z')
      rect('#d6edf5',266,31,236,39)
      shape('#ae2d43','M352 31H416L407 39H362ZM368 29L383 11V29ZM388 11L407 29H388Z')
      text('New       Nouveau',384,50,21,236,'bold serif','#192c38')
      text('Brunswick',384,79,47,256,'bold serif','#192c38')
      text('C A N A D A',384,111,20,148,'bold sans-serif','#192c38')
      y=234
      gap=91
      break
    case 'NL':
      y=177
      gap=85
      shape('#688236','M376 289L385 206L391 207L385 289Z')
      shape('#a03b39','M381 211Q344 172 380 176Q405 149 411 185Q443 200 411 217L394 199Z')
      text('Newfoundland',384,298,39,286,'bold serif','#1b2023')
      text('and Labrador',384,337,37,244,'bold serif','#1b2023')
      break
    case 'NS':
      text('NOVA SCOTIA',384,57,52,388)
      shape('#abd9ec','M257 249L347 84L347 252ZM361 210V86L407 164V247ZM414 253V92L510 266Z')
      rect(ink,346,74,4,196)
      rect(ink,409,83,4,194)
      shape(ink,'M247 254L529 268L493 293L294 284ZM296 267L478 280L455 280Z')
      text("CANADA’S OCEAN PLAYGROUND",384,336,34,700)
      gap=260
      break
    case 'ON':
      text('ONTARIO',384,56,55,320,'bold serif')
      mid=422
      shape(ink,'M389 196L395 175L411 191L422 168L433 191L449 175L455 196L444 217H400ZM400 222H444V230H400Z')
      text('YOURS TO DISCOVER',384,336,34,404,'bold serif')
      border=ink
      gap=83
      break
    case 'PE':
      text('PRINCE EDWARD ISLAND',384,59,43,596)
      shape(ink,'M322 103H446V221Q441 266 384 295Q327 266 322 221Z')
      shape('#fff9df','M327 108H441V220Q438 262 384 287Q330 261 327 220Z')
      rect('#b42e28',328,109,112,52)
      shape('#f4c857','M345 121L356 116L369 128L409 131L422 120L418 136L411 138L421 151H399L398 141L371 140L365 152H346L356 136L343 133Z')
      shape(ink,'M333 242L378 224L437 235L417 249ZM389 210L401 174L418 171L431 208L417 216V234H407V215Z')
      rect('#c72536',112,319,17,36)
      rect('#c72536',168,319,17,36)
      shape('#c72536','M148 321L154 333L163 330L155 344H150V353H146V344H140L133 330L142 333Z')
      text('C A N A D A',384,337,42,267)
      border=ink
      gap=148
      break
    case 'QC':
      rect(ink,226,22,61,60)
      shape('#fff','M256 25Q236 48 254 61Q235 37 230 54L240 68L243 58L251 64L243 75L256 70L269 75L261 64L269 58L272 68L282 54Q277 37 258 61Q276 48 256 25Z')
      text('Québec',413,60,62,252)
      text('Je me souviens',384,338,44,387)
      gap=40
      border=ink
      break
    case 'SK':
      text('Saskatchewan',384,58,53,397,'bold serif')
      for(const x of [357,384,411]){
        rect('#b68029',x-2,139,4,138)
        for(let k=0;k<6;k++){
          const h=153+k*17
          shape('#d69c35','M'+x+' '+h+'l-10 -22v14l10 16l10 -16v-14Z')
        }
      }
      text('Land of Living Skies',384,340,38,376,'italic serif')
      gap=114
      break
    default:
      alberta(c)
      text('Alberta',384,66,76,304,'italic serif')
      text('Strong and Free',384,347,40,327,'bold sans-serif',ink,true)
      border='#ffffffcc'
      mid=345
  }
  const from=33,to=735
  for(const [s,x,w] of [[left,from,mid-gap/2-from],[right,mid+gap/2,to-mid-gap/2]]){
    c.shadowColor='#00000055'
    c.shadowOffsetY=3
    c.shadowBlur=3
    text(s,x+w/2,y,214,w)
    c.shadowColor='transparent'
  }
  c.lineWidth=5
  c.strokeStyle=border
  c.beginPath()
  c.roundRect(9,9,750,366,22)
  c.stroke()
}

// One texture for traffic, one reusable surface for the player, including
// its reflection. Changing the registration never allocates a GPU material.
let local,player
export function plateTexture(code){
  if(typeof document==='undefined')return null
  const tex=code?player:local
  const next=region(code).code
  if(tex?.name===next)return tex
  const canvas=tex?.image??document.createElement('canvas')
  drawPlate(canvas,next)
  const enamel=tex??new CanvasTexture(canvas)
  enamel.anisotropy=4
  enamel.name=next
  enamel.needsUpdate=true
  if(code)player=enamel
  else local=enamel
  return enamel
}
