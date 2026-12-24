import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {encodeRanges} from '../src/world/canada/relief.js'
import {canada} from '../src/world/world-registry.js'

if(canada){
  const path=new URL('../public/models/ranges-ca.bin',import.meta.url)
  const bytes=Buffer.from(encodeRanges().buffer)
  if(process.argv.includes('--check'))assert.deepEqual(await readFile(path),bytes)
  else await writeFile(path,bytes)
  console.log('West and east ranges surveyed at',(bytes.length-4)/2,'positions')
}
