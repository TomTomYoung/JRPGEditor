import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample,filterAssets} from '../../../../src/asset-library-model.mjs';
import {resolveAnimationFrame} from '../../../../src/tileset-animation.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url),read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root));validateCatalog(catalog,'https://example.test/DQ1Editor/');
const before=read(new URL('source/baseline-catalog.json',batch));
assert.equal(before.collections.length,98);assert(catalog.collections.length>=100);
assert.deepEqual(catalog.collections.slice(0,98),before.collections);
const extended=structuredClone(catalog);extended.collections.push({...catalog.collections[0],id:'additional-collection-check'});assert.equal(validateCatalog(extended,'https://example.test/DQ1Editor/').collections.length,catalog.collections.length+1);
const all=[];
for(const c of catalog.collections){
 const m=read(new URL(c.manifest,root)),p=c.production?read(new URL(c.production,root)):null;
 if(c.kind==='tileset'){assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);}
 const n=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:p});
 if(c.sample)validateSample(read(new URL(c.sample,root)),n);
 all.push({id:c.id,kind:c.kind,items:n.items.length,valid:true});
}
assert(all.filter(c=>c.kind==='tileset').length>=99);
fs.writeFileSync(new URL('evidence/catalog-validation.json',batch),JSON.stringify({passed:true,collections:catalog.collections.length,tilesets:all.filter(c=>c.kind==='tileset').length,previous_98_preserved:true,additional_collection_accepted:true,all},null,2)+'\n');
const results=[];
for(const size of [32,16]){
 const c=catalog.collections.find(c=>c.id===`child-generated-r001-${size}`),m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));
 assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
 assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);assert.equal(m.animations.length,4);assert.equal(m.autotiles.length,0);
 const b=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:p}),sample=validateSample(read(new URL(c.sample,root)),b);
 assert.equal(b.items.length,8);assert.equal(sample.cells.length,8);assert.equal(filterAssets(b.items,{mode:'representatives'}).length,4);assert.equal(filterAssets(b.items,{mode:'animation'}).length,4);
 const times=[0,179,180,359,360,539,540,719,720,1000000];
 for(const [i,a] of m.animations.entries()){
  assert.deepEqual(a.frames,[i*2,i*2+1]);assert.deepEqual(a.durations_ms,[180,180]);assert.equal(a.loop,true);
  for(const t of times)assert.equal(resolveAnimationFrame(a,t),i*2+Math.floor(t%360/180));
 }
 for(const t of m.tiles){assert(fs.existsSync(new URL(t.source.path,new URL(c.manifest,root))));for(const [k,v]of Object.entries(t.source))if(k.endsWith('_repository_path'))assert(fs.existsSync(new URL(v,root)));}
 results.push({collection:c.id,tiles:8,representatives:4,animations:4,autotiles:0,timing_checks:40,manifest_valid:true,semantic_round_trip:true,candidate:true});
}
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify({passed:true,results},null,2)+'\n');console.log(JSON.stringify({passed:true,collections:2,timing_checks:80}));
