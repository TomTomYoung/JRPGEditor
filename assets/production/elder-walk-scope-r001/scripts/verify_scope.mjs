import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createTileset} from '../../../../src/tileset-model.mjs';
import {validateTileset,parseTileset,serializeTileset} from '../../../../src/tileset-validation.mjs';
import {validateCatalog,normalizeCollection,validateSample,filterAssets} from '../../../../src/asset-library-model.mjs';
import {resolveAnimationFrame} from '../../../../src/tileset-animation.mjs';
const root=new URL('../../../../',import.meta.url),batch=new URL('../',import.meta.url),url='https://example.test/DQ1Editor/';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),catalog=read(new URL('assets/catalog.json',root)),before=read(new URL('source/assets--catalog.json',batch)),next=read(new URL('next-batch.json',batch));
assert.deepEqual(catalog,before);assert.equal(validateCatalog(catalog,url).collections.length,94);
const rows=[];
for(const c of catalog.collections){
 const m=read(new URL(c.manifest,root)),p=c.production?read(new URL(c.production,root)):null,n=normalizeCollection(c,m,{root:url,production:p});
 if(c.kind==='tileset'){assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);assert.equal(p.status,'candidate');assert.equal(p.user_approved,false);}
 if(c.sample)validateSample(read(new URL(c.sample,root)),n);
 if(c.kind==='monsters'){assert.equal(n.items.length,40);for(const item of n.items)assert.equal(item.status,'approved');}
 rows.push({id:c.id,kind:c.kind,items:n.items.length,valid:true});
}
assert.equal(rows.filter(r=>r.kind==='tileset').length,93);
const fixtures=[],future=[];let boundaryChecks=0;
for(const size of next.sizes){
 const id=`${next.batch}-${size}`,m=createTileset({tilesetId:id,tileWidth:size,atlasWidth:4*size,atlasHeight:2*size,packing:'row-major'});
 m.tiles=Object.entries(next.ids).map(([name,id])=>({id,name,tags:['candidate','walk','elder'],group:['down','left','right','up'][Math.floor(id/2)],rect:{x:Math.floor(id/2)*size,y:(id%2)*size,w:size,h:size},source:{path:`source/${name}.png`}}));
 m.animations=['down','left','right','up'].map((d,i)=>({id:`elder-${d}`,frames:[2*i,2*i+1],durations_ms:[180,180],loop:true}));m.autotiles=[];
 assert.deepEqual(validateTileset(m),[]);assert.deepEqual(parseTileset(serializeTileset(m)),m);
 const c={id,kind:'tileset',name:id,manifest:`${next.path}/generated-${size}/manifest.json`},n=normalizeCollection(c,m,{root:url,production:{status:'candidate',user_approved:false}});
 assert.equal(n.items.length,8);assert.equal(filterAssets(n.items,{mode:'representatives'}).length,4);assert.equal(filterAssets(n.items,{mode:'animation'}).length,4);
 const sample={format:'dq1editor-tileset-preview',width:4,height:2,cells:m.tiles.map(t=>({x:t.id>>1,y:t.id%2,tile_id:t.id}))};assert.equal(validateSample(sample,n).cells.length,8);
 for(const a of m.animations)for(const t of [0,179,180,359,360,539,540,719,720,1000000]){assert.equal(resolveAnimationFrame(a,t),a.frames[Math.floor(t%360/180)]);boundaryChecks++;}
 assert(!catalog.collections.some(x=>x.id===id));assert(!fs.existsSync(new URL(c.manifest,root)));
 future.push(c);fixtures.push({size,collection:id,tiles:8,representatives:4,animations:4,autotiles:0,sample_cells:8,period_ms:360,valid:true,registered:false,production_pngs_exist:false});
}
assert.equal(validateCatalog({...catalog,collections:[...catalog.collections,...future]},url).collections.length,96);
const capacity=[...catalog.collections,...future];while(capacity.length<101)capacity.push({...future[0],id:`capacity-fixture-${capacity.length}`});
validateCatalog({...catalog,collections:capacity.slice(0,100)},url);assert.throws(()=>validateCatalog({...catalog,collections:capacity},url),/コレクション数/);
const report={passed:true,current_catalog_unchanged:true,catalog:94,tilesets:93,approved_monsters:40,collections:rows,planned_fixtures:fixtures,animation_boundary_checks:boundaryChecks,capacity:{limit:100,current:94,planned_after_elder:96,remaining:4,accepts100:true,rejects101:true},generation_calls:0,production_pngs_added:0};
const output=JSON.stringify(report,null,2)+'\n',path=new URL('evidence/scope-validation.json',batch);
if(process.argv.includes('--check'))assert.equal(fs.readFileSync(path,'utf8'),output);else fs.writeFileSync(path,output);
console.log(JSON.stringify({passed:true,catalog:94,tilesets:93,planned_collections:2,boundary_checks:boundaryChecks,capacity:[94,96,100,101]}));
