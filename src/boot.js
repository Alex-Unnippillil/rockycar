import {canada,world} from './world/world-registry.js'
import {sections} from './route.js'
import {launch} from './main.js'

if(!canada){
  const poster=document.getElementById('west')
  const img=poster.querySelector('img')
  poster.replaceWith(img)
  img.src='./plates/2.webp'
  document.querySelector('.divideLabel').hidden=true
  document.querySelector('.photoNote').hidden=false
  document.getElementById('plateName').textContent='Starting grid'
  document.getElementById('platePlace').textContent=sections[0].name
  document.title='Canadian Rocky Racer · '+world.name
  document.querySelector('.routeName').textContent=world.name
}
launch()
