/** Batch-only producer. No Git writes, credentials, model API, or gameplay modifications. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { makeArt, makeJob, makeSample, waterFrames, P, ART_VERSION, AIPAINT_COMMIT, AIPAINT_CORE_BLOB } from './overworld-art.mjs';
import { encodePNG, decodePNG, sha256, blit } from './overworld-png.mjs';
import { packRowMajor } from '../src/tileset-packer.mjs';
import { buildAtlasPixels } from '../src/tileset-atlas.mjs';
import { assertTileset } from '../src/tileset-validation.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'assets/tilesets/overworld');
const hashGit=b=>createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
export async function loadCore(){
  const dir=path.resolve(process.env.AIPAINT_DIR||path.join(root,'.cache/aipaint'));
  const source=path.join(dir,'src/core.js');let b;
  try{b=await fs.readFile(source);}catch(e){
    if(e.code!=='ENOENT')throw e;
    const url=`https://raw.githubusercontent.com/TomTomYoung/AIPaint/${AIPAINT_COMMIT}/src/core.js`;
    const r=await fetch(url,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(`AIPaint fetch: ${r.status}`);
    b=Buffer.from(await r.arrayBuffer());if(b.length>100000)throw Error('Unexpected core size');
  }
  if(hashGit(b)!==AIPAINT_CORE_BLOB)throw Error('AIPaint core Git blob hash mismatch');
  // Exact upstream bytes, stored as .mjs to avoid dependency on caller package.json.
  await fs.mkdir(path.dirname(source),{recursive:true});await fs.writeFile(source,b);const verified=path.join(dir,'verified-core.mjs');await fs.writeFile(verified,b);
  return import(pathToFileURL(verified).href);
}
export async function build(){
  const {PaintCore}=await loadCore(),art=makeArt(),pixelsById=new Map(),files=[];
  const prior=await fs.readFile(path.join(output,'production.json'),'utf8').catch(e=>{if(e.code==='ENOENT')return null;throw e;});
  if(prior){
    const current=JSON.parse(prior);
    if(current.status!=='candidate'||current.user_approved!==false)throw Error('Accepted batch is immutable');
    const inventory=JSON.parse(await fs.readFile(path.join(output,'inventory.json'),'utf8'));
    for(const f of inventory.files){
      if(f.path.startsWith('/')||f.path.split('/').includes('..'))throw Error('Unsafe inventory path');
      if(sha256(await fs.readFile(path.join(output,f.path)))!==f.sha256)throw Error('Batch has manual edits; preserve it and create a new revision');
    }
  }
  // Never destroy an existing batch directory. Atomic replacement is performed per file.
  const write=async (rel,bytes)=>{
    if(!/^[a-zA-Z0-9_./-]+$/.test(rel)||rel.split('/').includes('..'))throw Error('Unsafe output path');
    const dest=path.join(output,rel);await fs.mkdir(path.dirname(dest),{recursive:true});
    await fs.writeFile(dest+'.tmp',bytes);await fs.rename(dest+'.tmp',dest);
    files.push({path:rel,bytes:Buffer.byteLength(bytes),sha256:sha256(bytes)});
  };
  const json=(rel,value)=>write(rel,JSON.stringify(value,null,2)+'\n');
  for(const t of art){
    const job=makeJob(t),core=new PaintCore(job.source);
    for(const b of job.batches)core.applyBatch({...b,documentId:job.source.documentId});
    const r=core.composite(),project=core.exportProject();
    if(sha256(PaintCore.fromProject(project).composite().data)!==sha256(r.data))throw Error('Project round-trip mismatch');
    const colors=new Set();for(let p=0;p<r.data.length;p+=4)colors.add(Buffer.from(r.data.subarray(p,p+4)).toString('hex'));
    if(colors.size>job.checks.maxOpaqueColors)throw Error(`Palette limit: ${t.name}`);
    const png=encodePNG(16,16,r.data);if(sha256(decodePNG(png).pixels)!==sha256(r.data))throw Error('PNG round-trip mismatch');
    pixelsById.set(t.id,r.data);
    await write(`source/${t.name}.png`,png);
    await json(`projects/${t.name}.paint.json`,project);
    await json(`jobs/${t.name}.json`,job);
  }
  const layout=packRowMajor(art.map(t=>({id:t.id,name:t.name,tags:['overworld',t.terrain],group:t.group,
    note:t.ja,source:{kind:'aipaint',path:`source/${t.name}.png`,project:`projects/${t.name}.paint.json`,job:`jobs/${t.name}.json`},
    suggested_gameplay:{terrain:t.terrain}})),{tileWidth:16,columns:16});
  const animations=Array.from({length:16},(_,mask)=>({id:`water-${mask}`,frames:waterFrames(mask),durations_ms:[180,180,180,180],loop:true}));
  animations.push({id:'swamp',frames:[5,24,25],durations_ms:[260,260,260],loop:true});
  const manifest=assertTileset({format:'dq1editor-tileset',version:1,tileset_id:'overworld',name:'Overworld / Moss & Stone r001',
    tile_size:{width:16,height:16},atlas:{image:'atlas.png',width:layout.width,height:layout.height,margin:0,spacing:0,packing:'row-major'},
    tiles:layout.tiles,animations,autotiles:[{id:'water-edge',mode:'bitmask-4',members:Object.fromEntries(Array.from({length:16},(_,m)=>[String(m),waterFrames(m)[0]]))}],groups:[]});
  await json('manifest.json',manifest);
  const atlas=buildAtlasPixels(manifest,pixelsById);await write('atlas.png',encodePNG(atlas.width,atlas.height,atlas.pixels));
  await json('palette.json',{name:'Moss & Stone',colors:P});
  const sample=makeSample();await json('sample-map.json',sample);
  for(let frame=0;frame<4;frame++){
    const w=sample.width*16,h=sample.height*16,b=new Uint8ClampedArray(w*h*4);
    for(const c of sample.cells){const a=animations.find(a=>a.frames[0]===c.tile_id);const id=a?a.frames[frame%a.frames.length]:c.tile_id;blit(b,w,pixelsById.get(id),16,16,c.x*16,c.y*16);}
    await write(`preview/map-f${frame}.png`,encodePNG(w,h,b));
  }
  // Eight-column contact sheet, deliberately a preview rather than an import atlas.
  const cw=8*24,ch=Math.ceil(art.length/8)*24,contact=new Uint8ClampedArray(cw*ch*4);
  for(let i=0;i<contact.length;i+=4)contact.set([27,35,38,255],i);
  art.forEach((t,n)=>blit(contact,cw,pixelsById.get(t.id),16,16,(n%8)*24+4,Math.floor(n/8)*24+4));
  await write('preview/contact-sheet.png',encodePNG(cw,ch,contact));
  const repeatIds=[0,1,2,3,4,5,12,15],rw=4*52,rh=2*52,repeat=new Uint8ClampedArray(rw*rh*4);
  for(let i=0;i<repeat.length;i+=4)repeat.set([27,35,38,255],i);
  repeatIds.forEach((id,n)=>{for(let y=0;y<3;y++)for(let x=0;x<3;x++)blit(repeat,rw,pixelsById.get(id),16,16,(n%4)*52+2+x*16,Math.floor(n/4)*52+2+y*16);});
  await write('preview/repeat-3x3.png',encodePNG(rw,rh,repeat));
  await json('production.json',{format:'dq1editor-content-batch',version:1,batch:ART_VERSION,status:'candidate',user_approved:false,
    tiles:art.length,tile_size:16,base:12,variants:9,extra_animation_frames:5,shoreline_extra_frames:60,
    water_shapes:16,water_frames_per_shape:4,swamp_frames:3,
    producer:{name:'AIPaint PaintCore',version:'0.1.0',repo:'TomTomYoung/AIPaint',commit:AIPAINT_COMMIT,core_blob:AIPAINT_CORE_BLOB,execution:'Node.js headless shared core; not a live browser tab'},
    atlas_compiler:['src/tileset-packer.mjs','src/tileset-atlas.mjs'],
    verification:{project_roundtrip:true,png_rgba_roundtrip:true},
    limitations:['Four-neighbor shoreline does not encode diagonal inner corners.','Only overworld content in this batch.','No existing gameplay map, passability, event or monster changed.','This is a scoped batch producer, not a general GitHub Publisher.']});
  await json('inventory.json',{format:'dq1editor-asset-inventory',version:1,files:[...files].sort((a,b)=>a.path.localeCompare(b.path,'en'))});
  console.log(`Built ${art.length} chips, ${manifest.animations.length} animations, ${files.length} files in ${output}`);
  return manifest;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))build().catch(e=>{console.error(e);process.exitCode=1;});
