import fs from 'node:fs';import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample} from '../../../../src/asset-library-model.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url),read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root)),before=read(new URL('source/catalog-90.json',batch));
assert.equal(validateCatalog(catalog,'https://example.test/DQ1Editor/').collections.length,92);assert.deepEqual(catalog.collections.slice(0,90),before.collections);
assert.deepEqual(catalog.collections.slice(90),read(new URL('collections.json',batch)).collections);
const results=[];
for(const c of catalog.collections){
 if(c.kind!=='tileset')continue;const m=read(new URL(c.manifest,root));assert.deepEqual(validateTileset(m),[],c.id);assert.deepEqual(parseTileset(serializeTileset(m)),m);
 if(!c.id.startsWith('ui-status-icons-generated-r001-'))continue;
 const production=read(new URL(c.production,root)),sample=read(new URL(c.sample,root)),normalized=normalizeCollection(c,m,{root:'https://example.test/DQ1Editor/',production});
 assert.equal(production.status,'candidate');assert.equal(production.user_approved,false);assert.equal(m.tiles.length,6);assert.deepEqual(m.tiles.map(t=>t.id),[0,1,2,3,4,5]);assert.deepEqual(m.animations,[]);assert.deepEqual(m.autotiles,[]);validateSample(sample,normalized);assert.equal(new Set(sample.cells.map(c=>c.tile_id)).size,6);
 for(const t of m.tiles)assert(fs.existsSync(new URL(t.source.path,new URL(c.manifest,root))));
 results.push({collection:c.id,tiles:6,atlas:[m.atlas.width,m.atlas.height],sample_cells:6,animations:0,autotiles:0,source_pngs_exist:true,semantic_round_trip:true,candidate:true,user_approved:false});
}
assert.equal(results.length,2);
const report={passed:true,catalog_collections:92,prior90_collections_unchanged:true,tileset_manifests_valid:91,results};fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
