import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseHTML} from 'linkedom'

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('The page, loader and menu share the Canadian Rocky Racer lockup',async()=>{
  const {document}=parseHTML(read('index.html'))
  assert.equal(document.title,'Canadian Rocky Racer')
  assert.match(document.querySelector('#world').getAttribute('aria-label'),/^Canadian Rocky Racer/)
  const brand=document.querySelector('#load .brand')
  assert.equal(brand.querySelector('svg').getAttribute('aria-label'),document.title)
  assert.ok(read('index.html').includes(read('brand/rocky-racer.svg').trim()))
  const previous=globalThis.document
  try{
    globalThis.document=document
    const icons=await import('../src/icons.js')
    assert.equal(icons.brand,brand.outerHTML)
  }finally{
    if(previous===undefined)delete globalThis.document
    else globalThis.document=previous
  }
})

test('The interface typefaces ship locally with the offline game',()=>{
  const styles=read('src/style.css')
  const faces=Array.from(styles.matchAll(/url\('\.\/fonts\/([a-zA-Z-]+\.woff2)\?inline'\)/g),m=>m[1])
  assert.equal(faces.length,3)
  assert.equal(new Set(faces).size,3)
  for(const face of faces){
    const file=readFileSync(new URL('../src/fonts/'+face,import.meta.url))
    assert.equal(file.toString('ascii',0,4),'wOF2')
  }
  for(const family of ['Barlow','Space-Grotesk'])assert.match(read('src/fonts/'+family+'-OFL.txt'),/SIL OPEN FONT LICENSE/i)
})

test('The app icon, loader and canvas navigation share a single accent',async()=>{
  const {routeRed}=await import('../src/palette.js')
  const {document}=parseHTML(read('index.html'))
  const favicon=decodeURIComponent(document.querySelector('link[rel=icon]').getAttribute('href').split(',')[1])
  assert.equal(favicon.trim(),read('brand/rocky-mark.svg').trim())
  assert.ok(favicon.includes(routeRed))
  assert.ok(read('brand/rocky-racer.svg').includes(routeRed))
  assert.ok(read('src/style.css').includes('--red:'+routeRed))
})
