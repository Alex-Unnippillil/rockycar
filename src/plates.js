import {canada,world} from './world/world-registry.js'
// Photo mode captures. Keep two decoded frames, never a pile of
// full-screen textures. The game starts the instant WebGL is ready.
import {asset} from './asset.js'
export const plates=canada?world.landmarks.filter((_,i)=>[0,2,3,5,6,8,9,10,11].includes(i)).map(([,name],i)=>[i+1,world.name,name,i===0?.43:.5]):[
  [2,'Starting grid','Lago di Sera',.47],
  [8,'Veylan Surge R','Passo delle Aquile',.73],
  [5,'Veylan Larch 6S','Passo delle Aquile',.50],
  [1,'Veylan Surge R','Passo delle Aquile',.42],
  [3,'Veylan Larch 6S','Passo delle Aquile',.56],
  [6,'Veylan Boreal 82','Passo delle Aquile',.50],
  [7,'Veylan Surge R','Passo delle Aquile',.54],
  [4,'Veylan Larch 6S','Passo delle Aquile',.57],
  [9,'Veylan Surge R','Passo delle Aquile',.51]
]
const key=world.key+'-plates'
export function showPlates(loader){
  const frames=loader.querySelectorAll('.plate')
  const note=loader.querySelector('.photoNote')
  if(frames.length!==2||!note)return ()=>{}
  const title=loader.querySelector('#plateName'),place=loader.querySelector('#platePlace')
  const counter=loader.querySelector('#plateIndex')
  const number=n=>String(n).padStart(2,'0')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let front=0,timer,closed=false,index=0
  // On quick repeat visits pick up the gallery where it left off.
  try{index=Number(localStorage.getItem(key))||0}catch{}
  if(!Number.isInteger(index)||index<0||index>=plates.length)index=0
  const queue=ms=>{if(!closed)timer=setTimeout(advance,ms)}
  function remember(){try{localStorage.setItem(key,String((index+1)%plates.length))}catch{}}
  async function advance(){
    if(closed||loader.hidden||loader.classList.contains('done'))return
    if(document.hidden){queue(980);return}
    const frame=frames[1-front]
    const [id,name,region,crop]=plates[index]
    frame.fetchPriority='low'
    frame.src=asset('./plates/'+(canada?'ca-':'')+id+'.webp')
    frame.style.objectPosition=(100*crop)+'% 50%'
    try{await frame.decode()}catch{
      // Slow networks can skip a plate without ever delaying the road.
      index=(index+1)%plates.length
      queue(1610);return
    }
    if(closed)return
    remember()
    frame.classList.add('visible')
    frames[front].classList.remove('visible')
    front=1-front
    if(!reduced)note.animate?.([{opacity:0},{opacity:1}],{duration:540,easing:'ease-out'})
    title.textContent=name;place.textContent=region
    counter.textContent=number(index+1)+' / '+number(plates.length)
    index=(index+1)%plates.length
    queue(reduced?6300:4380)
  }
  if(index===0){
    remember()
    index=1
    frames[0].addEventListener('error',()=>{clearTimeout(timer);queue(0)},{once:true})
    queue(frames[0].complete&&!frames[0].naturalWidth?0:3880)
  }else queue(0)
  return ()=>{
    closed=true;clearTimeout(timer)
    // The title fades over the first complete frame. Free decoded memory
    // after the dissolve, preserving the inline error message if needed.
    setTimeout(()=>{
      // A compatibility message still needs the current photograph behind it.
      for(const frame of frames)if(!loader.classList.contains('error')||!frame.classList.contains('visible'))frame.removeAttribute('src')
    },580)
  }
}
