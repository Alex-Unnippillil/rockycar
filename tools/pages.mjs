// Run after vite build --base=./. Only the public, single-player client is published.
import {readFile, writeFile, copyFile} from 'node:fs/promises'
const path = 'dist/index.html'
const source = await readFile(path, 'utf8')
if (!source.includes('./assets/') || source.includes('solo-build')) throw Error('Run npm run build first')
await writeFile(path, source.replace('</head>', `  <meta name="solo-build" content="true">
  <meta property="og:title" content="Canadian Rocky Racer">
  <meta property="og:description" content="Drive 24 km from Calgary to Revelstoke in your browser.">
  <link rel="canonical" href="https://alex-unnippillil.github.io/rockycar/">
</head>`))
await writeFile('dist/.nojekyll', '')
for (const file of ['LICENSE','THREE-LICENSE.txt','QR-LICENSE.txt','src/fonts/Barlow-OFL.txt','src/fonts/Space-Grotesk-OFL.txt'])
  await copyFile(file, 'dist/'+file.split('/').pop())
