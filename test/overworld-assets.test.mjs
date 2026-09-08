import test from 'node:test';
import assert from 'node:assert/strict';
import { verify } from '../scripts/verify-overworld.mjs';
import { encodePNG, decodePNG } from '../scripts/overworld-png.mjs';
import { makeArt, makeJob, waterFrames } from '../scripts/overworld-art.mjs';

test('overworld: committed PNGs, projects, jobs, atlas, metadata and inventory agree',async()=>{
  const r=await verify();assert.equal(r.tiles,86);assert.equal(r.animations,17);assert.equal(r.waterMasks,16);assert.equal(r.seamComparisons,3072);
});
test('overworld: producer has stable logical IDs independent of atlas order',()=>{
  const art=makeArt();assert.equal(art.length,86);assert.equal(new Set(art.map(t=>t.id)).size,86);
  assert.equal(art.find(t=>t.name==='town_entrance').id,8);assert.equal(art.find(t=>t.name==='shore_14_f3').id,159);
  assert.equal(art.findIndex(t=>t.id===100),26);assert.equal(waterFrames(15)[0],4);
});
test('overworld: AIPaint jobs use the implemented profile and candidate status',()=>{
  for(const t of makeArt()){const j=makeJob(t);assert.equal(j.rendererProfile,'pixel-v0.1');assert.equal(j.output.reviewStatus,'candidate');assert.equal(j.batches[0].expectedRevision,0);}
});
test('overworld: PNG encoder/decoder preserves RGBA, rejects corrupt CRC and truncated data',()=>{
  const p=new Uint8Array([1,2,3,255,4,5,6,0]),b=encodePNG(2,1,p);
  assert.deepEqual(Array.from(decodePNG(b).pixels),Array.from(p));const bad=Buffer.from(b);bad[bad.length-5]^=1;
  assert.throws(()=>decodePNG(bad));assert.throws(()=>decodePNG(b.subarray(0,-1)));
});
