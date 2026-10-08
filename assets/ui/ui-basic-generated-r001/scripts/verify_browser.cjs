// Real asset manager + tileset editor, static UI parts. Requires Playwright/Chromium.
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
   await fonts(page);assert.equal(await page.locator('#gallery button.asset').count(),13);assert.match(await page.locator('#sourceStatus').innerText(),/candidate/);assert.equal(await page.locator('#autotileRule option').count(),0);
   await page.locator('#mode').selectOption('animation');assert.equal(await page.locator('#gallery button.asset').count(),0);await page.locator('#mode').selectOption('all');assert.equal(await page.locator('#gallery button.asset').count(),13);
   await page.evaluate(async({base,manifestPath,m,size,prefix})=>{
    const images=new Map();for(const t of m.tiles)images.set(t.id,await createImageBitmap(await(await fetch(new URL(t.source.path,new URL(manifestPath,base)))).blob()));window.qaImages=images;
    window.qaCompare=(canvasId,im,repeat=false)=>{const c=document.getElementById(canvasId),e=document.createElement('canvas');e.width=c.width;e.height=c.height;const ctx=e.getContext('2d');ctx.imageSmoothingEnabled=false;if(repeat){for(let y=0;y<3;y++)for(let x=0;x<3;x++)ctx.drawImage(im,x*64,y*64,64,64);}else ctx.drawImage(im,0,0,e.width,e.height);const a=c.getContext('2d').getImageData(0,0,e.width,e.height).data,b=ctx.getImageData(0,0,e.width,e.height).data;return a.every((v,i)=>v===b[i]);};
    window.qaSample=await createImageBitmap(await(await fetch(base+`assets/ui/${prefix}/evidence/sample-map-${size}.png`)).blob());
   },{base,manifestPath:c.manifest,m,size,prefix});
   await page.locator('#sampleCanvas').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(evidence,`sample-browser-${size}.png`),fullPage:false});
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
   await page.locator('#mode').selectOption('representatives');assert.equal(await page.locator('#gallery button.asset').count(),13);await page.locator('#gallery button.asset[data-id="12"]').click();await fonts(page);await page.screenshot({path:path.join(evidence,`library-${size}.png`),fullPage:false});
   const popup=context.waitForEvent('page');await page.locator('#editTile').click();const editor=await popup;watch(editor);await editor.waitForFunction(id=>document.body.dataset.libraryLoaded===id,id);assert.equal(await editor.locator('#tileLibrary button').count(),13);assert.equal(await editor.locator('#animationList option').count(),0);assert.equal(await editor.locator('#autotileList option').count(),0);
   const editorNames=[],editorExports=[];for(let i=0;i<m.tiles.length;i++){
    stage={size,phase:'editor-export',tile:m.tiles[i].id,completed:editorExports.length};if(i%25===0)console.log(JSON.stringify(stage));
    await editor.locator('#tileLibrary button').nth(i).click();editorNames.push(await editor.locator('#tileName').inputValue());assert.equal(await editor.locator('#tileId').inputValue(),String(m.tiles[i].id));
    await paceSave();const promise=editor.waitForEvent('download');await editor.locator('#exportTile').click();const download=await promise;assert.equal(await download.failure(),null);const bytes=fs.readFileSync(await download.path());
    assert(await editor.evaluate(async({b64,url})=>{const a=new Image(),b=new Image();a.src='data:image/png;base64,'+b64;b.src=url;await Promise.all([a.decode(),b.decode()]);const c=document.createElement('canvas');c.width=a.width;c.height=a.height;const ctx=c.getContext('2d');ctx.drawImage(a,0,0);const x=ctx.getImageData(0,0,c.width,c.height).data;ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(b,0,0);const y=ctx.getImageData(0,0,c.width,c.height).data;return x.every((v,j)=>v===y[j]);},{b64:bytes.toString('base64'),url:new URL(m.tiles[i].source.path,new URL(c.manifest,base)).href}));editorExports.push({id:m.tiles[i].id,pixel_match:true});
   }assert.deepEqual(editorNames,m.tiles.map(t=>t.name));await editor.locator('#tileLibrary button').nth(12).click();await fonts(editor);await editor.screenshot({path:path.join(evidence,`editor-${size}.png`),fullPage:false});await editor.close();
   results.push({collection:id,tiles:13,animations:0,autotiles:0,png_downloads:downloads,canvas_checks:checks,source_url_reads:provenanceURLs.size,editor_tiles:13,editor_names:editorNames,editor_png_exports:editorExports,sample_cells:48});
  }
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(evidence,'library-16-mobile.png'),fullPage:false});const mobile=await page.evaluate(()=>({viewport:innerWidth,document_width:document.documentElement.scrollWidth,horizontal_overflow_px:Math.max(0,document.documentElement.scrollWidth-innerWidth)}));assert.equal(mobile.horizontal_overflow_px,0);assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);
  stage={phase:'batch-compositor'};
  const fixture=await context.newPage();watch(fixture);await fixture.goto(base+`assets/ui/${prefix}/preview.html`);await fixture.waitForFunction(()=>document.body.dataset.ready==='true');await fonts(fixture);
  const fixtureChecks=await fixture.evaluate(async({base,prefix})=>{
   const compare=async(c,url)=>{const im=new Image();im.src=url;await im.decode();const expected=document.createElement('canvas');expected.width=im.width;expected.height=im.height;expected.getContext('2d').drawImage(im,0,0);if(c.width!==im.width||c.height!==im.height)return false;const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data,b=expected.getContext('2d').getImageData(0,0,c.width,c.height).data;return a.every((v,i)=>v===b[i]);};
   const frames=[],scenes=[],texts=[],geometry=await(await fetch('./source/plan-geometry-contract.json')).json();
   for(const size of [32,16]){
    for(const [w,h] of geometry.frame.cases_cells){const c=document.createElement('canvas');c.width=w*size;c.height=h*size;uiPreview.drawFrame(c.getContext('2d'),size,w,h);frames.push({size,cells:[w,h],pixel_match:await compare(c,base+`assets/ui/${prefix}/evidence/frame-${size}-${w}x${h}.png`)});}
    for(const bg of Object.keys(uiPreview.layout.backgrounds))for(const scene of uiPreview.layout.scenes){const c=document.createElement('canvas');uiPreview.renderScene(c,size,scene.id,bg,false);scenes.push({size,scene:scene.id,background:bg,pixel_match:await compare(c,base+`assets/ui/${prefix}/evidence/scene-${scene.id}-${size}-${bg}-no-text.png`)});const text=uiPreview.renderScene(c,size,scene.id,bg,true);texts.push(text);}
   }
   return {frames,scenes,texts};
  },{base,prefix});assert.equal(fixtureChecks.frames.length,12);assert.equal(fixtureChecks.scenes.length,24);assert(fixtureChecks.frames.every(x=>x.pixel_match));assert(fixtureChecks.scenes.every(x=>x.pixel_match));assert(fixtureChecks.texts.every(x=>x.text_checks.every(t=>t.within_panel)));
  const views=[];
  for(const size of [32,16])for(const bg of ['dark','light','checker'])for(const zoom of [1,3]){
   await fixture.locator('#size').selectOption(String(size));await fixture.locator('#background').selectOption(bg);await fixture.locator('#zoom').selectOption(String(zoom));
   const dimensions=await fixture.locator('#scenes canvas').evaluateAll(cs=>cs.map(c=>({width:c.width,height:c.height,css_width:c.getBoundingClientRect().width,css_height:c.getBoundingClientRect().height})));
   assert(dimensions.every(c=>c.css_width===c.width*zoom&&c.css_height===c.height*zoom));
   await fixture.screenshot({path:path.join(evidence,`fixture-${size}-${bg}-${zoom}x.png`),fullPage:true});views.push({size,background:bg,zoom,canvases:dimensions});
   if(bg==='dark'&&zoom===1)for(const name of ['minimum','dialogue','menu','selection']){const b64=await fixture.locator(`canvas[data-scene="${name}"]`).evaluate(c=>c.toDataURL('image/png').split(',')[1]);fs.writeFileSync(path.join(evidence,`scene-${name}-${size}-live-text.png`),Buffer.from(b64,'base64'));}
  }
  await fixture.close();assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);
  fs.writeFileSync(path.join(evidence,'browser-validation.json'),JSON.stringify({date:'2026-10-08',browser:await browser.version(),passed:true,minimum_save_interval_ms:220,results,mobile,fixture:{...fixtureChecks,views},page_errors:errors,bad_responses:badResponses,scope:'All26 real library PNG saves and editor PNG exports; selected/repeat/sample pixels; 12 assembled frames +24 text-free composites pixel-equal to Pillow; live-text bounds; native/3x across3 backgrounds. Batch-only compositor, no game UI integration.'},null,2)+'\n');console.log(JSON.stringify({passed:true,collections:2,png_downloads:26,editor_exports:26,selected_checks:26,repeat_checks:26,sample_checks:26,frame_composites:12,scene_composites:24,fixture_views:12,page_errors:errors,bad_responses:badResponses}));
 }catch(error){
  if(page)await page.screenshot({path:path.join(evidence,'browser-debug-failure.png'),fullPage:false}).catch(()=>{});
  fs.writeFileSync(path.join(evidence,'browser-debug-failure.json'),JSON.stringify({passed:false,stage,error:String(error),page_errors:errors,bad_responses:badResponses,console:consoleMessages},null,2)+'\n');throw error;
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
