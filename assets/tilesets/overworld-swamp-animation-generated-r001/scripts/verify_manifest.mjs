import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample,filterAssets} from '../../../../src/asset-library-model.mjs';
import {resolveAnimationFrame} from '../../../../src/tileset-animation.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url);
const prefix='overworld-swamp-animation-generated-r001';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root));validateCatalog(catalog,'https://example.test/DQ1Editor/');
const results=[];
for(const size of [32,16]) {
 const c=catalog.collections.find(c=>c.id===`${prefix}-${size}`);assert(c);
 const m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));
 assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
 assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);assert.equal(m.animations.length,1);assert.equal(m.autotiles.length,0);
 const b=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:p});
 const sample=validateSample(read(new URL(c.sample,root)),b);
 assert.equal(b.items.length,3);assert.equal(sample.cells.length,63);assert(sample.cells.every(c=>c.tile_id===0));
 assert.equal(filterAssets(b.items,{mode:'representatives'}).length,1);assert.equal(filterAssets(b.items,{mode:'animation'}).length,1);assert.equal(filterAssets(b.items,{mode:'all'}).length,3);
 const a=m.animations[0];assert.deepEqual(a.frames,[0,1,2]);assert.deepEqual(a.durations_ms,[300,300,300]);assert.equal(a.loop,true);
 const times=[0,299,300,599,600,899,900,1199,1200,1800,1000000];
 for(const t of times)assert.equal(resolveAnimationFrame(a,t),Math.floor((t%900)/300));
 for(const tile of m.tiles) {
  assert(fs.existsSync(new URL(tile.source.path,new URL(c.manifest,root))));
  for(const [key,value] of Object.entries(tile.source))if(key.endsWith('_repository_path'))assert(fs.existsSync(new URL(value,root)),value);
 }
 results.push({collection:c.id,manifest_valid:true,semantic_round_trip:true,tiles:3,new_frames:2,reused_f0:1,representatives:1,animation_filter:1,animations:1,timing:{animation:a.id,boundary_times_ms:times,passed:true},sample_cells:63,autotiles:0,candidate:true});
}
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify({passed:true,results},null,2)+'\n');
console.log(JSON.stringify({passed:true,collections:2,animations_per_collection:1,timing_boundary_checks:22}));
