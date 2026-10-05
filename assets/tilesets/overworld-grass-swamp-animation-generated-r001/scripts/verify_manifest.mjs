import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample,filterAssets} from '../../../../src/asset-library-model.mjs';
import {resolveAnimationFrame} from '../../../../src/tileset-animation.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url),prefix='overworld-grass-swamp-animation-generated-r001';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));const catalog=read(new URL('assets/catalog.json',root));validateCatalog(catalog,'https://example.test/DQ1Editor/');
const rule=read(new URL('corner-layout-rule.json',batch)),v=read(new URL('source/sample-vertices.json',batch));assert.equal(rule.editor_autotile_supported,false);const results=[];
for(const size of [32,16]){
 const c=catalog.collections.find(c=>c.id===`${prefix}-${size}`),m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);assert.equal(m.animations.length,15);assert.equal(m.autotiles.length,0);
 const b=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:p}),sample=validateSample(read(new URL(c.sample,root)),b);assert.equal(b.items.length,47);assert.equal(sample.cells.length,432);
 for(const [mode,count] of [['all',47],['representatives',17],['animation',15]])assert.equal(filterAssets(b.items,{mode}).length,count);
 const timing=[];
 for(let mask=1;mask<=15;mask++){
  const a=m.animations[mask-1],ids=rule.phase_ids[mask];assert.deepEqual(a.frames,ids);assert.deepEqual(ids,mask===15?[15,45,46]:[mask,16+mask,30+mask]);assert.deepEqual(a.durations_ms,[300,300,300]);assert.equal(a.loop,true);
  const times=[0,299,300,599,600,899,900,1199,1200,1799,1800,1000000];for(const t of times)assert.equal(resolveAnimationFrame(a,t),ids[Math.floor((t%900)/300)]);timing.push({mask,times,passed:true});
  for(const id of ids)assert.equal(m.tiles.find(t=>t.id===id).source.corner_mask,mask);
 }
 for(const cell of sample.cells){let mask=0;for(const [dx,dy,bit] of [[0,0,1],[1,0,2],[1,1,4],[0,1,8]])if(v.values[cell.y+dy][cell.x+dx])mask+=bit;assert.equal(cell.tile_id===16?0:cell.tile_id,mask);}
 for(const tile of m.tiles){assert(fs.existsSync(new URL(tile.source.path,new URL(c.manifest,root))));for(const [k,value] of Object.entries(tile.source))if(k.endsWith('_repository_path'))assert(fs.existsSync(new URL(value,root)),value);}
 results.push({collection:c.id,manifest_valid:true,semantic_round_trip:true,tiles:47,new_boundary_frames:28,adjusted_full_swamp_frames:2,reused_f0:17,representatives:17,animation_filter:15,animations:15,timing,sample_cells:432,corner_sample_round_trip:true,candidate:true});
}
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify({passed:true,results},null,2)+'\n');console.log(JSON.stringify({passed:true,collections:2,animations_per_size:15,timing_boundary_checks:360}));
