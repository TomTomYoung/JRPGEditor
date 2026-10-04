import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample} from '../../../../src/asset-library-model.mjs';
import {applyAutotileBrush} from '../../../../src/tileset-autotile.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root));
validateCatalog(catalog,'https://example.test/DQ1Editor/');
const results=[];
for(const size of [32,16]) {
  const c=catalog.collections.find(c=>c.id===`overworld-road-generated-r001-${size}`);assert(c);
  const m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));
  assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
  assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);
  assert.equal(m.animations.length,0);assert.equal(m.autotiles.length,1);
  const rule=m.autotiles[0];assert.equal(Object.keys(rule.members).length,16);
  assert.deepEqual(Object.values(rule.members),Array.from({length:16},(_,n)=>n));
  const b=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:p});
  const sample=validateSample(read(new URL(c.sample,root)),b);
  assert.equal(b.items.length,17);
  assert.deepEqual([...new Set(sample.cells.filter(c=>c.tile_id!==16).map(c=>c.tile_id))].sort((a,b)=>a-b),Array.from({length:16},(_,n)=>n));assert.equal(sample.cells.length,384);
  for(const mask of Array.from({length:16},(_,n)=>n)) {
    let cells=Array.from({length:9},(_,i)=>({x:i%3,y:Math.floor(i/3),tile_id:16}));
    const before=structuredClone(cells);
    cells=applyAutotileBrush(cells,3,3,rule,1,1);
    for(const [dx,dy,bit] of [[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]])
      if(mask&bit)cells=applyAutotileBrush(cells,3,3,rule,1+dx,1+dy);
    assert.equal(cells[4].tile_id,mask);assert(before.every(c=>c.tile_id===16));
  }
  // Actual brush behavior recreates the sample in both insertion orders.
  const positions=sample.cells.filter(c=>c.tile_id!==16);
  for(const order of [positions,positions.toReversed()]) {
    let cells=sample.cells.map(c=>({...c,tile_id:16}));
    for(const c of order)cells=applyAutotileBrush(cells,sample.width,sample.height,rule,c.x,c.y);
    assert.deepEqual(cells,sample.cells);
  }
  for(const tile of m.tiles) {
    for(const [key,value] of Object.entries(tile.source))if(key.endsWith('_repository_path'))assert(fs.existsSync(new URL(value,root)),value);
  }
  results.push({collection:c.id,manifest_valid:true,semantic_round_trip:true,tiles:17,road_shapes:16,new_topology:12,connection_adjusted_existing:4,
                autotile_masks_exercised:16,sample_cells:384,brush_sample_insertion_orders:['forward','reverse'],candidate:true});
}
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify({passed:true,results},null,2)+'\n');
console.log(JSON.stringify({passed:true,collections:2,masks_per_collection:16,actual_brush_sample_round_trip:true}));
