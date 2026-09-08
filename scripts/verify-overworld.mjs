/** Validation only: never executes artifact scripts or writes to Git. */
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { validateTileset } from '../src/tileset-validation.mjs';
import { resolveAnimationFrame } from '../src/tileset-animation.mjs';
import { makeArt, makeJob, MINIMUM_NAMES, waterFrames, AIPAINT_COMMIT, AIPAINT_CORE_BLOB } from './overworld-art.mjs';
import { decodePNG, sha256 } from './overworld-png.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export async function verify(directory=path.join(root,'assets/tilesets/overworld'),{replay=false}={}){
  const json=async rel=>JSON.parse(await fs.readFile(path.join(directory,rel),'utf8'));
  const manifest=await json('manifest.json'),inventory=await json('inventory.json'),production=await json('production.json');
  assert.deepEqual(validateTileset(manifest),[]);assert.equal(manifest.tiles.length,86);
  assert.equal(production.status,'candidate');assert.equal(production.user_approved,false);
  assert.equal(production.producer.commit,AIPAINT_COMMIT);assert.equal(production.producer.core_blob,AIPAINT_CORE_BLOB);
  assert.equal(inventory.format,'dq1editor-asset-inventory');assert.equal(inventory.version,1);
  const allowed=new Set(['inventory.json']);let total=0;
  for(const f of inventory.files){
    assert.match(f.path,/^[a-zA-Z0-9_./-]+$/);assert(!f.path.startsWith('/')&&!f.path.split('/').includes('..'));
    assert(/\.(png|json)$/.test(f.path));assert(!allowed.has(f.path));allowed.add(f.path);
    const data=await fs.readFile(path.join(directory,f.path));assert.equal(data.length,f.bytes);assert.equal(sha256(data),f.sha256);
    total+=data.length;if(data.length>16*1024*1024||total>16*1024*1024)throw Error('Artifact budget exceeded');
  }
  async function walk(dir,prefix=''){
    for(const e of await fs.readdir(dir,{withFileTypes:true})){
      assert(!e.isSymbolicLink(),'Symlink forbidden');const rel=prefix+e.name;
      if(e.isDirectory())await walk(path.join(dir,e.name),rel+'/');
      else{assert(e.isFile());assert(allowed.has(rel),`Unlisted artifact ${rel}`);}
    }
  }await walk(directory);
  for(const name of MINIMUM_NAMES)assert(manifest.tiles.some(t=>t.name===name));
  const art=makeArt();assert.deepEqual(manifest.tiles.map(t=>[t.id,t.name]),art.map(t=>[t.id,t.name]));
  const atlas=decodePNG(await fs.readFile(path.join(directory,'atlas.png'))),pixels=new Map();
  assert.equal(atlas.width,manifest.atlas.width);assert.equal(atlas.height,manifest.atlas.height);
  let PaintCore;if(replay)({PaintCore}=await (await import('./build-overworld.mjs')).loadCore());
  for(const tile of manifest.tiles){
    const image=decodePNG(await fs.readFile(path.join(directory,`source/${tile.name}.png`)));
    assert.equal(image.width,16);assert.equal(image.height,16);pixels.set(tile.id,image.pixels);
    const p=await json(`projects/${tile.name}.paint.json`),job=await json(`jobs/${tile.name}.json`);
    assert.deepEqual(job,makeJob(art.find(t=>t.id===tile.id)));
    assert.equal(p.schemaVersion,'paint-project/0.1');assert.equal(p.encoding,'rgba8-base64');
    assert.equal(p.width,16);assert.equal(p.height,16);assert(p.layers.length>=2);
    const flattened=new Uint8Array(1024);
    for(const l of p.layers){
      assert.equal(l.visible,true);assert.equal(l.opacity,1);const b=Buffer.from(l.pixels,'base64');assert.equal(b.length,1024);
      for(let i=0;i<1024;i+=4){assert(b[i+3]===0||b[i+3]===255);if(b[i+3])flattened.set(b.subarray(i,i+4),i);}
    }
    assert.equal(sha256(flattened),sha256(image.pixels));
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      const i=(y*16+x)*4,j=((tile.rect.y+y)*atlas.width+tile.rect.x+x)*4;
      assert.deepEqual(Array.from(image.pixels.subarray(i,i+4)),Array.from(atlas.pixels.subarray(j,j+4)));
      assert.equal(image.pixels[i+3],255);
    }
    if(PaintCore){
      const c=new PaintCore(job.source);for(const b of job.batches)c.applyBatch({...b,documentId:job.source.documentId});
      assert.equal(sha256(c.composite().data),sha256(image.pixels));
      assert.equal(sha256(PaintCore.fromProject(p).composite().data),sha256(image.pixels));
    }
  }
  const rule=manifest.autotiles[0];assert.equal(rule.mode,'bitmask-4');assert.equal(Object.keys(rule.members).length,16);
  for(let mask=0;mask<16;mask++){
    assert.equal(rule.members[mask],waterFrames(mask)[0]);
    const anim=manifest.animations.find(a=>a.id===`water-${mask}`);assert.deepEqual(anim.frames,waterFrames(mask));
    assert.equal(new Set(anim.frames.map(id=>sha256(pixels.get(id)))).size,4,'Each water shape has four different frames');
    for(let f=0;f<4;f++)assert.equal(resolveAnimationFrame(anim,180*f),anim.frames[f]);
    assert.equal(resolveAnimationFrame(anim,720),anim.frames[0]);
  }
  assert.equal(manifest.animations.length,17);
  // Full edge comparison is meaningful only when the two corner contexts agree.
  // Cardinal middle lanes are checked for ALL 4-neighbor combinations, all frames.
  const pixel=(id,x,y)=>pixels.get(id).slice((y*16+x)*4,(y*16+x)*4+4);
  let seamComparisons=0;
  for(let f=0;f<4;f++)for(let a=0;a<16;a++)for(let b=0;b<16;b++){
    const ai=waterFrames(a)[f],bi=waterFrames(b)[f];
    if((a&2)&&(b&8))for(let k=5;k<=10;k++){assert.deepEqual(pixel(ai,15,k),pixel(bi,0,k));seamComparisons++;}
    if((a&4)&&(b&1))for(let k=5;k<=10;k++){assert.deepEqual(pixel(ai,k,15),pixel(bi,k,0));seamComparisons++;}
    if((a&2)&&(b&8)&&(a&5)===(b&5))for(let k=0;k<16;k++)assert.deepEqual(pixel(ai,15,k),pixel(bi,0,k));
    if((a&4)&&(b&1)&&(a&10)===(b&10))for(let k=0;k<16;k++)assert.deepEqual(pixel(ai,k,15),pixel(bi,k,0));
  }
  for(const id of [0,12,13,4,21,22,23])for(let k=0;k<16;k++){
    assert.deepEqual(pixel(id,0,k),pixel(id,15,k));assert.deepEqual(pixel(id,k,0),pixel(id,k,15));
  }
  const sample=await json('sample-map.json');assert.equal(sample.format,'dq1editor-tileset-preview');
  assert.equal(sample.cells.length,sample.width*sample.height);
  for(const c of sample.cells){assert(pixels.has(c.tile_id));assert(!('terrain'in c)&&!('passable'in c)&&!('event'in c));}
  return {tiles:86,files:allowed.size,bytes:total,animations:17,waterMasks:16,seamComparisons,replayedWithAIPaint:replay};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2),dir=args.find(a=>!a.startsWith('--'));
  verify(dir?path.resolve(dir):undefined,{replay:args.includes('--replay')}).then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e);process.exitCode=1;});
}
