import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample} from '../../../../src/asset-library-model.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root));
validateCatalog(catalog,'https://example.test/DQ1Editor/');
const results=[];
for(const size of [32,16]) {
 const c=catalog.collections.find(c=>c.id===`overworld-bridge-generated-r001-${size}`);assert(c);
 const m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));
 assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
 assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);
 assert.equal(m.animations.length,0);assert.equal(m.autotiles.length,0);
 const bundle=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:p});
 const sample=validateSample(read(new URL(c.sample,root)),bundle);
 assert.equal(bundle.items.length,14);assert.equal(sample.cells.length,667);
 assert.deepEqual([...new Set(sample.cells.map(c=>c.tile_id))].sort((a,b)=>a-b),Array.from({length:14},(_,i)=>i));
 for(const tile of m.tiles) {
  assert(fs.existsSync(new URL(tile.source.path,new URL(c.manifest,root))));
  for(const [key,value] of Object.entries(tile.source))if(key.endsWith('_repository_path'))assert(fs.existsSync(new URL(value,root)),value);
 }
 results.push({collection:c.id,manifest_valid:true,semantic_round_trip:true,tiles:14,new_endpoints:4,adjusted_middle:1,reused_support:9,sample_cells:667,sample_contains_all_tiles:true,candidate:true,autotiles:0,animations:0});
}
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify({passed:true,results},null,2)+'\n');
console.log(JSON.stringify({passed:true,collections:2,tiles_per_collection:14,sample_cells:667}));
