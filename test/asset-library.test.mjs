import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {assetURL,validateCatalog,collectionPage,COLLECTION_PAGE_SIZE,normalizeCollection,filterAssets,validateSample,reviewKey,reviewState,validateReviews,mergeReviews,editorLink,REVIEW_FORMAT} from '../src/asset-library-model.mjs';
const root='https://example.test/DQ1Editor/';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const catalog=read('assets/catalog.json'),collection=catalog.collections.find(c=>c.id==='overworld');
const manifest=read(collection.manifest),production=read(collection.production),sample=read(collection.sample);
const bundle=()=>normalizeCollection(collection,manifest,{root,production});
const entry=(change={})=>({collection:'overworld',id:0,status:'keep',favorite:true,note:'岸との接続を確認',fingerprint:'a'.repeat(64),updatedAt:'2026-09-09T00:00:00.000Z',...change});
const reviews=(records=[])=>({format:REVIEW_FORMAT,version:1,records});
test('asset library: catalogue resolves inside project subpath',()=>{assert.equal(validateCatalog(catalog,root).collections.length,catalog.collections.length);assert.equal(assetURL('atlas.png',new URL('assets/tilesets/overworld/',root),root),root+'assets/tilesets/overworld/atlas.png');});
const largeCatalog=count=>({...catalog,collections:Array.from({length:count},(_,i)=>({...collection,id:`set-${i}`,name:`村人 ${i} / ${i%2?16:32}px`}))});
test('asset library: 101 and 10001 collections preserve IDs, order and independent data',()=>{
  for(const count of [101,10001]){
    const input=largeCatalog(count),valid=validateCatalog(input,root);
    assert.deepEqual(valid,input);assert.equal(valid.collections.at(-1).id,`set-${count-1}`);
    valid.collections[0].name='edited';assert.notEqual(input.collections[0].name,'edited');
    input.collections.at(-1).id=input.collections[0].id;assert.throws(()=>validateCatalog(input,root),/重複/);
  }
});
test('asset library: catalogue shape and local paths remain validated after count cap removal',()=>{
  for(const collections of [null,{},[]])assert.throws(()=>validateCatalog({...catalog,collections},root),/コレクション数/);
  const input=largeCatalog(101);input.collections[100].manifest='https://example.test/remote.json';assert.throws(()=>validateCatalog(input,root),/素材パス/);
});
test('asset library: collection pages cover all entries exactly once without changing IDs',()=>{
  const input=largeCatalog(1001).collections,ids=[];
  for(let page=0;page<41;page++){
    const view=collectionPage(input,{page});assert(view.items.length<=COLLECTION_PAGE_SIZE);assert.equal(view.page,page);assert.equal(view.total,1001);ids.push(...view.items.map(c=>c.id));
  }
  assert.deepEqual(ids,input.map(c=>c.id));assert.equal(collectionPage(input,{page:999}).items[0].id,'set-1000');
  assert.equal(collectionPage(input,{page:-1}).page,0);assert.equal(collectionPage(input,{page:NaN}).page,0);
});
test('asset library: collection metadata search intersects type and clamps pages after filtering',()=>{
  const input=largeCatalog(101).collections;input.push({...input[0],id:'monster-set',name:'モンスター一覧',kind:'monsters'});
  const before=JSON.stringify(input);
  assert.equal(collectionPage(input,{query:'村人 32PX',kind:'tileset',page:999}).total,51);
  assert.deepEqual(collectionPage(input,{query:'set-100 32px',page:999}).items.map(c=>c.id),['set-100']);
  assert.equal(collectionPage(input,{query:'モンスター',kind:'monsters'}).items[0].id,'monster-set');
  const empty=collectionPage(input,{query:'no-match',page:999});assert.deepEqual(empty.items,[]);assert.equal(empty.page,0);assert.equal(empty.total,0);
  assert.equal(JSON.stringify(input),before);
});
test('asset library: rejects external URLs and all traversal forms',()=>{for(const p of ['https://evil.test/a.png','//evil.test/a.png','../a.png','%2e%2e/a.png','assets/../../a.png','assets\\a.png','/assets/a.png','assets/a.png?token=x','assets/a.png#x'])assert.throws(()=>assetURL(p,root,root),p);});
test('asset library: duplicate or unknown catalogue kind rejected',()=>{const c=structuredClone(catalog);c.collections.push(c.collections[0]);assert.throws(()=>validateCatalog(c,root));c.collections=[{...collection,kind:'scripts'}];assert.throws(()=>validateCatalog(c,root));});
test('asset library: repository data is not mutated',()=>{const before=JSON.stringify([manifest,production]);const b=bundle();b.items[0].metadata.name='edited';assert.equal(JSON.stringify([manifest,production]),before);});
test('asset library: stable logical IDs and source paths are preserved',()=>{const b=bundle();assert.equal(b.items.length,86);assert.equal(b.items.find(t=>t.id===100).name,'shore_00_f0');assert.match(b.items.find(t=>t.id===8).project,/projects\/town_entrance.paint.json$/);});
test('asset library: representative view excludes only extra frames',()=>{assert.equal(filterAssets(bundle().items,{mode:'representatives'}).length,36);assert.equal(filterAssets(bundle().items,{mode:'animation'}).length,17);assert.equal(filterAssets(bundle().items).length,86);});
test('asset library: Japanese, ID and multiple term search work',()=>{assert(filterAssets(bundle().items,{query:'草原'}).length);assert.equal(filterAssets(bundle().items,{query:'town entrance'}).length,1);assert.equal(filterAssets(bundle().items,{query:'nonexistent-word'}).length,0);});
test('asset library: group and favorite filters intersect',()=>{const b=bundle(),r=reviews([entry()]);assert.equal(filterAssets(b.items,{collectionId:'overworld',records:r.records,favorites:true,group:b.items[0].group}).length,1);});
test('asset library: only current image reviews appear as reviewed',()=>{const b=bundle(),r=[entry()];assert.equal(filterAssets(b.items,{collectionId:'overworld',records:r,review:'keep',fingerprints:new Map([['0','b'.repeat(64)]])}).length,0);assert.equal(filterAssets(b.items,{collectionId:'overworld',records:r,review:'stale',fingerprints:new Map([['0','b'.repeat(64)]])}).length,1);});
test('asset library: unset, unknown and stale review states are distinct',()=>{assert.equal(reviewState(null).state,'unreviewed');assert.equal(reviewState(entry()).state,'unchecked');assert.equal(reviewState(entry(),'b'.repeat(64)).state,'stale');assert.equal(reviewState(entry(),'a'.repeat(64)).state,'keep');});
test('asset library: review round trip has no official approval fields',()=>{const r=validateReviews(reviews([entry({approved:true})]));assert(!('approved'in r.records[0]));assert.deepEqual(validateReviews(JSON.parse(JSON.stringify(r))),r);});
test('asset library: invalid import rejected before mutating existing records',()=>{const r=reviews([entry()]),before=JSON.stringify(r);assert.throws(()=>mergeReviews(r,reviews([entry({status:'approved'})])));assert.equal(JSON.stringify(r),before);});
test('asset library: duplicate review IDs and malformed fingerprints rejected',()=>{assert.throws(()=>validateReviews(reviews([entry(),entry()])));assert.throws(()=>validateReviews(reviews([entry({fingerprint:'bad'})])));assert.throws(()=>validateReviews(reviews([entry({note:'x'.repeat(2001)})])));});
test('asset library: collection and stable ID namespace prevent review collisions',()=>{assert.notEqual(reviewKey('overworld',0),reviewKey('other',0));assert.equal(mergeReviews(reviews([entry()]),reviews([entry({collection:'other'})])).records.length,2);});
test('asset library: incoming reviewed image replaces same-ID personal memo only',()=>{const old=reviews([entry()]),next=mergeReviews(old,reviews([entry({note:'new'})]));assert.equal(next.records[0].note,'new');assert.equal(old.records[0].note,'岸との接続を確認');});
test('asset library: sample validates all coordinates and IDs',()=>{assert.equal(validateSample(sample,bundle()).cells.length,sample.width*sample.height);const b=structuredClone(sample);b.cells[0].tile_id=999999;assert.throws(()=>validateSample(b,bundle()));});
test('asset library: duplicate sample coordinates and excessive dimensions rejected',()=>{const b=structuredClone(sample);b.cells[1]={...b.cells[0]};assert.throws(()=>validateSample(b,bundle()));b.width=100000;assert.throws(()=>validateSample(b,bundle()));});
test('asset library: malformed atlas dimensions and external source rejected',()=>{const m=structuredClone(manifest);m.atlas.width=1;assert.throws(()=>normalizeCollection(collection,m,{root}));m.atlas.width=256;m.tiles[0].source.path='https://evil.test/image.png';assert.throws(()=>normalizeCollection(collection,m,{root}));});
test('asset library: approved monsters never silently fall back to working paths',()=>{const c=catalog.collections.find(c=>c.kind==='monsters'),m={version:1,monsters:[{id:'moss_blob',name:'Moss Blob',status:'approved',path:'assets/monsters/generated/a.png'}]};assert.throws(()=>normalizeCollection(c,m,{root}));m.monsters[0].approved_path='assets/monsters/approved/moss_blob.png';assert.match(normalizeCollection(c,m,{root}).items[0].image,/approved\/moss_blob.png$/);});
test('asset library: editor links keep subpath and stable ID including zero',()=>{const u=new URL(editorLink('overworld',0,root));assert.equal(u.pathname,'/DQ1Editor/tileset.html');assert.equal(u.searchParams.get('tile'),'0');assert.throws(()=>editorLink('overworld',-1,root));});
test('asset library: catalogue registers real repository files',()=>{for(const c of catalog.collections){for(const key of ['manifest','sample','production'])if(c[key])assert(fs.existsSync(new URL('../'+c[key],import.meta.url)),c[key]);}});
test('asset library: no inline JavaScript or embedded atlas data in manager page',()=>{const text=fs.readFileSync(new URL('../assets.html',import.meta.url),'utf8');assert.match(text,/asset-library-browser.mjs/);assert(!/data:image\//.test(text));assert(!/<script>/.test(text));});

test('asset library: collection switches capture a request-local abort signal and reject stale commits',()=>{
  const text=fs.readFileSync(new URL('../src/asset-library-browser.mjs',import.meta.url),'utf8');
  assert.match(text,/const request=collectionRequests\.begin\(\)/);
  assert.match(text,/loadCollection\(collection,request\.signal\);if\(!request\.isCurrent\(\)\)return/);
  assert.ok((text.match(/if\(!request\.isCurrent\(\)\)return/g)||[]).length>=2,'load and fingerprint phases must both reject stale requests');
  assert.match(text,/b\.onclick=\(\)=>guarded\(\(\)=>requestCollection\(c\)\)/);
});
