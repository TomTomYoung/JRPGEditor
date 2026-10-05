import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample} from '../../../../src/asset-library-model.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root));validateCatalog(catalog,'https://example.test/DQ1Editor/');
const rule=read(new URL('corner-layout-rule.json',batch)),vertices=read(new URL('source/sample-vertices.json',batch));
assert.equal(rule.editor_autotile_supported,false);assert.deepEqual(rule.corner_bits,{northwest:1,northeast:2,southeast:4,southwest:8});
assert.equal(vertices.values.length,19);assert(vertices.values.every(r=>r.length===25&&r.every(v=>v===0||v===1)));
const results=[];
for(const size of [32,16]) {
  const c=catalog.collections.find(c=>c.id===`overworld-grass-desert-generated-r001-${size}`);assert(c);
  const m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));
  assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
  assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);assert.equal(m.animations.length,0);assert.equal(m.autotiles.length,0);
  const b=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:p}),sample=validateSample(read(new URL(c.sample,root)),b);
  assert.equal(b.items.length,17);assert.equal(sample.cells.length,432);
  assert.deepEqual([...new Set(sample.cells.map(c=>c.tile_id===16?0:c.tile_id))].sort((a,b)=>a-b),Array.from({length:16},(_,n)=>n));
  for(const cell of sample.cells) {
    const {x,y}=cell;let mask=0;
    for(const [dx,dy,bit] of [[0,0,1],[1,0,2],[1,1,4],[0,1,8]])if(vertices.values[y+dy][x+dx])mask+=bit;
    assert.equal(cell.tile_id===16?0:cell.tile_id,rule.mask_to_tile_id[mask]);
  }
  for(const tile of m.tiles) {
    assert.equal(tile.source.corner_mask,tile.id===16?0:tile.id);
    assert(fs.existsSync(new URL(tile.source.path,new URL(c.manifest,root))));
    for(const [key,value] of Object.entries(tile.source))if(key.endsWith('_repository_path'))assert(fs.existsSync(new URL(value,root)),value);
  }
  results.push({collection:c.id,manifest_valid:true,semantic_round_trip:true,tiles:17,new_boundary_shapes:14,connection_adjusted_existing:1,reused_grass:2,sample_cells:432,corner_layout_from_vertices:true,autotiles:0,placement:'manual',candidate:true});
}
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify({passed:true,results},null,2)+'\n');console.log(JSON.stringify({passed:true,collections:2,corner_sample_round_trip:true}));
