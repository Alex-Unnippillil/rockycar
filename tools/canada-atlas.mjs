// Replace local lettering while keeping the author's pictograms and the
// data pixels outside the label boxes. No system fonts are required.
import {readFile} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import {chromium} from 'playwright'
import {bridges,tunnels} from '../src/route.js'
import assert from 'node:assert/strict'
const spans=['JUMPINGPOUND CREEK','GHOST RIVER','BOW RIVER','BOW VALLEY','CASTLE RIVER','LAKE LOUISE','KICKING HORSE','GOLDEN','ILLECILLEWAET','ALBERT CANYON','COLUMBIA RIVER']
const bores=['FOOTHILLS','KANANASKIS','CANMORE','BOW VALLEY','LAKE LOUISE','THE DIVIDE','YOHO','FIELD','ROGERS PASS','MOUNT REVELSTOKE']
const shops=['BAKERY/MORNING LOAF','MARKET/VALLEY FOODS','GUIDES/SUMMIT','LODGE/BOW RIVER','FLORIST/FIREWEED','INN/TWO PINES','GIFTS/CEDAR','GROCER/WESTERN','COFFEE/NIGHT OWL','OUTFITTERS/CANYON','BOOKS/CHAPTERS WEST','GRILL/TRACKSIDE','HARDWARE/IRON PEAK','DINER/MILE ZERO','TRADING POST/CARIBOU','CYCLES/TRAILHEAD']
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
function ff(args,input){
 const p=spawnSync('ffmpeg',['-v','error','-threads','1','-filter_threads','1','-y',...args],{input,maxBuffer:64000000})
 if(p.status)throw Error(String(p.stderr))
 return p.stdout
}
const decoded=file=>ff(['-i',file,'-pix_fmt','rgba','-f','rawvideo','pipe:1'])
try{
 const page=await browser.newPage()
 await page.addScriptTag({content:(await readFile('src/sign-type.js','utf8')).replace('export function roadType','function roadType')})
 for(const [name,size,labels] of [['bridges',1536,spans],['tunnels',2048,bores],['villages',3072,shops]]){
   const path='public/surface/'+name,img=decoded(path+'.webp')
   assert.equal(img.length,size*size*4)
   const rects=await page.evaluate(({name,labels,bridges,tunnels})=>{
     const edits=[],white='#f6efdc'
     function draw(x,y,w,h,base,fn){
       const a=document.createElement('canvas');a.width=w;a.height=h
       const c=a.getContext('2d');c.fillStyle=base;c.fillRect(0,0,w,h)
       fn(c)
       const bytes=c.getImageData(0,0,w,h).data
       let data=''
       for(let i=0;i<bytes.length;i+=8192)data+=String.fromCharCode(...bytes.subarray(i,i+8192))
       edits.push({x,y,w,h,data:btoa(data)})
     }
     labels.forEach((title,i)=>{
       if(name==='bridges'){
         draw(384*Math.floor(i/3)+99,768+125*(i%3)+18,265,96,'#5b3d28',c=>{
           roadType(c,title,132,30,24,252,white,8)
           roadType(c,(bridges[i][1]-bridges[i][0])+' m',132,70,18,118,white)
         })
       }else if(name==='tunnels'){
         draw(512*Math.floor(i/4)+114,1536+124*(i%4)+22,372,96,'#0d3a62',c=>{
           roadType(c,title,186,30,33,356,white)
           roadType(c,'TUNNEL   '+(tunnels[i][1]-tunnels[i][0])+' m',186,74,18,310,white)
         })
       }else{
         const [category,label]=title.split('/')
         draw(i%8*384+4,1156+384*Math.floor(i/8),376,376,['#22413d','#553530','#183346','#762f24'][i%4],c=>{
           for(const j of [5,12]){
             c.strokeStyle=white;c.lineWidth=j===5?4:2;c.strokeRect(j,14+j,376-j*2,348-j*2)
           }
           roadType(c,category,188,82,44,267,white,13)
           roadType(c,label,188,208,125,329,white,7)
           c.fillStyle=white;c.fillRect(85,308,206,5)
         })
       }
     })
     if(name==='tunnels'){
       draw(1157,1808,221,77,'#06744c',c=>roadType(c,'EXIT',110,39,41,169,white))
       draw(1598,1633,138,54,'#f4f3e4',c=>roadType(c,'911',69,27,37,112,'#0d3a62'))
     }
     return edits
   },{name,labels,bridges,tunnels})
   for(const {x,y,w,h,data} of rects){
     const src=Buffer.from(data,'base64')
     for(let row=0;row<h;row++)
      src.copy(img,4*((y+row)*size+x),4*w*row,4*w*(row+1))
   }
   const out=path+'-ca.webp'
   ff(['-f','rawvideo','-s',size+'x'+size,'-pix_fmt','rgba','-i','pipe:0','-frames:v','1','-c:v','libwebp','-lossless','1','-compression_level','4',out],img)
   const verify=decoded(out)
   let mismatches=0
   for(let i=0;i<img.length;i++)if(img[i]!==verify[i]&&img[(i&~3)+3]!==0)mismatches++
   assert.equal(mismatches,0)
   console.log(name,rects.length,'localized plates, round-trip verified')
 }
}finally{await browser.close()}
