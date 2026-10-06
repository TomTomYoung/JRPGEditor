import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample,filterAssets} from '../../../../src/asset-library-model.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url),read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root));validateCatalog(catalog,'https://example.test/DQ1Editor/');
const mapping=read(new URL('role-mapping.json',batch)),results=[];
for(const size of [32,16]){
 const c=catalog.collections.find(x=>x.id===`objects-generated-r001-${size}`),m=read(new URL(c.manifest,root)),p=read(new URL(c.production,root));
 assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);assert.equal(m.animations.length,0);assert.equal(m.autotiles.length,0);
 const b=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production:p});assert.equal(validateSample(read(new URL(c.sample,root)),b).cells.length,4);assert.equal(filterAssets(b.items,{mode:'representatives'}).length,4);assert.equal(filterAssets(b.items,{mode:'animation'}).length,0);
 const entries=mapping.entries.filter(x=>x.size===size);assert.equal(new Set(entries.map(x=>x.role)).size,12);assert.equal(new Set(entries.filter(x=>x.reuse).map(x=>x.role)).size,8);
 for(const e of entries){
  const manifest=e.reuse?read(new URL(e.manifest,root)):m;assert.equal(manifest.tileset_id,e.collection);assert.equal(e.tile_ids.length,e.layout_cells[0]*e.layout_cells[1]);
  for(const [i,id] of e.tile_ids.entries()){
   const t=manifest.tiles.find(t=>t.id===id);assert(t);const source=e.reuse?new URL(t.source.path,new URL(e.manifest,root)):new URL(t.source.path,new URL(c.manifest,root));assert.equal(source.href,new URL(e.source_paths[i],root).href);
   const png=fs.readFileSync(source);assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);
  }
 }
 for(const t of m.tiles)for(const [k,v]of Object.entries(t.source))if(k.endsWith('_repository_path'))assert(fs.existsSync(new URL(v,root)));
 results.push({size,new_tiles:4,roles:12,reused_roles:8,reference_variants:entries.filter(x=>x.reuse).length,animations:0,autotiles:0,manifest_round_trip:true});
}
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify({passed:true,results},null,2)+'\n');console.log(JSON.stringify({passed:true,results}));
