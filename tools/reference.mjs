import {readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
process.env.VITE_STRADA_WORLD='reference'
if(process.argv.includes('--test')){
  const files=readdirSync('tests').filter(f=>f.endsWith('.test.js')&&f!=='rockies.test.js').map(f=>'tests/'+f)
  const run=spawnSync(process.execPath,['--test','--test-concurrency=1',...files],{stdio:'inherit'})
  process.exitCode=run.status??1
}else{
  const {createServer}=await import('vite')
  const server=await createServer({server:{host:'127.0.0.1'}})
  await server.listen();server.printUrls()
}
