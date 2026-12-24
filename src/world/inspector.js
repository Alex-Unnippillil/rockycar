import * as T from 'three'
import {widening,passingWidth,CHUNK,RAIL,PAVE,LENGTH,roadPoint,heading,clamp} from '../route.js'
import {weatherNames} from '../climate.js'
import {seasons} from './canada/conditions.js'
import {landmarks} from './canada/route.js'

const fields={
  distance:['Metres',0,LENGTH-1,1,0],weather:['Weather',weatherNames],
  season:['Season',seasons],sky:['Light',['Afternoon','Sunset','Night','Journey']],
  twilight:['Dusk',0,1,.01,0],azimuth:['Sun angle',-180,180,1,-31],
  fog:['Valley fog',0,100,1,0],snowLine:['Snow line',50,820,5,435],
  seed:['Range seed',1,65000,1,917],height:['Summit scale',.45,1.6,.05,1],
  roughness:['Rock relief',0,2,.05,.65],trees:['Tree detail',.35,1.15,.05,1],
  grass:['Grass detail',.3,1.15,.05,1],shadows:['Shadows',['Auto','1280','1536','1792','2048']],
  traffic:['Traffic',['Off','Sparse','Standard','Busy'],0,0,2],
  free:['Free camera',['Off','On']],up:['Height (m)',1,90,1,14],
  cross:['Lateral (m)',-65,65,1,0],back:['Behind (m)',-45,80,1,14],
  yaw:['Yaw',-180,180,1,0],pitch:['Pitch',-85,50,1,-22],
  mode:['Overlay',['None','Wireframe','Barrier lines','Chunk seams','LOD bands']]
}
export function readScene(data){
  if(data?.version!==1||data.world!=='canada'||!data.values)throw Error('Expected a Canadian scene version 1')
  const out={}
  for(const [k,[,range,max,step]] of Object.entries(fields)){
    const n=data.values[k],list=Array.isArray(range)
    if(!Number.isFinite(n)||n<(list?0:range)||n>(list?range.length-1:max)||
      (list||step===1)&&!Number.isInteger(n))throw Error('Invalid '+k)
    out[k]=n
  }
  return out
}
export const defaults=()=>Object.fromEntries(Object.entries(fields).map(([k,row])=>[k,row[4]??0]))
export function installInspector(app){
  const g=app.game,s=app.state
  let ui=null,active=false,params=defaults(),lines=null
  const controls={},text={}
  let stats,message,lastSeed='917/1/0.65'
  function make(tag,parent,props={}){
    const el=Object.assign(document.createElement(tag),props)
    parent.append(el);return el
  }
  function navigate(d){
    params.distance=clamp(Math.round(d),0,LENGTH-1)
    app.restart(params.distance,'drive')
    app.clearInput()
  }
  function scene(){return {version:1,world:'canada',values:{...params}}}
  function resetLayers(){
    if(lines){g.scene.remove(lines);lines.geometry.dispose();lines.material.dispose();lines=null}
    for(const k of ['road','hard','hill','sign'])g.materials[k].wireframe=false
    g.valley.material.wireframe=false
  }
  function layers(mode){
    resetLayers()
    if(mode===1){
      for(const k of ['road','hard','hill','sign'])g.materials[k].wireframe=true
      g.valley.material.wireframe=true
    }else if(mode>1){
      const points=[],col=[]
      function segment(a,b,colour){
        points.push(...a.toArray(),...b.toArray())
        const c=new T.Color(colour).toArray();col.push(...c,...c)
      }
      const base=Math.floor(s.d/CHUNK)*CHUNK
      if(mode===2)for(let d=base-80;d<base+384;d+=2){
        for(const x of [-RAIL,RAIL])segment(roadPoint(d,x+Math.sign(x)*widening(d),.96),roadPoint(d+2,x+Math.sign(x)*widening(d+2),.96),0xff8a31)
      }
      if(mode===3)for(let d=base-80;d<base+600;d+=CHUNK)segment(roadPoint(d,-9,.09),roadPoint(d,9,.09),0x61fff5)
      if(mode===4)for(const [range,c] of [[g.view.limbs,0x8af8cf],[g.view.crown,0xffc453],[g.view.forest,0xff705e]]){
        for(let i=0;i<128;i++){
          const at=j=>roadPoint(s.d+Math.cos(j*Math.PI/64)*range,Math.sin(j*Math.PI/64)*range,.3)
          segment(at(i),at(i+1),c)
        }
      }
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
      lines=new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,depthTest:false,depthWrite:false}))
      lines.layers.set(7);lines.renderOrder=300;g.scene.add(lines)
    }
  }
  function apply(jump=false){
    const p=params
    s.spacingFactor=[1,.55,1,1.4][p.traffic]
    if(jump)navigate(p.distance)
    s.trafficEnabled=p.traffic!==0;s.updateTraffic(0)
    for(const k in controls){
      controls[k].value=String(p[k]);if(text[k])text[k].textContent=String(p[k])
    }
    const key=[p.seed,p.height,p.roughness].join('/')
    if(lastSeed!==key){g.valley.rebuild(p);lastSeed=key}
    const rig=g.rig
    s.season=rig.season=p.season
    s.weather=rig.weather=p.weather
    rig.style=['afternoon','sunset','night','journey'][p.sky]
    rig.twilight=p.sky===0?p.twilight:null
    rig.azimuth=p.azimuth*Math.PI/180;rig.snowLine=p.snowLine;rig.extraFog=p.fog*.00013
    g.nature.treeScale=p.trees;g.nature.grassScale=p.grass
    g.debugShadow=[0,1280,1536,1792,2048][p.shadows]
    g.sunCache.resolution=g.debugShadow||g.view.shadow
    g.debugCamera=p.free?p:null
    layers(p.mode)
    g.force=true;app.invalidate()
    if(window.show)window.show(s.d,rig.style,g.camIndex)
  }
  function init(){
    ui=make('aside',document.body,{id:'rockies-tools',ariaLabel:'Scene inspector'})
    const bar=make('header',ui)
    make('strong',bar,{textContent:'ROCKIES  /  SCENE'})
    make('button',bar,{textContent:'Close  F8',onclick:toggle})
    stats=make('div',ui,{className:'readout'})
    const area=make('div',ui,{className:'scroll'})
    const select=make('select',area,{ariaLabel:'Scenic starts'})
    select.add(new Option('Jump to a landmark',''))
    landmarks.forEach(([d,name])=>select.add(new Option(name,d)))
    select.onchange=()=>{if(select.value!==''){params.distance=Number(select.value);apply(true);select.value=''}}
    for(const [key,[label,min,max,step]] of Object.entries(fields)){
      if(['weather','seed','free','mode'].includes(key))
        make('h4',area,{textContent:{weather:'Atmosphere',seed:'Terrain and detail',free:'Camera',mode:'Survey'}[key]})
      const row=make('label',area);make('span',row,{textContent:label})
      const list=Array.isArray(min)
      const control=controls[key]=make(list?'select':'input',row,{name:key})
      if(list)min.forEach((item,i)=>control.add(new Option(item,i)))
      else{
        const num=['distance','seed'].includes(key)
        Object.assign(control,{type:num?'number':'range',min,max,step})
        if(!num)text[key]=make('output',row)
      }
      control.onchange=()=>{
        params[key]=clamp(Number(control.value)||0,list?0:min,list?min.length-1:max)
        if(list||step===1)params[key]=Math.round(params[key])
        if(key==='twilight')params.sky=0
        if(key==='season')params.snowLine=[435,385,130,331][params.season]
        apply(['traffic','distance'].includes(key))
      }
      if(control.type==='range')control.oninput=()=>text[key].textContent=control.value
    }
    make('small',area,{textContent:'Pavement '+(PAVE*2)+' to '+((PAVE+passingWidth)*2).toFixed(1)+' m · Tapers at bridges, tunnels and towns. Use Weather to change the road surface.'})
    const footer=make('footer',ui)
    const upload=make('input',ui,{type:'file',accept:'.json',hidden:true})
    upload.onchange=async()=>{
      try{
        const f=upload.files[0];if(!f||f.size>32768)throw Error('Choose a small scene file')
        params=readScene(JSON.parse(await f.text()));apply(true)
        message.textContent='Scene restored'
      }catch(e){message.textContent=e.message}
      upload.value=''
    }
    make('button',footer,{textContent:'Reset',onclick:()=>{params=defaults();params.distance=Math.floor(s.d);apply(true)}})
    make('button',footer,{textContent:'Import',onclick:()=>upload.click()})
    make('button',footer,{textContent:'Export JSON',onclick:()=>{
      const a=document.createElement('a')
      a.download='Rockies-'+params.distance+'.json'
      a.href=URL.createObjectURL(new Blob([JSON.stringify(scene(),null,2)],{type:'application/json'}))
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
    }})
    message=make('output',ui)
  }
  function toggle(){
    if(!active&&(s.pair||s.competing||s.racing||s.sprint||app.menu.page||app.saving))return
    if(!ui)init()
    active=!active
    ui.hidden=!active
    app.clearInput();app.last=0
    if(active){
      params.distance=Math.floor(s.d);params.weather=app.prefs.weather
      params.season=app.prefs.season;params.traffic=app.prefs.traffic?2:0
      params.sky=[3,0,1,2][app.prefs.sky]
      apply()
    }else{
      resetLayers();g.debugCamera=null;g.debugShadow=0
      g.sunCache.resolution=g.view.shadow
      if(lastSeed!=='917/1/0.65')g.valley.rebuild(defaults())
      lastSeed='917/1/0.65';params=defaults()
      g.nature.treeScale=g.nature.grassScale=s.spacingFactor=1
      g.rig.twilight=g.rig.snowLine=g.rig.azimuth=g.rig.extraFog=null
      g.force=true;app.applyPrefs()
    }
  }
  addEventListener('keydown',event=>{
    if(event.code==='F8'||active&&event.code==='Escape'){
      event.preventDefault();event.stopImmediatePropagation();if(!event.repeat)toggle()
    }else if(active&&!ui.contains(event.target))event.stopImmediatePropagation()
  },true)
  return {get open(){return active},scene,refresh(ms){
    if(!active)return
    const info=g.r.info
    stats.textContent='Chunk '+g.index+'  /  '+g.chunks.size+' loaded  /  '+g.landscape.next.length+' queued\n'+
      info.render.calls+' calls  ·  '+info.render.triangles.toLocaleString('en-CA')+' triangles\n'+
      info.memory.textures+' textures  ·  '+info.memory.geometries+' geometries  ·  '+ms.toFixed(1)+' ms CPU'
  }}
}

export function setCamera(camera,d,p){
  roadPoint(d-p.back,p.cross,p.up,camera.position)
  camera.rotation.set(p.pitch*Math.PI/180,-heading(d)-p.yaw*Math.PI/180,0,'YXZ')
  camera.fov=58;camera.near=.17
}
