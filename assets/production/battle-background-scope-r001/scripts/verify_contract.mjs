import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample} from '../../../../src/asset-library-model.mjs';
const batch=new URL('../',import.meta.url),root=new URL('../../../../',import.meta.url),read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root)),baseline=read(new URL('source/catalog.json',batch)),fixture=read(new URL('fixtures/collections.json',batch));
assert.deepEqual(catalog,baseline);assert.equal(validateCatalog(catalog,'https://test.example/DQ1Editor/').collections.length,78);
const virtual={...catalog,collections:[...catalog.collections,...fixture.collections]};assert.equal(validateCatalog(virtual,'https://test.example/DQ1Editor/').collections.length,80);
assert.throws(()=>validateCatalog({...catalog,collections:[{...catalog.collections[0],kind:'battle-background'}]},'https://test.example/DQ1Editor/'));
const results=[];
for(const c of fixture.collections){
 const m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
 assert.equal(m.tile_size.width/m.tile_size.height,4/3);assert.equal(m.tiles.length,3);assert.equal(m.animations.length,0);assert.equal(m.autotiles.length,0);assert.equal(p.not_production_asset,true);
 const normalized=normalizeCollection(c,m,{root:'https://test.example/DQ1Editor/',production:p}),sample=validateSample(read(new URL(c.sample,root)),normalized);assert.equal(sample.cells.length,3);assert.equal(normalized.items.length,3);
 results.push({collection:c.id,tile_size:m.tile_size,tiles:3,manifest_valid:true,semantic_round_trip:true,flat_sample_cells:3,status:'design-fixture'});
}
const plan=read(new URL('next-batch.json',batch)),geometry=read(new URL('geometry-contract.json',batch));assert.deepEqual(plan.master,[640,480]);assert.deepEqual(plan.derived,[320,240]);assert.equal(plan.source_pngs,6);assert.equal(plan.planned_originals,3);assert.equal(plan.expected_catalog_collections,80);assert.equal(plan.sidecar.runtime_support,false);
for(const p of geometry.panels){assert.equal(p.rect[2]-p.rect[0],p.cells[0]*16);assert.equal(p.rect[3]-p.rect[1],p.cells[1]*16);assert(p.cells.every(n=>n>=3));}
fs.writeFileSync(new URL('evidence/contract-validation.json',batch),JSON.stringify({passed:true,actual_catalog_collections:78,actual_catalog_unchanged:true,temporary_fixture_collections:2,unsupported_background_kind_rejected:true,results},null,2)+'\n');console.log(JSON.stringify({passed:true,rectangular_manifests:2,actual_catalog_unchanged:true}));
