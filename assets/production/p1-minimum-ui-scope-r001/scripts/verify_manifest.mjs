import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {createTileset} from '../../../../src/tileset-model.mjs';
import {validateCatalog,normalizeCollection,validateSample} from '../../../../src/asset-library-model.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root));
assert.equal(validateCatalog(catalog,'https://example.test/DQ1Editor/').collections.length,76);
const results=[];
for(const c of catalog.collections){
 if(c.kind!=='tileset')continue;
 const m=read(new URL(c.manifest,root));
 assert.deepEqual(validateTileset(m),[],c.id);
 assert.deepEqual(parseTileset(serializeTileset(m)),m,c.id);
 results.push({collection:c.id,tiles:m.tiles.length,autotiles:m.autotiles.length,animations:m.animations.length,valid:true,semantic_round_trip:true});
}
assert.equal(results.length,75);
const next=read(new URL('next-batch.json',batch)),g=read(new URL('geometry-contract.json',batch));
assert.equal(next.status,'planned-not-produced');assert.equal(g.status,'planned-not-produced');
assert(!catalog.collections.some(c=>c.id.startsWith(next.batch+'-')));
assert.deepEqual(Object.values(next.ids),Array.from({length:13},(_,i)=>i));
assert.equal(next.purposes.length,5);assert.equal(next.generation.planned_originals,4);
assert.equal(next.tiles_per_size,13);assert.equal(next.total_png_tiles,26);
assert.equal(next.sidecar.runtime_support,false);
assert.deepEqual(g.frame.patch_ids.flat(),Array.from({length:9},(_,i)=>i));
const fixtures=[];
for(const size of next.sizes){
 const id=`${next.batch}-${size}`;
 const m=createTileset({tilesetId:id,tileWidth:size,atlasWidth:4*size,atlasHeight:4*size,packing:'row-major'});
 m.tiles=Object.entries(next.ids).map(([name,id])=>({id,name,group:id<9?'window':'symbols',tags:['ui','candidate'],rect:{x:id%4*size,y:Math.floor(id/4)*size,w:size,h:size},source:{path:`source/${name}.png`}}));
 assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
 const c={id,kind:'tileset',name:id,manifest:`${next.path}/generated-${size}/manifest.json`};
 const normalized=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:{status:'candidate',user_approved:false}});
 assert.equal(normalized.items.length,13);
 const sample={format:'dq1editor-tileset-preview',width:8,height:6,cells:[]};
 for(let y=0;y<6;y++)for(let x=0;x<8;x++){
  let tile_id=4;
  if(y<5){const row=y===0?0:y===4?2:1,col=x===0?0:x===7?2:1;tile_id=g.frame.patch_ids[row][col];}
  else if(x<4)tile_id=9+x;
  sample.cells.push({x,y,tile_id});
 }
 validateSample(sample,normalized);assert.equal(new Set(sample.cells.map(c=>c.tile_id)).size,13);
 fixtures.push({size,manifest_valid:true,semantic_round_trip:true,flat_sample_cells:48,all13_ids_present:true,source_pngs_exist:false,note:'in-memory schema fixture only; no UI Manifest/PNG registered or written'});
}
const report={passed:true,catalog_collections:76,tileset_manifests:75,results,planned_ui_fixtures:fixtures,next_batch_not_registered:true};
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({passed:true,catalog_collections:76,tileset_manifests:75,planned_ui_tiles:13,flat_samples:2}));
