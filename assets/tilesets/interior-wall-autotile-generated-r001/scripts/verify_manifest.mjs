import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample,filterAssets} from '../../../../src/asset-library-model.mjs';
import {verifyBrush,verifyLayout} from './verify_brush.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url),read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root));assert.equal(validateCatalog(catalog,'https://example.test/DQ1Editor/').collections.length,76);
const plan=read(new URL('source/plan-next-batch.json',batch)),layout=read(new URL('source/plan-planned-layout.json',batch));
const results=[];
for(const size of [32,16]){
 const c=catalog.collections.find(c=>c.id===`interior-wall-autotile-generated-r001-${size}`),m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));
 assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
 assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);assert.equal(m.animations.length,0);assert.equal(m.autotiles.length,2);assert.equal(p.new_tiles,32);assert.equal(p.reused_tiles,24);
 const b=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:p});
 assert.equal(b.items.length,56);assert.equal(filterAssets(b.items,{mode:'representatives'}).length,56);assert.equal(filterAssets(b.items,{mode:'animation'}).length,0);
 assert.deepEqual(m.tiles.map(t=>t.id),[...plan.reuse.ids,...Array.from({length:16},(_,i)=>100+i),...Array.from({length:16},(_,i)=>200+i)]);
 assert.deepEqual(m.autotiles,plan.autotiles);
 const samples=[];const ids=new Set();
 for(const suffix of ['', '-open']){
  const sample=validateSample(read(new URL(`generated-${size}/sample-map${suffix}.json`,batch)),b);
  assert.equal(sample.cells.length,1300);for(const cell of sample.cells)ids.add(cell.tile_id);samples.push({state:suffix?'open':'closed',cells:1300});
 }
 assert.deepEqual([...ids].sort((a,b)=>a-b),m.tiles.map(t=>t.id).filter(id=>id!==3));
 for(const t of m.tiles){assert(fs.existsSync(new URL(t.source.path,new URL(c.manifest,root))));for(const [k,v]of Object.entries(t.source))if(k.endsWith('_repository_path'))assert(fs.existsSync(new URL(v,root)));}
 results.push({collection:c.id,tiles:56,new_tiles:32,reused_tiles:24,animations:0,autotiles:2,samples,manifest_valid:true,semantic_round_trip:true,brush:verifyBrush(m),layout:verifyLayout(m,layout)});
}
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify({passed:true,results},null,2)+'\n');
console.log(JSON.stringify({passed:true,collections:2,tiles:112,brush_rules:4,brush_mask_cases:128,foreign_neighbour_cases:640,layout_checks:4}));
