import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample,filterAssets} from '../../../../src/asset-library-model.mjs';
import {resolveAnimationFrame} from '../../../../src/tileset-animation.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url),read=p=>JSON.parse(fs.readFileSync(p));
const catalog=read(new URL('assets/catalog.json',root));validateCatalog(catalog,'https://example.test/DQ1Editor/');const results=[];
for(const [p,sha]of Object.entries(read(new URL('source-dependencies.json',batch)).sha256))assert.equal(createHash('sha256').update(fs.readFileSync(new URL(p,root))).digest('hex'),sha);
for(const size of [32,16]){
 const c=catalog.collections.find(c=>c.id===`fireplace-generated-r001-${size}`),m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);assert.equal(m.animations.length,8);
 const b=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:p}),sample=validateSample(read(new URL(c.sample,root)),b);assert.equal(b.items.length,32);assert.equal(sample.cells.length,8);assert.equal(filterAssets(b.items,{mode:'representatives'}).length,8);assert.equal(filterAssets(b.items,{mode:'animation'}).length,8);
 for(const [i,a]of m.animations.entries()){const base=Math.floor(i/4)*16+i%4;assert.deepEqual(a.frames,[base,base+4,base+8,base+12]);assert.deepEqual(a.durations_ms,[150,150,150,150]);for(const t of [0,149,150,299,300,449,450,599,600,1000000])assert.equal(resolveAnimationFrame(a,t),base+4*Math.floor(t%600/150));}
 for(const t of m.tiles){assert(fs.existsSync(new URL(t.source.path,new URL(c.manifest,root))));for(const [k,v]of Object.entries(t.source))if(k.endsWith('_repository_path'))assert(fs.existsSync(new URL(v,root)));}
 results.push({size,tiles:32,representatives:8,animations:8,timing_checks:80,assembly_cells:8});
}
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify({passed:true,results},null,2)+'\n');console.log(JSON.stringify({passed:true,timing_checks:160}));
