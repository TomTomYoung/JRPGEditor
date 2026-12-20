import {readFile,writeFile} from 'node:fs/promises';
import {bundleParts,pack} from '../src/studio-pack.mjs';
const files=await Promise.all(bundleParts.map(p=>readFile(new URL('../'+p,import.meta.url),p.endsWith('.png')?'base64':'utf8')));
await writeFile(process.argv[2]||'DQ1Editor-Studio.html',pack(files));
