import {applyAutotileBrush} from '../../../../src/tileset-autotile.mjs';
// Runs under Node and Chromium. The editor currently exposes definitions, not a paint UI.
export function verifyBrush(manifest) {
 const check=(ok,label)=>{if(!ok)throw new Error(label);};
 const blank=(w,h)=>Array.from({length:w*h},(_,i)=>({x:i%w,y:Math.floor(i/w),tile_id:0,terrain:'floor'}));
 const dirs=[[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]],results=[];
 for(const rule of manifest.autotiles){
  for(let mask=0;mask<16;mask++){
   const cells=blank(5,5),coords=[[2,2],...dirs.filter(d=>mask&d[2]).map(([x,y])=>[2+x,2+y])];
   for(const order of [coords,[...coords].reverse()]){
    let output=cells;for(const [x,y]of order)output=applyAutotileBrush(output,5,5,rule,x,y);
    check(output[12].tile_id===rule.members[String(mask)],`${rule.id} mask ${mask}`);
    for(const [dx,dy,bit]of dirs)if(mask&bit)check(output[(2+dy)*5+2+dx].tile_id===rule.members[String(({1:4,2:8,4:1,8:2})[bit])],`${rule.id} arm ${mask}/${bit}`);
    check(cells.every(c=>c.tile_id===0),'input mutated');
    check(output.every(c=>c.terrain==='floor'),'terrain changed');
   }
  }
  const w=12,h=9,coords=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x===0||x===w-1||y===0||y===h-1||x===5||y===4)coords.push([x,y]);
  const occupied=new Set(coords.map(([x,y])=>`${x},${y}`)),outputs=[];
  for(const order of [coords,[...coords].reverse()]){
   let output=blank(w,h);for(const [x,y]of order)output=applyAutotileBrush(output,w,h,rule,x,y);
   for(const cell of output){const mask=dirs.reduce((m,[dx,dy,b])=>m|(occupied.has(`${cell.x+dx},${cell.y+dy}`)?b:0),0);
    check(cell.tile_id===(occupied.has(`${cell.x},${cell.y}`)?rule.members[String(mask)]:0),`${rule.id} connected map ${cell.x},${cell.y}`);}
   outputs.push(output);
  }
  check(JSON.stringify(outputs[0])===JSON.stringify(outputs[1]),'order mismatch');
  let foreignChecks=0;for(const foreign of manifest.autotiles.filter(r=>r.id!==rule.id)){
   const cells=blank(5,5);cells[13].tile_id=foreign.members['0'];const output=applyAutotileBrush(cells,5,5,rule,2,2);
   check(output[12].tile_id===rule.members['0']&&output[13].tile_id===foreign.members['0'],'cross-rule connection');foreignChecks++;
  }
  results.push({rule:rule.id,masks:16,orders:2,connected_map_cells:w*h,painted_cells:coords.length,foreign_rule_checks:foreignChecks,passed:true});
 }
 return {passed:true,scope:'actual applyAutotileBrush module; same rule only; no editor paint UI',results};
}
