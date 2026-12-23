import {copyFile} from 'node:fs/promises'
const frames=['ranch','falls','bow','wildlife','lake','snow','canyon','shed','finish']
for(const [i,name] of frames.entries())await copyFile('docs/screens/'+name+'.webp','public/plates/ca-'+(i+1)+'.webp')
