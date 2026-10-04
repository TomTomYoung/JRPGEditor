import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample} from '../../../../src/asset-library-model.mjs';
const root = new URL('../../../../',import.meta.url);
const batch = new URL('../',import.meta.url);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root));
validateCatalog(catalog,'https://example.test/DQ1Editor/');
const results=[];
for(const size of [32,16]) {
  const c=catalog.collections.find(c=>c.id===`overworld-generated-r001-${size}`);
  assert(c);
  const manifest=read(new URL(c.manifest,root));
  assert.deepEqual(validateTileset(manifest),[]);
  assert.deepEqual(parseTileset(serializeTileset(manifest)),manifest);
  const production=read(new URL(c.production,root));
  assert.equal(production.status,'candidate');assert.equal(production.user_approved,false);
  const bundle=normalizeCollection(c,manifest,{root:'https://example.test/DQ1Editor/',production});
  const sample=validateSample(read(new URL(c.sample,root)),bundle);
  assert.equal(bundle.items.length,4);assert.equal(sample.cells.length,64);
  for(const tile of manifest.tiles) {
    for(const key of ['original_repository_path','prompt_repository_path','prompt_ja_repository_path'])
      assert(fs.existsSync(new URL(tile.source[key],root)));
  }
  results.push({collection:c.id,manifest_valid:true,semantic_round_trip:true,tiles:4,sample_cells:64,candidate:true});
}
fs.writeFileSync(new URL('evidence/manifest-validation.json',batch),JSON.stringify({passed:true,results},null,2)+'\n');
console.log(JSON.stringify({passed:true,collections:results.length}));
