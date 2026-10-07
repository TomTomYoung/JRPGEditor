import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample} from '../../../../src/asset-library-model.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url),read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const scope=read(new URL('scope.json',batch)),catalog=read(new URL('assets/catalog.json',root));
assert.equal(validateCatalog(catalog,'https://example.test/DQ1Editor/').collections.length,70);
const results=[];
for(const region of Object.keys(scope.regions))for(const size of [32,16]){
 const c=catalog.collections.find(c=>c.id===region+'-generated-r001-'+size);
 const m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root)),s=scope.regions[region][size];
 assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
 const bundle=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:p});
 const sample=validateSample(read(new URL(c.sample,root)),bundle);
 assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);
 for(const id of [...s.primary_ids,...s.window_ids])assert(m.tiles.some(t=>t.id===id));
 for(const id of s.wall_autotiles){
  const rule=m.autotiles.find(a=>a.id===id);
  assert.equal(rule.mode,'bitmask-4');assert.equal(Object.keys(rule.members).length,16);
  assert.deepEqual(Object.values(rule.members).sort((a,b)=>a-b),s.primary_ids);
 }
 results.push({collection:c.id,manifest_tiles:m.tiles.length,basic_wall_tiles:s.primary_ids.length,window_tiles:s.window_ids.length,
  wall_autotiles:s.wall_autotiles,sample_cells:sample.cells.length,manifest_valid:true,semantic_round_trip:true});
}
assert.equal(results.reduce((a,r)=>a+r.manifest_tiles,0),708);
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify({passed:true,results},null,2)+'\n');
console.log(JSON.stringify({passed:true,collections:8,manifest_entries:708,basic_wall_pngs:116,window_pngs:6}));
