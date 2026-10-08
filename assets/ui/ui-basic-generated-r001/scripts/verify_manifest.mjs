import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample,filterAssets} from '../../../../src/asset-library-model.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url),read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root)),baseline=read(new URL('source/baseline-catalog.json',batch));
assert.equal(validateCatalog(catalog,'https://example.test/DQ1Editor/').collections.length,78);assert.deepEqual(catalog.collections.slice(0,76),baseline.collections);
const plan=read(new URL('source/plan-next-batch.json',batch)),sidecar=read(new URL('ui-layout.json',batch));assert.equal(sidecar.runtime_support,false);
const results=[];
for(const size of [32,16]){
 const c=catalog.collections.find(c=>c.id===`ui-basic-generated-r001-${size}`),m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));
 assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);
 assert.equal(m.animations.length,0);assert.equal(m.autotiles.length,0);assert.equal(p.new_tiles,13);assert.equal(p.reused_tiles,0);
 const b=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:p});
 assert.equal(b.items.length,13);assert.equal(filterAssets(b.items,{mode:'representatives'}).length,13);assert.equal(filterAssets(b.items,{mode:'animation'}).length,0);
 assert.deepEqual(Object.fromEntries(m.tiles.map(t=>[t.name,t.id])),plan.ids);
 const sample=validateSample(read(new URL(c.sample,root)),b);assert.equal(sample.cells.length,48);assert.deepEqual([...new Set(sample.cells.map(c=>c.tile_id))].sort((a,b)=>a-b),m.tiles.map(t=>t.id));
 for(const t of m.tiles){assert(fs.existsSync(new URL(t.source.path,new URL(c.manifest,root))));for(const [k,v]of Object.entries(t.source))if(k.endsWith('_repository_path'))assert(fs.existsSync(new URL(v,root)));}
 results.push({collection:c.id,tiles:13,new_tiles:13,reused_tiles:0,animations:0,autotiles:0,sample_cells:48,manifest_valid:true,semantic_round_trip:true});
}
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify({passed:true,existing76_collections_unchanged:true,results},null,2)+'\n');console.log(JSON.stringify({passed:true,collections:2,tiles:26}));
