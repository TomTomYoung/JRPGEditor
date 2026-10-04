import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample,filterAssets} from '../../../../src/asset-library-model.mjs';
import {applyAutotileBrush} from '../../../../src/tileset-autotile.mjs';
import {resolveAnimationFrame} from '../../../../src/tileset-animation.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url);
const prefix='overworld-shoreline-animation-generated-r001';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root));
validateCatalog(catalog,'https://example.test/DQ1Editor/');
const results=[];
for(const size of [32,16]) {
  const c=catalog.collections.find(c=>c.id===`${prefix}-${size}`);assert(c);
  const m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));
  assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
  assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);
  assert.equal(m.animations.length,16);assert.equal(m.autotiles.length,1);
  const rule=m.autotiles[0];assert.deepEqual(Object.values(rule.members),Array.from({length:16},(_,n)=>n));
  const b=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:p});
  const sample=validateSample(read(new URL(c.sample,root)),b);
  assert.equal(b.items.length,65);assert.equal(sample.cells.length,360);
  assert.equal(filterAssets(b.items,{mode:'representatives'}).length,17);
  assert.equal(filterAssets(b.items,{mode:'animation'}).length,16);
  assert.equal(filterAssets(b.items,{mode:'all'}).length,65);
  const timing=[];
  for(let mask=0;mask<16;mask++) {
    const a=m.animations[mask];assert.deepEqual(a.frames,[mask,17+mask,33+mask,49+mask]);
    assert.deepEqual(a.durations_ms,[180,180,180,180]);assert.equal(a.loop,true);
    const times=[0,179,180,359,360,539,540,719,720,899,900,1440,1000000];
    for(const t of times)assert.equal(resolveAnimationFrame(a,t),a.frames[Math.floor((t%720)/180)]);
    timing.push({animation:a.id,boundary_times_ms:times,passed:true});
    let cells=Array.from({length:9},(_,i)=>({x:i%3,y:Math.floor(i/3),tile_id:16}));
    cells=applyAutotileBrush(cells,3,3,rule,1,1);
    for(const [dx,dy,bit] of [[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]])if(mask&bit)cells=applyAutotileBrush(cells,3,3,rule,1+dx,1+dy);
    assert.equal(cells[4].tile_id,mask);
    for(const id of a.frames)assert.equal(m.tiles.find(t=>t.id===id).source.mask,mask);
  }
  const positions=sample.cells.filter(c=>c.tile_id!==16);
  for(const order of [positions,positions.toReversed()]) {
    let cells=sample.cells.map(c=>({...c,tile_id:16}));
    for(const c of order)cells=applyAutotileBrush(cells,sample.width,sample.height,rule,c.x,c.y);
    assert.deepEqual(cells,sample.cells);
  }
  for(const tile of m.tiles)for(const [key,value] of Object.entries(tile.source))if(key.endsWith('_repository_path'))assert(fs.existsSync(new URL(value,root)),value);
  results.push({collection:c.id,manifest_valid:true,semantic_round_trip:true,tiles:65,new_frames:48,reused_static_frames:16,reused_grass:1,representatives:17,animation_filter:16,animations:16,timing,autotile_masks_exercised:16,sample_cells:360,brush_sample_insertion_orders:['forward','reverse'],candidate:true});
}
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify({passed:true,results},null,2)+'\n');
console.log(JSON.stringify({passed:true,collections:2,animations_per_collection:16,timing_boundary_checks:416,actual_brush_round_trip:true}));
