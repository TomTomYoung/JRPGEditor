import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample,filterAssets} from '../../../../src/asset-library-model.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url),read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root));assert.equal(validateCatalog(catalog,'https://example.test/DQ1Editor/').collections.length,60);
const results=[];
for(const size of [32,16]){
 const c=catalog.collections.find(c=>c.id===`grass-variation-generated-r001-${size}`),m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));
 assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
 assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);assert.equal(m.animations.length,0);assert.equal(m.autotiles.length,0);assert.equal(p.new_tiles,2);assert.equal(p.reused_tiles,2);assert.equal(p.distinct_pixel_images,size===32?4:3);
 const b=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:p}),sample=validateSample(read(new URL(c.sample,root)),b);
 assert.equal(b.items.length,4);assert.equal(sample.cells.length,432);assert.equal(filterAssets(b.items,{mode:'representatives'}).length,4);assert.equal(filterAssets(b.items,{mode:'animation'}).length,0);assert.deepEqual(m.tiles.map(t=>t.id),[0,1,2,3]);
 for(const t of m.tiles){assert(fs.existsSync(new URL(t.source.path,new URL(c.manifest,root))));for(const [k,v] of Object.entries(t.source))if(k.endsWith('_repository_path'))assert(fs.existsSync(new URL(v,root)));}
 results.push({collection:c.id,tiles:4,new_tiles:2,reused_tiles:2,distinct_pixel_images:p.distinct_pixel_images,animations:0,autotiles:0,sample_cells:432,manifest_valid:true,semantic_round_trip:true,candidate:true});
}
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify({passed:true,results},null,2)+'\n');console.log(JSON.stringify({passed:true,collections:2,tiles:8}));
