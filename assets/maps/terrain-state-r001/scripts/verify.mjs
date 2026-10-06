import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {validateTileset} from '../../../../src/tileset-validation.mjs';
const batch=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),root=path.resolve(batch,'../../..');
const read=p=>JSON.parse(fs.readFileSync(p)),index=read(path.join(batch,'index.json')),dependencies=read(path.join(batch,'source-dependencies.json')).sha256;
for(const [file,sha] of Object.entries(dependencies))assert.equal(createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex'),sha,file);
assert.equal(index.scenes.length,10);
const manifests=new Map();
for(const entry of index.scenes){
 const s=read(path.join(batch,entry.scene));assert.equal(s.gameplay_applied,false);assert.equal(s.status,'candidate');assert.equal(s.base_cells.length,s.width*s.height);
 for(const [cid,ref] of Object.entries(s.collections)){
  const m=read(path.join(root,ref.manifest));assert.deepEqual(validateTileset(m),[]);assert.equal(ref.tile_size,s.tile_size);manifests.set(cid,m);
 }
 const occupied=new Set();
 for(const c of s.base_cells){assert(c.x>=0&&c.x<s.width&&c.y>=0&&c.y<s.height);const key=`${c.x},${c.y}`;assert(!occupied.has(key));occupied.add(key);assert(manifests.get(s.base_collection).tiles.some(t=>t.id===c.tile_id));}
 for(const [i,p] of s.placements.entries()){assert(p.x>=0&&p.x<s.width&&p.y>=0&&p.y<s.height);assert.equal(p.order,i);assert.equal(p.blend,'source-over');assert(manifests.get(p.collection).tiles.some(t=>t.id===p.tile_id));}
 for(const state of entry.states){
 for(const c of s.state_variants[state]||[])assert(manifests.get(s.base_collection).tiles.some(t=>t.id===c.tile_id));
 const native=read(path.join(batch,entry.native_exports[state]));assert.equal(native.version,1);assert.equal(native.cells.length,s.width*s.height);assert.equal(native.n,s.tile_size);
 for(const c of native.cells)assert(c.startsWith('data:image/png;base64,'));
 }
}
console.log(JSON.stringify({passed:true,scenes:index.scenes.length,manifests:manifests.size,source_sha256:Object.keys(dependencies).length}));

const coverage=read(path.join(batch,'terrain-coverage.json'));assert.equal(coverage.terrains.length,14);for(const term of coverage.terrains)assert.deepEqual(coverage.entries.filter(e=>e.terrain===term).map(e=>Number(e.scene.split('-').at(-1))).sort(),[16,32]);
