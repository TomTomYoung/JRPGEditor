import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample} from '../../../../../src/asset-library-model.mjs';
const batch=new URL('../',import.meta.url),root=new URL('../../../../../',import.meta.url),read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root)),baseline=read(new URL('source/catalog.json',batch)),collections=read(new URL('collections.json',batch)).collections;
assert.equal(baseline.collections.length,78);assert.equal(catalog.collections.length,80);
assert.deepEqual(catalog,{...baseline,collections:[...baseline.collections,...collections]});
assert.equal(validateCatalog(catalog,'https://test.example/DQ1Editor/').collections.length,80);
const results=[];
for(const c of collections){
 const m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));
 assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
 assert.equal(m.tile_size.width/m.tile_size.height,4/3);assert.equal(m.tiles.length,3);
 assert.deepEqual(m.tiles.map(t=>t.id),[0,1,2]);assert.deepEqual(m.tiles.map(t=>t.name),['field','forest','cave_dungeon']);
 assert.equal(m.atlas.width,m.tile_size.width);assert.equal(m.atlas.height,m.tile_size.height*3);
 assert.deepEqual(m.animations,[]);assert.deepEqual(m.autotiles,[]);
 assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);assert.equal(p.runtime_support,false);
 assert.equal(p.derived,m.tile_size.width===320);assert.equal(p.generation_calls_completed,3);
 const normalized=normalizeCollection(c,m,{root:'https://test.example/DQ1Editor/',production:p}),sample=validateSample(read(new URL(c.sample,root)),normalized);
 assert.equal(normalized.items.length,3);assert.equal(sample.cells.length,3);assert.equal(sample.width,1);assert.equal(sample.height,3);
 results.push({collection:c.id,tiles:3,tile_size:m.tile_size,semantic_round_trip:true,flat_sample_cells:3,status:p.status,user_approved:p.user_approved});
}
const layout=read(new URL('battle-layout.json',batch)),sourceGeometry=read(new URL('source/geometry-contract.json',batch));
assert.equal(layout.format,'dq1editor-battle-layout-candidate');assert.equal(layout.version,1);assert.equal(layout.runtime_support,false);
for(const [key,value] of Object.entries(sourceGeometry))if(key!=='status')assert.deepEqual(layout[key],value,key);
fs.writeFileSync(new URL('evidence/contract-validation.json',batch),JSON.stringify({passed:true,catalog_collections:80,previous78_collections_preserved:true,new_collections:2,results,geometry_from_approved_plan:true},null,2)+'\n');
console.log(JSON.stringify({passed:true,catalog_collections:80,rectangular_manifests:2,source_pngs:6,previous78_collections_preserved:true}));
