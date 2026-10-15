// Metadata scale measurement, not an image-load benchmark or a timing pass/fail gate.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {validateCatalog,collectionPage,LIMITS} from '../src/asset-library-model.mjs';
const catalog=JSON.parse(fs.readFileSync(new URL('../assets/catalog.json',import.meta.url)));
const root='https://example.test/DQ1Editor/',results=[];
for(const count of [100,1000,10000]){
  const input={...catalog,collections:Array.from({length:count},(_,i)=>({...catalog.collections[i%catalog.collections.length],id:`scale-${i}`}))};
  const bytes=Buffer.byteLength(JSON.stringify(input));assert(bytes<=LIMITS.jsonBytes);
  const samples=[];
  for(let i=0;i<3;i++){
    const start=performance.now(),valid=validateCatalog(input,root),validated=performance.now();
    const page=collectionPage(valid.collections,{query:'32px'}),finished=performance.now();
    assert.equal(valid.collections.length,count);assert(page.items.length<=25);
    samples.push({validate_ms:validated-start,search_and_page_ms:finished-validated});
  }
  results.push({collections:count,json_bytes:bytes,rendered_collection_buttons_max:25,
    validate_ms:Number((samples.reduce((n,s)=>n+s.validate_ms,0)/samples.length).toFixed(2)),
    search_and_page_ms:Number((samples.reduce((n,s)=>n+s.search_and_page_ms,0)/samples.length).toFixed(2))});
}
console.log(JSON.stringify({scope:'synthetic metadata; no asset image loading',node:process.version,results},null,2));
