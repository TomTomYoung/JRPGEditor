import fs from 'node:fs';import assert from 'node:assert/strict';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {createTileset} from '../../../../src/tileset-model.mjs';
import {validateCatalog,normalizeCollection,validateSample,filterAssets} from '../../../../src/asset-library-model.mjs';
import {resolveAnimationFrame} from '../../../../src/tileset-animation.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url),url='https://example.test/DQ1Editor/',read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read(new URL('assets/catalog.json',root)),snapshot=read(new URL('source/assets--catalog.json',batch)),next=read(new URL('next-batch.json',batch));assert.deepEqual(catalog,snapshot);validateCatalog(catalog,url);assert.equal(catalog.collections.length,92);
const references=read(new URL('source/repository-images.json',batch)),tracked=new Map(references.entries.map(x=>[x.path,x]));const registered=new Set(),rows=[];
const track=u=>{const p=new URL(u).pathname.slice('/DQ1Editor/'.length);assert(tracked.has(p),p);registered.add(p);};
for(const c of catalog.collections){
 const manifest=read(new URL(c.manifest,root)),production=c.production?read(new URL(c.production,root)):null,normalized=normalizeCollection(c,manifest,{root:url,production});
 if(c.kind==='tileset'){assert.deepEqual(validateTileset(manifest),[]);assert.deepEqual(parseTileset(serializeTileset(manifest)),manifest);assert.equal(production.status,'candidate');assert.equal(production.user_approved,false);track(normalized.atlasURL);}
 for(const item of normalized.items){if(item.image)track(item.image);if(c.kind==='monsters')assert.equal(item.status,'approved');}
 if(c.sample)validateSample(read(new URL(c.sample,root)),normalized);
 rows.push({id:c.id,kind:c.kind,manifest:c.manifest,production:c.production??null,sample:c.sample??null,tiles_or_monsters:normalized.items.length,representatives:filterAssets(normalized.items,{mode:'representatives'}).length,animations:manifest.animations?.length??0,autotiles:manifest.autotiles?.length??0,status:production?.status??'per-monster-approved',user_approved:production?.user_approved??null,schema_and_references_valid:true});
}
assert.equal(registered.size,tracked.size);assert.equal(rows.filter(r=>r.kind==='tileset').length,91);
const future=[],fixtures=[];let boundaries=0;
for(const size of next.sizes){
 const id=`${next.batch}-${size}`,m=createTileset({tilesetId:id,tileWidth:size,atlasWidth:4*size,atlasHeight:2*size,packing:'row-major'});
 m.tiles=Object.entries(next.ids).map(([name,id])=>({id,name,group:['down','left','right','up'][Math.floor(id/2)],tags:['walk','candidate'],rect:{x:Math.floor(id/2)*size,y:(id%2)*size,w:size,h:size},source:{path:`source/${name}.png`}}));
 m.animations=['down','left','right','up'].map((direction,i)=>({id:`villager-female-${direction}`,frames:[2*i,2*i+1],durations_ms:[180,180],loop:true}));m.autotiles=[];
 assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
 const c={id,kind:'tileset',name:id,manifest:`${next.path}/generated-${size}/manifest.json`},n=normalizeCollection(c,m,{root:url,production:{status:'candidate',user_approved:false}});
 assert.equal(filterAssets(n.items,{mode:'representatives'}).length,4);const sample={format:'dq1editor-tileset-preview',width:4,height:2,cells:m.tiles.map(t=>({x:Math.floor(t.id/2),y:t.id%2,tile_id:t.id}))};validateSample(sample,n);
 for(const a of m.animations)for(const t of [0,179,180,359,360,539,540,719,720,900]){assert.equal(resolveAnimationFrame(a,t),a.frames[Math.floor((t%360)/180)]);boundaries++;}
 assert(!catalog.collections.some(x=>x.id===id));future.push(c);fixtures.push({size,tiles:8,atlas:[4*size,2*size],sample_cells:8,representatives:4,animations:4,period_ms:360,source_pngs_produced:false,registered:false,valid:true});
}
assert.equal(validateCatalog({...catalog,collections:[...catalog.collections,...future]},url).collections.length,94);
const expanded=[...catalog.collections];while(expanded.length<101)expanded.push({...future[0],id:`capacity-fixture-${expanded.length}`});validateCatalog({...catalog,collections:expanded.slice(0,100)},url);assert.throws(()=>validateCatalog({...catalog,collections:expanded},url),/コレクション数/);
const report={passed:true,base_commit:references.base_commit,catalog_collections:92,tileset_collections:91,approved_monsters:40,registered_image_paths:registered.size,existing_catalog_unchanged:true,collections:rows,planned_fixtures:fixtures,animation_boundary_checks:boundaries,capacity:{limit:100,current:92,current_free:8,planned_total:94,free_after_next:6,accepts100:true,rejects101:true},generation_calls:0,production_pngs_added:0};
const output=JSON.stringify(report,null,2)+'\n',target=new URL('evidence/catalog-validation.json',batch);if(process.argv.includes('--check'))assert.equal(fs.readFileSync(target,'utf8'),output);else fs.writeFileSync(target,output);
console.log(JSON.stringify({passed:true,catalog:92,tilesets:91,monsters:40,image_paths:registered.size,planned_collections:2,animation_boundaries:boundaries}));
