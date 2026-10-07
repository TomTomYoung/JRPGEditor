// Real asset manager + tileset editor, static variants. Requires Playwright/Chromium.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright':'playwright');
const batch=path.resolve(__dirname,'..'),root=path.resolve(batch,'../../..'),evidence=path.join(batch,'evidence'),prefix=path.basename(batch),errors=[],badResponses=[];
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(!u.pathname.startsWith('/DQ1Editor/')){res.writeHead(404).end();return;}const f=path.resolve(root,decodeURIComponent(u.pathname.slice(11)));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(fs.readFileSync(f));});
// Keep automated save requests below five per second; still click and verify every PNG.
let lastSave=0;async function paceSave(){const delay=220-(Date.now()-lastSave);if(delay>0)await new Promise(resolve=>setTimeout(resolve,delay));lastSave=Date.now();}
const consoleMessages=[];const watch=p=>{p.on('console',m=>{if(['error','warning'].includes(m.type()))consoleMessages.push({type:m.type(),text:m.text()});});p.on('pageerror',e=>errors.push(String(e)));p.on('response',r=>{if(r.status()>=400)badResponses.push({url:r.url(),status:r.status()});});};
async function fonts(p){if(process.env.DQ1_FONT_CSS)await p.addStyleTag({content:fs.readFileSync(process.env.DQ1_FONT_CSS,'utf8')+"\nbody,button,input,select,textarea{font-family:'Noto Sans JP',system-ui,sans-serif!important}"});await p.evaluate(()=>document.fonts.ready);}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/DQ1Editor/`;
 const browser=await chromium.launch({headless:true,...(process.env.DQ1_CHROMIUM?{executablePath:process.env.DQ1_CHROMIUM}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});const context=await browser.newContext({viewport:{width:1500,height:1080},acceptDownloads:true});const results=[];let page,stage={phase:"start"};
 try{
  page=await context.newPage();watch(page);
  for(const size of [32,16]){
   const id=`${prefix}-${size}`,c=JSON.parse(fs.readFileSync(path.join(root,'assets/catalog.json'))).collections.find(c=>c.id===id),m=JSON.parse(fs.readFileSync(path.join(root,c.manifest)));
   await page.goto(base+`assets.html?collection=${id}`);await page.waitForFunction(id=>document.body.dataset.ready==='true'&&document.body.dataset.collection===id,id);
   await fonts(page);assert.equal(await page.locator('#gallery button.asset').count(),56);assert.match(await page.locator('#sourceStatus').innerText(),/candidate/);assert.equal(await page.locator('#autotileRule option').count(),2);
   await page.locator('#mode').selectOption('animation');assert.equal(await page.locator('#gallery button.asset').count(),0);await page.locator('#mode').selectOption('all');assert.equal(await page.locator('#gallery button.asset').count(),56);
   await page.evaluate(async({base,manifestPath,m,size,prefix})=>{
    const images=new Map();for(const t of m.tiles)images.set(t.id,await createImageBitmap(await(await fetch(new URL(t.source.path,new URL(manifestPath,base)))).blob()));window.qaImages=images;
    window.qaCompare=(canvasId,im,repeat=false)=>{const c=document.getElementById(canvasId),e=document.createElement('canvas');e.width=c.width;e.height=c.height;const ctx=e.getContext('2d');ctx.imageSmoothingEnabled=false;if(repeat){for(let y=0;y<3;y++)for(let x=0;x<3;x++)ctx.drawImage(im,x*64,y*64,64,64);}else ctx.drawImage(im,0,0,e.width,e.height);const a=c.getContext('2d').getImageData(0,0,e.width,e.height).data,b=ctx.getImageData(0,0,e.width,e.height).data;return a.every((v,i)=>v===b[i]);};
    window.qaSample=await createImageBitmap(await(await fetch(base+`assets/tilesets/${prefix}/evidence/sample-map-closed-${size}.png`)).blob());
   },{base,manifestPath:c.manifest,m,size,prefix});
   await page.locator('#sampleCanvas').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(evidence,`sample-closed-browser-${size}.png`),fullPage:false});
   const downloads=[],checks=[];const provenanceURLs=new Set();
   for(const t of m.tiles){
    stage={size,phase:"library-save",tile:t.id,completed:downloads.length};if(downloads.length%25===0)console.log(JSON.stringify(stage));
    await page.locator(`#gallery button.asset[data-id="${t.id}"]`).click();await page.waitForFunction(()=>!document.getElementById('savePNG').disabled);
    assert.match(await page.locator('#selectedMeta').innerText(),new RegExp('ID '+t.id+'(?: |・|$)'));
    const pixels=await page.evaluate(id=>({selected:qaCompare('selectedCanvas',qaImages.get(id)),repeat:qaCompare('repeatCanvas',qaImages.get(id),true),sample:qaCompare('sampleCanvas',qaSample)}),t.id);assert.equal(pixels.selected,true);assert.equal(pixels.repeat,true);assert.equal(pixels.sample,true);checks.push({id:t.id,...pixels});
    await paceSave();const promise=page.waitForEvent('download');await page.locator('#savePNG').click();const download=await promise;assert.equal(await download.failure(),null);const got=fs.readFileSync(await download.path());
    assert.equal(got.readUInt32BE(16),size);assert.equal(got.readUInt32BE(20),size);
    assert(await page.evaluate(async({b64,id})=>{const im=new Image();im.src='data:image/png;base64,'+b64;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const ctx=c.getContext('2d');ctx.drawImage(im,0,0);const a=ctx.getImageData(0,0,c.width,c.height).data;ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(qaImages.get(id),0,0);const b=ctx.getImageData(0,0,c.width,c.height).data;return a.every((v,i)=>v===b[i]);},{b64:got.toString('base64'),id:t.id}));downloads.push({id:t.id,filename:download.suggestedFilename(),pixel_match:true});
    for(const [k,v] of Object.entries(t.source))if(k.endsWith('_repository_path'))provenanceURLs.add(v);
   }
   for(const url of provenanceURLs)assert.equal((await page.request.get(base+url)).status(),200,url);
   const ruleChecks=[];for(const rule of m.autotiles){await page.locator('#autotileRule').selectOption(rule.id);assert.equal(await page.locator('#autotileGallery button').count(),16);for(let mask=0;mask<16;mask++){await page.locator('#autotileGallery button').nth(mask).click();assert.match(await page.locator('#selectedMeta').innerText(),new RegExp('ID '+rule.members[String(mask)]+'(?: |・|$)'));}ruleChecks.push({id:rule.id,selected_masks:16});}
   const brush=await page.evaluate(async({base,m})=>{const {verifyBrush,verifyLayout}=await import(base+'assets/tilesets/interior-wall-autotile-generated-r001/scripts/verify_brush.mjs');const layout=await(await fetch(base+'assets/tilesets/interior-wall-autotile-generated-r001/source/plan-planned-layout.json')).json();return {...verifyBrush(m),layout:verifyLayout(m,layout)};},{base,m});
   await page.locator('#mode').selectOption('representatives');assert.equal(await page.locator('#gallery button.asset').count(),56);await page.locator('#gallery button.asset[data-id="215"]').click();await fonts(page);await page.screenshot({path:path.join(evidence,`library-${size}.png`),fullPage:false});
   const popup=context.waitForEvent('page');await page.locator('#editTile').click();const editor=await popup;watch(editor);await editor.waitForFunction(id=>document.body.dataset.libraryLoaded===id,id);assert.equal(await editor.locator('#tileLibrary button').count(),56);assert.equal(await editor.locator('#animationList option').count(),0);assert.equal(await editor.locator('#autotileList option').count(),2);
   const editorNames=[],editorExports=[];for(let i=0;i<m.tiles.length;i++){
    stage={size,phase:'editor-export',tile:m.tiles[i].id,completed:editorExports.length};if(i%25===0)console.log(JSON.stringify(stage));
    await editor.locator('#tileLibrary button').nth(i).click();editorNames.push(await editor.locator('#tileName').inputValue());assert.equal(await editor.locator('#tileId').inputValue(),String(m.tiles[i].id));
    await paceSave();const promise=editor.waitForEvent('download');await editor.locator('#exportTile').click();const download=await promise;assert.equal(await download.failure(),null);const bytes=fs.readFileSync(await download.path());
    assert(await editor.evaluate(async({b64,url})=>{const a=new Image(),b=new Image();a.src='data:image/png;base64,'+b64;b.src=url;await Promise.all([a.decode(),b.decode()]);const c=document.createElement('canvas');c.width=a.width;c.height=a.height;const ctx=c.getContext('2d');ctx.drawImage(a,0,0);const x=ctx.getImageData(0,0,c.width,c.height).data;ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(b,0,0);const y=ctx.getImageData(0,0,c.width,c.height).data;return x.every((v,j)=>v===y[j]);},{b64:bytes.toString('base64'),url:new URL(m.tiles[i].source.path,new URL(c.manifest,base)).href}));editorExports.push({id:m.tiles[i].id,pixel_match:true});
   }assert.deepEqual(editorNames,m.tiles.map(t=>t.name));await editor.locator('#tileLibrary button').nth(55).click();await fonts(editor);await editor.screenshot({path:path.join(evidence,`editor-${size}.png`),fullPage:false});await editor.close();
   // Test the saved open-door fixture through the real loader/rendering UI.
   // Only the test catalog's sample path changes; repository catalog stays closed-door.
   stage={size,phase:'open-door-sample'};
   await page.route('**/assets/catalog.json',async route=>{
    const catalog=JSON.parse(fs.readFileSync(path.join(root,'assets/catalog.json'),'utf8'));
    catalog.collections.find(entry=>entry.id===id).sample=c.sample.replace('sample-map.json','sample-map-open.json');
    await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(catalog)});
   });
   await page.goto(base+`assets.html?collection=${id}`);await page.waitForFunction(id=>document.body.dataset.ready==='true'&&document.body.dataset.collection===id,id);await fonts(page);
   const openMatch=await page.evaluate(async({base,size,prefix})=>{
    const image=await createImageBitmap(await(await fetch(base+`assets/tilesets/${prefix}/evidence/sample-map-open-${size}.png`)).blob());
    const actual=document.getElementById('sampleCanvas'),expected=document.createElement('canvas');expected.width=image.width;expected.height=image.height;expected.getContext('2d').drawImage(image,0,0);
    if(actual.width!==image.width||actual.height!==image.height)return false;
    const a=actual.getContext('2d').getImageData(0,0,image.width,image.height).data,b=expected.getContext('2d').getImageData(0,0,image.width,image.height).data;return a.every((v,i)=>v===b[i]);
   },{base,size,prefix});assert.equal(openMatch,true);
   await page.locator('#sampleCanvas').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(evidence,`sample-open-browser-${size}.png`),fullPage:false});await page.unroute('**/assets/catalog.json');
   results.push({collection:id,tiles:56,animations:0,autotiles:2,rule_checks:ruleChecks,brush,png_downloads:downloads,canvas_checks:checks,source_url_reads:provenanceURLs.size,editor_tiles:56,editor_names:editorNames,editor_png_exports:editorExports,sample_cells:1300,open_door_sample:{pixel_match:openMatch,fixture:"test-only catalog sample path points to saved sample-map-open.json"}});
  }
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(evidence,'library-16-mobile.png'),fullPage:false});const mobile=await page.evaluate(()=>({viewport:innerWidth,document_width:document.documentElement.scrollWidth,horizontal_overflow_px:Math.max(0,document.documentElement.scrollWidth-innerWidth)}));assert.equal(mobile.horizontal_overflow_px,0);assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);
  fs.writeFileSync(path.join(evidence,'browser-validation.json'),JSON.stringify({date:'2026-10-07',browser:await browser.version(),passed:true,minimum_save_interval_ms:220,results,mobile,page_errors:errors,bad_responses:badResponses,scope:'all112 PNG saves and editor exports, selected/repeat/mixed sample pixels, all64 rule-mask selections, actual brush module in Chromium (no paint UI in tileset editor); open/closed door samples via actual loader (open fixture uses test catalog override); no gameplay apply'},null,2)+'\n');console.log(JSON.stringify({passed:true,collections:2,png_downloads:112,selected_checks:112,repeat_checks:112,mixed_map_checks:112,rule_mask_selections:64,page_errors:errors,bad_responses:badResponses}));
 }catch(error){
  if(page)await page.screenshot({path:path.join(evidence,'browser-debug-failure.png'),fullPage:false}).catch(()=>{});
  fs.writeFileSync(path.join(evidence,'browser-debug-failure.json'),JSON.stringify({passed:false,stage,error:String(error),page_errors:errors,bad_responses:badResponses,console:consoleMessages},null,2)+'\n');throw error;
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
