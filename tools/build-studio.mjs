import { partyDemo } from '../src/studio-party-demo.mjs';
import { workspaceArchive } from './workspace-archive.mjs';
import {storyGate} from '../src/studio-story.mjs';
import {readFile,writeFile} from 'node:fs/promises';
import {bundleParts,pack,seedGame,installArt,readStudioFile} from '../src/studio-pack.mjs';
import {readArtwork,gameArtwork,includeMedia,missingArtwork} from '../src/studio-library.mjs';
import {postmark} from '../src/studio-post.mjs';
import {writeProject,readProject} from '../src/studio-world.mjs';
const read=(path,encoding='utf8')=>readFile(new URL('../'+path,import.meta.url),encoding);
const files=await Promise.all(bundleParts.map(p=>read(p,p.endsWith('.png')?'base64':'utf8')));
const lib=await readArtwork(async path=>JSON.parse(await read(path)));
const p=process.argv[3]==='--party'?readProject(partyDemo()):process.argv[3]==='--postmark'?postmark():process.argv[3]?readProject(readStudioFile(await readFile(process.argv[3],'utf8'))):null;
if(p)storyGate(p);
if(p&&missingArtwork(p,lib).length)throw Error('参照できない素材 '+missingArtwork(p,lib).join(' '));
const art=await includeMedia(p?gameArtwork(lib,p):lib,path=>read(path,'base64'));
let html=installArt(pack(files),art);
if(!p){
  const tools=await workspaceArchive();
  html=html.replace('<div hidden id="workData"></div>',()=>'<div hidden id="workData">'+tools+'</div>');
}
await writeFile(process.argv[2]||'JRPGEditor-Studio.html',p?seedGame(html,writeProject(p)):html);
if(p&&process.argv[4])await writeFile(process.argv[4],writeProject(p));
