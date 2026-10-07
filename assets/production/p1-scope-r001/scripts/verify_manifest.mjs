import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog} from '../../../../src/asset-library-model.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root));
assert.equal(validateCatalog(catalog,'https://example.test/DQ1Editor/').collections.length,72);
const results=[];
for(const c of catalog.collections){
 if(c.kind!=='tileset')continue;
 const m=read(new URL(c.manifest,root));
 assert.deepEqual(validateTileset(m),[],c.id);
 assert.deepEqual(parseTileset(serializeTileset(m)),m,c.id);
 results.push({collection:c.id,tiles:m.tiles.length,autotiles:m.autotiles.length,animations:m.animations.length,valid:true,semantic_round_trip:true});
}
assert.equal(results.length,71);
const next=read(new URL('next-batch.json',batch));
assert.equal(next.status,'planned-not-produced');
assert(!catalog.collections.some(c=>c.id.startsWith(next.batch+'-')));
const ids=Object.values(next.ids).flat();
assert.equal(ids.length,50);assert.equal(new Set(ids).size,50);
assert.deepEqual(next.ids.base,Array.from({length:16},(_,i)=>10+i));
const report={passed:true,catalog_collections:72,tileset_manifests:71,results,next_batch:next.batch,next_batch_ids_unique:true,next_batch_not_registered:true};
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({passed:true,catalog_collections:72,tileset_manifests:71,next_batch_ids:50}));
