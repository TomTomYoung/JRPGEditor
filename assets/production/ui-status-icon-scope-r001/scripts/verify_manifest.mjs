import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {createTileset} from '../../../../src/tileset-model.mjs';
import {validateCatalog,normalizeCollection,validateSample} from '../../../../src/asset-library-model.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root)),next=read(new URL('next-batch.json',batch));
assert.deepEqual(catalog,read(new URL('source/catalog.json',batch)));
assert.equal(validateCatalog(catalog,'https://example.test/DQ1Editor/').collections.length,90);
assert(!catalog.collections.some(c=>c.id.startsWith(next.batch)));
const existing=[];
for(const c of catalog.collections){
 if(c.kind!=='tileset')continue;
 const m=read(new URL(c.manifest,root));
 assert.deepEqual(validateTileset(m),[],c.id);
 assert.deepEqual(parseTileset(serializeTileset(m)),m,c.id);
 existing.push({collection:c.id,tiles:m.tiles.length,semantic_round_trip:true});
}
assert.equal(existing.length,89);
assert.equal(next.status,'planned-not-produced');
assert.deepEqual(Object.values(next.ids),[0,1,2,3,4,5]);
assert.equal(next.total_png_tiles,12);assert.equal(next.collections_to_add,2);
assert.equal(next.animations_per_size,0);assert.equal(next.autotiles_per_size,0);
const fixtures=[];
for(const size of next.sizes){
 const id=`${next.batch}-${size}`;
 const m=createTileset({tilesetId:id,tileWidth:size,atlasWidth:3*size,atlasHeight:2*size,packing:'row-major'});
 m.tiles=Object.entries(next.ids).map(([name,id])=>({id,name,group:'status',tags:['ui','status','static','candidate'],rect:{x:id%3*size,y:Math.floor(id/3)*size,w:size,h:size},source:{path:`source/${name}.png`}}));
 assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
 const collection={id,kind:'tileset',name:id,manifest:`${next.path}/generated-${size}/manifest.json`};
 const normalized=normalizeCollection(collection,m,{root:'https://example.test/DQ1Editor/',production:{status:'candidate',user_approved:false}});
 assert.equal(normalized.items.length,6);
 const sample={format:'dq1editor-tileset-preview',width:3,height:2,cells:m.tiles.map(t=>({x:t.id%3,y:Math.floor(t.id/3),tile_id:t.id}))};
 validateSample(sample,normalized);assert.equal(new Set(sample.cells.map(c=>c.tile_id)).size,6);
 assert.deepEqual(m.animations,[]);assert.deepEqual(m.autotiles,[]);
 fixtures.push({size,tiles:6,atlas:[size*3,size*2],sample_cells:6,all_ids_present:true,manifest_valid:true,semantic_round_trip:true,source_pngs_exist:false,manifest_registered:false});
}
const report={passed:true,scope:'in-memory schema fixtures only; no status PNG or Manifest produced',catalog_collections:90,existing_tileset_manifests:89,existing,planned_fixtures:fixtures};
const target=new URL('evidence/manifest-validation.json',batch),text=JSON.stringify(report,null,2)+'\n';
if(process.argv.includes('--check'))assert.equal(fs.readFileSync(target,'utf8'),text);else fs.writeFileSync(target,text);
console.log(JSON.stringify({passed:true,catalog:90,existing_manifests:89,planned_fixtures:2,planned_tiles:12,registered:0}));
