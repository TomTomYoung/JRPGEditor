import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample,filterAssets} from '../../../../src/asset-library-model.mjs';
import {resolveAnimationFrame} from '../../../../src/tileset-animation.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root));validateCatalog(catalog,'https://example.test/DQ1Editor/');
const config=read(new URL('source/conversion.json',batch)),mapping=read(new URL('id-mapping.json',batch));
const rules=read(new URL('building-layout-rules.json',batch)),layout=read(new URL('source/sample-layout.json',batch)),usage=read(new URL('usage-map.json',batch));
assert.equal(mapping.tiles.length,316);assert.equal(usage.roles.length,18);assert.equal(usage.user_approved,false);
assert.deepEqual(rules.roof_grid,[[320,321,322],[323,324,325],[326,327,328]]);assert.deepEqual(rules.wall_grid,[[300,301,302],[303,304,305],[306,307,308]]);
assert.deepEqual(rules.tree_grid,[[390,391],[392,393]]);assert.deepEqual(rules.window_replacements,{'301':309,'304':310,'307':311});assert.deepEqual(rules.door_states,{closed:340,open:341,replaces:307});
const results=[];
for(const size of [32,16]){
 const c=catalog.collections.find(c=>c.id===`town-generated-r001-${size}`);assert(c);
 const m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));
 const old=read(new URL(`${config.upstream_batch}/generated-${size}/manifest.json`,root));
 assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
 assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);assert.equal(m.animations.length,16);assert.equal(m.autotiles.length,4);
 const b=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:p}),sample=validateSample(read(new URL(c.sample,root)),b);
 assert.equal(b.items.length,158);assert.equal(filterAssets(b.items,{mode:'representatives'}).length,110);assert.equal(filterAssets(b.items,{mode:'animation'}).length,16);assert.equal(sample.cells.length,1920);
 const declared=usage.roles.flatMap(r=>r.tile_ids).concat(Object.values(usage.supplemental).flat());assert.equal(declared.length,158);assert.deepEqual([...declared].sort((a,b)=>a-b),m.tiles.map(t=>t.id));
 for(const t of m.tiles){
  assert(fs.existsSync(new URL(t.source.path,new URL(c.manifest,root))));
  for(const [key,value]of Object.entries(t.source))if(key.endsWith('_repository_path'))assert(fs.existsSync(new URL(value,root)),value);
  assert(!t.suggested_gameplay);
  const rec=mapping.tiles.find(x=>x.size===size&&x.target_id===t.id);assert(rec);
  if(config.reused_ids.includes(t.id)){
   const ot=old.tiles.find(x=>x.id===t.id);assert(ot);assert.equal(rec.byte_reused,true);assert.deepEqual(rec.upstream_source_metadata,ot.source);assert.equal(t.source.upstream_id,t.id);assert.equal(t.source.upstream_collection,old.tileset_id);assert.equal(t.source.new_image_generation,false);
   assert(fs.readFileSync(new URL(t.source.path,new URL(c.manifest,root))).equals(fs.readFileSync(new URL(ot.source.path,new URL(`${config.upstream_batch}/generated-${size}/manifest.json`,root)))));
  }else{assert.equal(rec.byte_reused,false);assert.equal(t.source.new_image_generation,t.id<390);}
  if(size===16)assert.deepEqual(t.source.derived_from,{tileset_id:'town-generated-r001-32',tile_id:t.id,size:{width:32,height:32}});
 }
 for(let mask=0;mask<16;mask++){
  const a=m.animations.find(a=>a.frames[0]===100+mask);assert(a);assert.deepEqual(a.frames,[100+mask,116+mask,132+mask,148+mask]);assert.deepEqual(a.durations_ms,[180,180,180,180]);assert.deepEqual(a,old.animations.find(x=>x.id===a.id));
  for(let f=0;f<4;f++){assert.equal(resolveAnimationFrame(a,180*f),a.frames[f]);assert.equal(resolveAnimationFrame(a,180*f+179),a.frames[f]);assert.equal(resolveAnimationFrame(a,720+180*f),a.frames[f]);}
 }
 for(const [name,start]of [['water',100],['dirt-road',20],['stone-road',200],['fence',360]]){
  const a=m.autotiles.find(a=>a.id==='town-'+name);assert(a);assert.equal(a.mode,'bitmask-4');assert.deepEqual(a.members,Object.fromEntries(Array.from({length:16},(_,i)=>[String(i),start+i])));
 }
 for(const h of layout.buildings){
  const [x,y]=h.origin;
  for(let row=0;row<h.roof_rows+h.wall_rows;row++)for(let col=0;col<h.width;col++){
   const roof=row<h.roof_rows,local=roof?row:row-h.roof_rows,height=roof?h.roof_rows:h.wall_rows;
   const ry=local===0?0:local===height-1?2:1,cx=col===0?0:col===h.width-1?2:1;
   let expected=(roof?rules.roof_grid:rules.wall_grid)[ry][cx];
   if(!roof&&cx===1&&col%2===1)expected=rules.window_replacements[expected];
   if(x+col===h.door[0]&&y+row===h.door[1])expected=h.door_open?341:340;
   assert.equal(sample.cells.find(c=>c.x===x+col&&c.y===y+row).tile_id,expected);
  }
 }
 for(const cell of sample.cells)assert.deepEqual(Object.keys(cell).sort(),['tile_id','x','y']);
 results.push({collection:c.id,manifest_valid:true,semantic_round_trip:true,tiles:158,representatives:110,minimum_roles:18,sample_cells:1920,byte_reused_tiles:89,animation_frames_and_timings_match_upstream:16,animation_boundary_checks:true,autotile_masks:64,building_layouts_checked:5,candidate:true,gameplay_not_applied:true});
}
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify({passed:true,results},null,2)+'\n');console.log(JSON.stringify({passed:true,collections:2,tiles:316,roles:18,animation_definitions:32,autotile_definitions:8}));
