import {canada,world} from './world/world-registry.js'
import {sections} from './route.js'
import {launch} from './main.js'

if(!canada){document.querySelector('#plates img').src='./plates/2.webp';document.getElementById('plateName').textContent='Starting grid'}
if(!canada){
  document.title='Canadian Rocky Racer · '+world.name
  document.querySelector('.routeName').textContent=world.name
}
document.getElementById('platePlace').textContent=sections[0].name
launch()
