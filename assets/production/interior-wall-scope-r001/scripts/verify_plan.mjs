import fs from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {applyAutotileBrush,validateAutotileDefinitions} from '../../../../src/tileset-autotile.mjs';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';

const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const plan=read(new URL('next-batch.json',batch)),scope=read(new URL('scope.json',batch));
const layout=read(new URL('planned-layout.json',batch));
const dependencies=read(new URL('source-dependencies.json',batch)).files;
for(const name of ['tileset-autotile','tileset-validation','tileset-model','tileset-animation']){
 const path=`src/${name}.mjs`,raw=fs.readFileSync(new URL(path,root));
 assert.equal(createHash('sha256').update(raw).digest('hex'),dependencies[path].sha256);
}
const ids=new Set([...scope.reuse_ids,...plan.autotiles.flatMap(r=>Object.values(r.members))]);
assert.equal(ids.size,56);assert.deepEqual(validateAutotileDefinitions(plan.autotiles,ids),[]);
const legacy=[];
for(const size of [32,16]){
 const m=read(new URL(`assets/tilesets/interior-generated-r001/generated-${size}/manifest.json`,root));
 assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
 assert.equal(m.tiles.length,72);assert.deepEqual(m.autotiles,[]);
 legacy.push({size,tiles:72,autotiles:0,semantic_roundtrip:true});
}
const directions=[[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]],opposite={1:4,2:8,4:1,8:2};
const blank=(floor=0)=>Array.from({length:25},(_,i)=>({x:i%5,y:Math.floor(i/5),tile_id:floor,terrain:'unchanged'}));
const results=[];
for(const [index,rule] of plan.autotiles.entries()){
 for(let mask=0;mask<16;mask++){
  const coords=[[2,2],...directions.filter(d=>mask&d[2]).map(([dx,dy])=>[2+dx,2+dy])];
  for(const order of [coords,[...coords].reverse()]){
   const initial=blank(index);let out=initial;
   for(const [x,y]of order)out=applyAutotileBrush(out,5,5,rule,x,y);
   assert.equal(out[12].tile_id,rule.members[String(mask)]);
   for(const [dx,dy,bit]of directions)if(mask&bit)assert.equal(out[(2+dy)*5+2+dx].tile_id,rule.members[String(opposite[bit])]);
   assert(initial.every(c=>c.tile_id===index));assert(out.every(c=>c.terrain==='unchanged'));
  }
 }
 let foreign=0;
 for(const tid of [...scope.reuse_ids,...Object.values(plan.autotiles[1-index].members)]){
  for(const [dx,dy]of directions){
   const a=blank(index),ni=(2+dy)*5+2+dx;a[ni].tile_id=tid;
   const out=applyAutotileBrush(a,5,5,rule,2,2);
   assert.equal(out[12].tile_id,rule.members['0']);assert.equal(out[ni].tile_id,tid);foreign++;
  }
 }
 // The real brush has no protected-target guard: expose this limitation.
 const replaced=blank(index);replaced[12].tile_id=50;
 assert.equal(applyAutotileBrush(replaced,5,5,rule,2,2)[12].tile_id,rule.members['0']);
 results.push({rule:rule.id,centre_masks:16,orders:2,foreign_neighbour_checks:foreign,target_guard_present:false});
}
const initial=layout.before_ids.flatMap((row,y)=>row.map((tile_id,x)=>({x,y,tile_id,terrain:'unchanged'})));
const initialJSON=JSON.stringify(initial),expected=layout.expected_ids.flat();
for(const reverse of [false,true]){
 let out=initial;
 for(const group of (reverse?[...layout.paint].reverse():layout.paint)){
  const rule=plan.autotiles.find(r=>r.id===group.rule);
  for(const [x,y]of reverse?[...group.coordinates].reverse():group.coordinates){
   assert.equal(layout.before_ids[y][x],group.floor_id);
   out=applyAutotileBrush(out,layout.width,layout.height,rule,x,y);
  }
 }
 assert.deepEqual(out.map(c=>c.tile_id),expected);assert(out.every(c=>c.terrain==='unchanged'));
 assert.equal(JSON.stringify(initial),initialJSON);
}
const report={passed:true,scope:'planned IDs and actual Node brush only; no new PNG/Manifest registered',legacy_manifest_checks:legacy,
 planned_rule_checks:results,centre_mask_cases:64,foreign_neighbour_cases:320,layout_cells:layout.width*layout.height,
 planned_partition_cells:layout.paint.reduce((n,g)=>n+g.coordinates.length,0),layout_orders:2,
 target_guard_present:false,new_assets_browser_checked:false};
const target=new URL('evidence/plan-validation.json',batch);
if(process.argv.includes('--check'))assert.deepEqual(read(target),report);
else fs.writeFileSync(target,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({passed:true,centre_mask_cases:64,foreign_neighbour_cases:320,layout_cells:report.layout_cells,partition_cells:report.planned_partition_cells,output:fileURLToPath(target)}));
