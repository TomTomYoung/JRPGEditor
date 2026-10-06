import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample,filterAssets} from '../../../../src/asset-library-model.mjs';
import {resolveAnimationFrame} from '../../../../src/tileset-animation.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url),read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root));validateCatalog(catalog,'https://example.test/DQ1Editor/');
const results=[];
for(const size of [32,16]){
 const c=catalog.collections.find(c=>c.id===`brazier-generated-r001-${size}`),m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));
 assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
 assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);assert.equal(m.animations.length,1);assert.equal(m.autotiles.length,0);
 const b=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:p}),sample=validateSample(read(new URL(c.sample,root)),b);
 assert.equal(b.items.length,4);assert.equal(sample.cells.length,4);assert.equal(filterAssets(b.items,{mode:'representatives'}).length,1);assert.equal(filterAssets(b.items,{mode:'animation'}).length,1);
 const times=[0,149,150,299,300,449,450,599,600,1000000];
 for(const [i,a] of m.animations.entries()){
  assert.deepEqual(a.frames,[0,1,2,3]);assert.deepEqual(a.durations_ms,[150,150,150,150]);assert.equal(a.loop,true);
  for(const t of times)assert.equal(resolveAnimationFrame(a,t),Math.floor(t%600/150));
 }
 for(const t of m.tiles){assert(fs.existsSync(new URL(t.source.path,new URL(c.manifest,root))));for(const [k,v]of Object.entries(t.source))if(k.endsWith('_repository_path'))assert(fs.existsSync(new URL(v,root)));}
 results.push({collection:c.id,tiles:4,representatives:1,animations:1,autotiles:0,timing_checks:10,manifest_valid:true,semantic_round_trip:true,candidate:true});
}
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify({passed:true,results},null,2)+'\n');console.log(JSON.stringify({passed:true,collections:2,timing_checks:20}));
