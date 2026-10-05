import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample,filterAssets} from '../../../../src/asset-library-model.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root));validateCatalog(catalog,'https://example.test/DQ1Editor/');
const usage=read(new URL('usage-map.json',batch));
assert.equal(usage.status,'candidate');assert.equal(usage.user_approved,false);
const old=read(new URL('assets/tilesets/overworld/manifest.json',root));
for(const e of usage.entries){const t=old.tiles.find(t=>t.id===e.legacy.id);assert.equal(t.name,e.legacy.name);assert.equal(t.suggested_gameplay.terrain,e.legacy.suggested_terrain);assert.equal(e.transition_configuration,'not configured');}
const results=[];
for(const size of [32,16]){
 const c=catalog.collections.find(c=>c.id===`overworld-entrance-generated-r001-${size}`);assert(c);
 const m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));
 assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
 assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);assert.equal(m.animations.length,0);assert.equal(m.autotiles.length,0);
 assert.deepEqual(m.tiles.map(t=>t.id),[0,1,8,9,10,12]);
 const b=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:p}),sample=validateSample(read(new URL(c.sample,root)),b);
 assert.equal(b.items.length,6);assert.equal(sample.cells.length,240);assert.equal(filterAssets(b.items,{group:'entrance'}).length,3);assert.equal(filterAssets(b.items,{mode:'animation'}).length,0);
 assert.deepEqual([...new Set(sample.cells.map(c=>c.tile_id))].sort((a,b)=>a-b),[0,1,8,9,10,12]);
 for(const t of m.tiles){assert(fs.existsSync(new URL(t.source.path,new URL(c.manifest,root))));for(const [key,value]of Object.entries(t.source))if(key.endsWith('_repository_path'))assert(fs.existsSync(new URL(value,root)),value);assert(!t.suggested_gameplay);}
 for(const cell of sample.cells)assert.deepEqual(Object.keys(cell).sort(),['tile_id','x','y']);
 for(const e of usage.entries)assert.equal(m.tiles.find(t=>t.id===e.id).name,e.candidate);
 assert.equal(m.tiles.find(t=>t.id===12).group,'comparison');
 results.push({collection:c.id,manifest_valid:true,semantic_round_trip:true,tiles:6,entrances:3,comparison_cottage:1,grass_support:2,sample_cells:240,legacy_mapping_matches:true,autotiles:0,animations:0,candidate:true,gameplay_not_applied:true});
}
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify({passed:true,results},null,2)+'\n');console.log(JSON.stringify({passed:true,collections:2,tiles:12,entrance_mapping:true}));
