import fs from 'node:fs';
import assert from 'node:assert/strict';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url),read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root));
const roles=[['hero','hero'],['villager','villager'],['soldier','soldier_guard'],['merchant','merchant'],['priest','priest_healer']];
const results=[];
for(const size of [32,16]){
 const entries=[];
 for(const [prefix,role] of roles){
  const id=`${prefix}-generated-r001-${size}`,c=catalog.collections.find(x=>x.id===id);assert(c,id);
  const m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));
  if(prefix==='hero')assert.equal(p.batch,'hero-generated-r001');else assert.equal(p.role,role);
  assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);
  assert.equal(m.tiles.length,8);assert.equal(m.animations.length,4);
  assert.deepEqual(m.animations.map(x=>x.id),['down','left','right','up'].map(d=>`${prefix}-${d}`));
  for(const [i,a] of m.animations.entries()){assert.deepEqual(a.frames,[i*2,i*2+1]);assert.equal(a.loop,true);}
  for(const t of m.tiles){const png=fs.readFileSync(new URL(t.source.path,new URL(c.manifest,root)));assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);}
  entries.push({role,collection:id,frames:m.tiles.length,animations:m.animations.length,status:p.status});
 }
 const total=entries.reduce((n,x)=>n+x.frames,0);assert.equal(total,40);
 results.push({size,hero_frames:8,npc_roles:4,npc_frames:32,total_walk_frames:total,entries});
}
const report={passed:true,scope:'Minimum visual walking roster only; AI, dialogue, services and formal adoption remain separate.',results};
fs.writeFileSync(new URL('evidence/minimum-roster-validation.json',batch),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
