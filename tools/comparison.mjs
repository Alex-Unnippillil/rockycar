import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const pairs=[
 [0,'Calgary Foothills','Ranch fencing, utility poles and a Highway 1 sign mark the start of the westbound drive.'],
 [4000,'Kananaskis and Canmore','The grade climbs beside the falls. Conifers take over from the foothills.'],
 [8000,'Banff and Bow Valley','Look for the canoe shop on the right and fresh double yellow lines through town.'],
 [12000,'The Lake Louise approach','Low cloud gathers ahead of the climb toward the Divide.'],
 [14000,'Glacial lakes','A glimpse of water through the trees on the left. The Lake Louise field photograph shows the view from above.'],
 [16000,'Yoho and Golden','The road straightens through a sunlit stand of firs just inside British Columbia.'],
 [20000,'Rogers Pass','Yellow chevrons mark the bend before the first snow shed.'],
 [23960,'Revelstoke','The final bend sits above a river valley in British Columbia.']
].map(([d,title,note])=>[d,title,note,'after-'+d+'.webp','before-'+d+'.webp'])
const field=[
 ['ranch',69,'Foothills','A ranch at the start','Power lines follow the westbound road above timber fences.'],
 ['falls',4040,'Falls','Kananaskis Falls','Water tumbles into the creek beside the right shoulder.'],
 ['bow',5946,'Bow River','Steel over turquoise water','An elevated view of the original truss and the new riverbed.'],
 ['river',9110,'Railway','Bow Valley crossing','A freight train passes beneath the stone arches.'],
 ['wildlife',9420,'Overpass','The wildlife crossing','A planted deck carries the tree line over both lanes.'],
 ['autumn',11900,'Autumn','Larch season','Warm foliage catches the afternoon sun.'],
 ['lake',14302,'Lake Louise','High above Lake Louise','The raised photo camera looks over the car toward the glacial lake.'],
 ['divide',15926,'Divide','Across the Divide','Westbound traffic passes the British Columbia marker.'],
 ['night',16248,'Night','Yoho after dark','Headlamps pick out the tunnel approach and the double yellow lines.'],
 ['snow',17168,'Snow','Winter in the high pass','Heavy snowfall with the Kairo S under the moving gondola.'],
 ['cockpit',17404,'Cockpit','From the driver’s seat','The Strix RS on a clear afternoon, with its rotating instruments and working mirrors.'],
 ['canyon',17904,'Canyon','Kicking Horse Canyon','Low sunlight reaches the elevated bridge as the valley narrows.'],
 ['shed',20259,'Snow shed','Avalanche gallery','The first covered section is just ahead in the trees.'],
 ['fog',20762,'Fog','Mountain fog','Low cloud reduces visibility over the cable-stayed crossing.'],
 ['rain',4102,'Rain','Rain along the creek','Heavy rain in the hood camera as the road passes the cascade.'],
 ['boats',8775,'Docks','Bow Valley moorings','Two small sailing boats share a timber float below the bend.'],
 ['lookout',12025,'Lookout','Timber lookout','A red-roofed fire tower overlooks the approach to Lake Louise.'],
 ['finish',23835,'Revelstoke','Sunset in Revelstoke','The Strix RS rounds the final bend in sunset light.']
].map(([id,d,tag,title,note])=>[d,title,note,id+'.webp',null,tag])
const template=await readFile('docs/viewer.template.html','utf8')
const logo=(await readFile('index.html','utf8')).match(/<div class="brand">(<svg.*?<\/svg>)/)[1]
await mkdir('temp',{recursive:true})
const paths=['docs/COMPARISON.html','temp/Canadian-Rocky-Racer-Comparison.html']
for(const [i,file] of paths.entries()){
 const items=structuredClone([pairs,field])
 for(const row of items.flat())for(const key of [3,4])if(row[key]){
   const link='screens/'+row[key]
   const buf=await readFile('docs/'+link)
   row[key]=i?'data:image/webp;base64,'+buf.toString('base64'):link
 }
 await writeFile(file,template.replace('<!--WORDMARK-->',logo).replace('/*DATA*/[]',()=>JSON.stringify(items)))
}
if(process.argv.includes('--check')){
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
 try{
  for(const file of paths)for(const [w,h] of [[1280,940],[393,852]]){
   const page=await browser.newPage({viewport:{width:w,height:h}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e))
   await page.goto(pathToFileURL(resolve(file)).href)
   const count=await page.evaluate(async()=>{
    let frames=0
    for(const [group,rows] of photos.entries()){
      for(const url of rows.flatMap(row=>row.slice(3,5)).filter(Boolean)){
        const img=new Image()
        img.src=url
        await img.decode()
        const [width,height]=group===0?[960,540]:[1600,900]
        if(img.naturalWidth!==width||img.naturalHeight!==height)throw Error('Capture dimensions')
        frames++
      }
    }
    return frames
   })
   assert.equal(count,34)
   await page.click('[data-part="0"]')
   assert.equal(await page.locator('#swipe').inputValue(),'0')
   await page.click('[data-part="50"]')
   await page.focus('#swipe');await page.keyboard.press('ArrowLeft')
   assert.equal(await page.locator('#swipe').inputValue(),'49')
   await page.evaluate(()=>{document.activeElement.blur();position(38)})
   await page.screenshot({path:'temp/compare-'+w+'.png',fullPage:true})
   await page.click('#next');assert.match(await page.locator('h1').innerText(),/Kananaskis/)
   await page.click('#field');await page.locator('#strip button').nth(6).click()
   assert.match(await page.locator('h1').innerText(),/Lake Louise/)
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   assert.deepEqual(errors,[]);console.log(file,w,count,'frames OK')
   await page.close()
  }
 }finally{await browser.close()}
}
