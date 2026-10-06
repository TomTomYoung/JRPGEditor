import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample} from '../../../../src/asset-library-model.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url),read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root));validateCatalog(catalog,'https://example.test/DQ1Editor/');
const usage=read(new URL('usage-map.json',batch)),mapping=read(new URL('id-mapping.json',batch)),rules=read(new URL('room-layout-rules.json',batch)),layout=read(new URL('source/sample-layout.json',batch));
assert.deepEqual(usage.roles.map(r=>r.key).sort(),['wood_floor','stone_floor','wall','wall_edge','counter','shelf','table','chair','bed','fireplace','door_closed','door_open','rug'].sort());
assert.equal(usage.user_approved,false);assert.equal(mapping.tiles.length,144);const results=[];
for(const size of [32,16]){
 const c=catalog.collections.find(c=>c.id===`interior-generated-r001-${size}`);assert(c);
 const m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));
 assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
 const bundle=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:p}),sample=validateSample(read(new URL(c.sample,root)),bundle);
 assert.equal(bundle.items.length,72);assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);assert.equal(m.animations.length,0);assert.equal(m.autotiles.length,0);
 assert.deepEqual([...new Set(usage.roles.flatMap(r=>r.tile_ids).concat(usage.support_ids))].sort((a,b)=>a-b),m.tiles.map(t=>t.id));
 const grid=Array.from({length:sample.height},()=>[]);for(const cell of sample.cells){grid[cell.y][cell.x]=cell.tile_id;assert.deepEqual(Object.keys(cell).sort(),['tile_id','x','y']);}
 for(const o of layout.objects)for(let y=0;y<o.grid.length;y++)for(let x=0;x<o.grid[y].length;x++)assert.equal(grid[o.origin[1]+y][o.origin[0]+x],o.grid[y][x]);
 for(const r of layout.rooms){assert.equal(grid[r.door[1]][r.door[0]],rules.floors[r.floor].door_closed);assert(r.width>=3&&r.height>=3);}
 for(const t of m.tiles){assert(fs.existsSync(new URL(t.source.original_repository_path,root)));assert(fs.existsSync(new URL(t.source.path,new URL(c.manifest,root))));}
 results.push({collection:c.id,manifest_valid:true,semantic_round_trip:true,candidate:true,tiles:72,minimum_roles:13,sample_cells:sample.cells.length,rooms:layout.rooms.length,assemblies:Object.keys(rules.assemblies).length,animations:0,autotiles:0,gameplay_not_applied:true});
}
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify({passed:true,results},null,2)+'\n');console.log(JSON.stringify({passed:true,collections:2,tiles:144,roles:13}));
