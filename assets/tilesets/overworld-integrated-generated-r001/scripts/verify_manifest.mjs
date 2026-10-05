import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample,filterAssets} from '../../../../src/asset-library-model.mjs';
import {resolveAnimationFrame} from '../../../../src/tileset-animation.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root));validateCatalog(catalog,'https://example.test/DQ1Editor/');
const config=read(new URL('source/integration.json',batch)),mapping=read(new URL('id-mapping.json',batch));
const rules=read(new URL('corner-layout-rules.json',batch)),layout=read(new URL('source/sample-layout.json',batch));
assert.equal(mapping.selected.length,344);assert.equal(mapping.aliases.length,55);assert.equal(mapping.retained_in_original_collections.length,13);
assert.equal(rules.editor_autotile_supported,false);assert.deepEqual(rules.corner_bits,{northwest:1,northeast:2,southeast:4,southwest:8});
const results=[];
for(const size of [32,16]){
 const c=catalog.collections.find(c=>c.id===`overworld-integrated-generated-r001-${size}`);assert(c);
 const m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));
 assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
 assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);assert.equal(m.animations.length,31);assert.equal(m.autotiles.length,2);
 const b=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:p}),sample=validateSample(read(new URL(c.sample,root)),b);
 assert.equal(b.items.length,172);assert.equal(filterAssets(b.items,{mode:'representatives'}).length,94);assert.equal(filterAssets(b.items,{mode:'animation'}).length,31);assert.equal(sample.cells.length,1728);
 assert.deepEqual(m.tiles.map(t=>t.id),config.tiles.map(t=>t.id));
 const sources=new Map();
 for(const t of m.tiles){
  assert(fs.existsSync(new URL(t.source.path,new URL(c.manifest,root))));
  for(const [key,value]of Object.entries(t.source))if(key.endsWith('_repository_path'))assert(fs.existsSync(new URL(value,root)),value);
  assert(!t.suggested_gameplay);assert.equal(t.source.new_image_generation,false);
  const rec=mapping.selected.find(x=>x.size===size&&x.target_id===t.id);assert(rec);
  const old=read(new URL(rec.upstream_manifest_repository_path,root));sources.set(old.tileset_id,old);
  const oldTile=old.tiles.find(x=>x.id===rec.upstream_id);assert(oldTile);assert.deepEqual(rec.upstream_source_metadata,oldTile.source);
  assert.equal(t.source.upstream_tile_id,rec.upstream_id);assert.equal(t.source.upstream_collection,rec.upstream_collection);
  if(size===16)assert.deepEqual(t.source.derived_from,{tileset_id:'overworld-integrated-generated-r001-32',tile_id:t.id,size:{width:32,height:32}});
 }
 for(const a of m.animations){
  const entries=a.frames.map(id=>mapping.selected.find(x=>x.size===size&&x.target_id===id));
  assert.equal(new Set(entries.map(x=>x.upstream_collection)).size,1);
  const old=sources.get(entries[0].upstream_collection).animations.find(x=>x.frames[0]===entries[0].upstream_id);assert(old);
  assert.deepEqual(entries.map(x=>x.upstream_id),old.frames);assert.deepEqual(a.durations_ms,old.durations_ms);assert.equal(a.loop,old.loop);
  const duration=a.durations_ms.reduce((x,y)=>x+y,0);let t=0;
  for(let f=0;f<a.frames.length;f++){assert.equal(resolveAnimationFrame(a,t),a.frames[f]);assert.equal(resolveAnimationFrame(a,t+a.durations_ms[f]-1),a.frames[f]);assert.equal(resolveAnimationFrame(a,t+duration),a.frames[f]);t+=a.durations_ms[f];}
  assert.equal(resolveAnimationFrame(a,duration),a.frames[0]);
 }
 for(const a of m.autotiles){
  assert.equal(a.mode,'bitmask-4');assert.equal(Object.keys(a.members).length,16);
  const entries=Object.values(a.members).map(id=>mapping.selected.find(x=>x.size===size&&x.target_id===id));
  const old=sources.get(entries[0].upstream_collection).autotiles[0];assert(old);
  for(let mask=0;mask<16;mask++)assert.equal(mapping.selected.find(x=>x.size===size&&x.target_id===a.members[mask]).upstream_id,old.members[mask]);
 }
 for(const area of layout.corner_areas){
  const rule=rules.families.find(x=>x.material_1===area.material);assert.deepEqual(area.mask_to_tile_id,rule.mask_to_tile_id);
  for(let y=0;y<area.size[1];y++)for(let x=0;x<area.size[0];x++){
   const v=area.vertices,mask=v[y][x]+2*v[y][x+1]+4*v[y+1][x+1]+8*v[y+1][x];
   const cell=sample.cells.find(c=>c.x===x+area.origin[0]&&c.y===y+area.origin[1]);assert(cell);
   if(mask===0)assert([0,1].includes(cell.tile_id));else assert.equal(cell.tile_id,rule.mask_to_tile_id[mask]);
  }
 }
 for(const cell of sample.cells)assert.deepEqual(Object.keys(cell).sort(),['tile_id','x','y']);
 results.push({collection:c.id,manifest_valid:true,semantic_round_trip:true,tiles:172,representatives:94,sample_cells:1728,source_id_mapping:true,animation_frames_and_timings_match_upstream:31,animation_boundary_checks:true,autotiles_match_upstream:2,corner_fixture_cells_checked:360,candidate:true,gameplay_not_applied:true});
}
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify({passed:true,results},null,2)+'\n');console.log(JSON.stringify({passed:true,collections:2,tiles:344,animation_definitions:62,autotile_definitions:4}));
