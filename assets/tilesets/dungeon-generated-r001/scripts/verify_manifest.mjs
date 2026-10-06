import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample} from '../../../../src/asset-library-model.mjs';
import {applyAutotileBrush} from '../../../../src/tileset-autotile.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url),read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root));validateCatalog(catalog,'https://example.test/DQ1Editor/');
const usage=read(new URL('usage-map.json',batch)),mapping=read(new URL('id-mapping.json',batch)),rules=read(new URL('room-layout-rules.json',batch)),layout=read(new URL('source/sample-layout.json',batch));
assert.deepEqual(usage.roles.map(r=>r.key).sort(),['dungeon_floor','dungeon_floor_variant','wall','wall_edge','door_closed','door_open','stairs_up','stairs_down','barrier'].sort());
assert.equal(usage.user_approved,false);assert.equal(mapping.tiles.length,104);const results=[];
for(const size of [32,16]){
 const c=catalog.collections.find(c=>c.id===`dungeon-generated-r001-${size}`);assert(c);
 const m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));
 assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
 const bundle=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:p}),sample=validateSample(read(new URL(c.sample,root)),bundle);
 assert.equal(bundle.items.length,52);assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);assert.equal(m.animations.length,0);assert.equal(m.autotiles.length,2);
 assert.deepEqual(m.autotiles[0].members,rules.walls.tile_ids);assert.equal(Object.keys(m.autotiles[0].members).length,16);
 assert.deepEqual([...new Set(usage.roles.flatMap(r=>r.tile_ids))].sort((a,b)=>a-b),m.tiles.map(t=>t.id));
 const grid=Array.from({length:sample.height},()=>[]);for(const cell of sample.cells){grid[cell.y][cell.x]=cell.tile_id;assert.deepEqual(Object.keys(cell).sort(),['tile_id','x','y']);}
 for(const o of layout.objects)for(let y=0;y<o.grid.length;y++)for(let x=0;x<o.grid[y].length;x++)assert.equal(grid[o.origin[1]+y][o.origin[0]+x],o.grid[y][x]);
 // Paint the entire sample wall network using the production brush, then
 // replace EW wall cells with manual doors exactly as the placement rules say.
 for(const [rule,coords,baseId] of [[m.autotiles[0],layout.walls,10],[m.autotiles[1],layout.barriers,60]]){
  assert.deepEqual(rule.members,baseId===10?rules.walls.tile_ids:rules.barriers.tile_ids);
  for(const order of [coords,[...coords].reverse()]){
   let cells=sample.cells.map(c=>({...c,tile_id:0}));
   for(const [x,y] of order)cells=applyAutotileBrush(cells,sample.width,sample.height,rule,x,y);
   for(const [x,y] of coords)assert.equal(cells.find(c=>c.x===x&&c.y===y).tile_id,grid[y][x]===50?20:grid[y][x]);
  }
  for(let mask=0;mask<16;mask++){
   let cells=Array.from({length:9},(_,i)=>({x:i%3,y:Math.floor(i/3),tile_id:0}));
   for(const [x,y,bit] of [[1,0,1],[2,1,2],[1,2,4],[0,1,8]])if(mask&bit)cells=applyAutotileBrush(cells,3,3,rule,x,y);
   cells=applyAutotileBrush(cells,3,3,rule,1,1);assert.equal(cells[4].tile_id,baseId+mask);
  }
 }
 let mixed=sample.cells.map(c=>({...c,tile_id:0}));
 for(const [rule,coords] of [[m.autotiles[0],layout.walls],[m.autotiles[1],layout.barriers]])for(const [x,y] of coords)mixed=applyAutotileBrush(mixed,sample.width,sample.height,rule,x,y);
 for(const [x,y] of [...layout.walls,...layout.barriers])assert.equal(mixed.find(c=>c.x===x&&c.y===y).tile_id,grid[y][x]===50?20:grid[y][x]);
 for(const [x,y] of layout.doors)assert.equal(grid[y][x],50);
 for(const t of m.tiles){assert(fs.existsSync(new URL(t.source.original_repository_path,root)));assert(fs.existsSync(new URL(t.source.path,new URL(c.manifest,root))));}
 results.push({collection:c.id,manifest_valid:true,semantic_round_trip:true,candidate:true,tiles:52,minimum_roles:9,sample_cells:sample.cells.length,rooms:layout.rooms.length,assemblies:Object.keys(rules.assemblies).length,animations:0,autotiles:2,brush_masks:32,brush_sample_orders:2,gameplay_not_applied:true});
}
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify({passed:true,results},null,2)+'\n');console.log(JSON.stringify({passed:true,collections:2,tiles:104,roles:9,brush_masks:32,brush_sample_orders:2}));
