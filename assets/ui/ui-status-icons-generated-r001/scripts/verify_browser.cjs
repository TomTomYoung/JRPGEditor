// Real asset manager + tileset editor, six static status icons. Requires Playwright/Chromium.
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
   await fonts(page);assert.equal(await page.locator('#gallery button.asset').count(),6);assert.match(await page.locator('#sourceStatus').innerText(),/candidate/);assert.equal(await page.locator('#autotileRule option').count(),0);
   await page.locator('#mode').selectOption('animation');assert.equal(await page.locator('#gallery button.asset').count(),0);await page.locator('#mode').selectOption('all');assert.equal(await page.locator('#gallery button.asset').count(),6);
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
   await page.locator('#mode').selectOption('representatives');assert.equal(await page.locator('#gallery button.asset').count(),6);await page.locator('#gallery button.asset[data-id="5"]').click();await fonts(page);await page.screenshot({path:path.join(evidence,`library-${size}.png`),fullPage:false});
   const popup=context.waitForEvent('page');await page.locator('#editTile').click();const editor=await popup;watch(editor);await editor.waitForFunction(id=>document.body.dataset.libraryLoaded===id,id);assert.equal(await editor.locator('#tileLibrary button').count(),6);assert.equal(await editor.locator('#animationList option').count(),0);assert.equal(await editor.locator('#autotileList option').count(),0);
   const editorNames=[],editorExports=[];for(let i=0;i<m.tiles.length;i++){
    stage={size,phase:'editor-export',tile:m.tiles[i].id,completed:editorExports.length};if(i%25===0)console.log(JSON.stringify(stage));
    await editor.locator('#tileLibrary button').nth(i).click();editorNames.push(await editor.locator('#tileName').inputValue());assert.equal(await editor.locator('#tileId').inputValue(),String(m.tiles[i].id));
    await paceSave();const promise=editor.waitForEvent('download');await editor.locator('#exportTile').click();const download=await promise;assert.equal(await download.failure(),null);const bytes=fs.readFileSync(await download.path());
    assert(await editor.evaluate(async({b64,url})=>{const a=new Image(),b=new Image();a.src='data:image/png;base64,'+b64;b.src=url;await Promise.all([a.decode(),b.decode()]);const c=document.createElement('canvas');c.width=a.width;c.height=a.height;const ctx=c.getContext('2d');ctx.drawImage(a,0,0);const x=ctx.getImageData(0,0,c.width,c.height).data;ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(b,0,0);const y=ctx.getImageData(0,0,c.width,c.height).data;return x.every((v,j)=>v===y[j]);},{b64:bytes.toString('base64'),url:new URL(m.tiles[i].source.path,new URL(c.manifest,base)).href}));editorExports.push({id:m.tiles[i].id,pixel_match:true});
   }assert.deepEqual(editorNames,m.tiles.map(t=>t.name));await editor.locator('#tileLibrary button').nth(5).click();await fonts(editor);await editor.screenshot({path:path.join(evidence,`editor-${size}.png`),fullPage:false});await editor.close();
   results.push({collection:id,tiles:6,animations:0,autotiles:0,png_downloads:downloads,canvas_checks:checks,source_url_reads:provenanceURLs.size,editor_tiles:6,editor_names:editorNames,editor_png_exports:editorExports,sample_cells:6});
  }
  await page.setViewportSize({width:390,height:844});await page.locator('#gallery').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(evidence,'library-16-mobile.png'),fullPage:false});const mobile=await page.evaluate(()=>({viewport:innerWidth,document_width:document.documentElement.scrollWidth,horizontal_overflow_px:Math.max(0,document.documentElement.scrollWidth-innerWidth)}));assert.equal(mobile.horizontal_overflow_px,0);assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);
  stage={phase:'status-layout'};await page.setViewportSize({width:1500,height:1080});await page.goto(base+`assets/ui/${prefix}/preview.html`);await page.waitForFunction(()=>document.body.dataset.ready==='true');await fonts(page);
  const references=JSON.parse(fs.readFileSync(path.join(evidence,'pixel-validation.json'))).scenes;
  const fixtureChecks=[],labelChecks=[],viewChecks=[],contactChecks=[];
  // Each sequence ends with none: compare the cleared canvas after occupied slots.
  for(const size of [16,32])for(const layout of ['row','grid'])for(const background of ['dark','light','checker'])for(const variant of ['all','one-0','one-1','one-2','one-3','one-4','one-5','none']){
   stage={phase:'status-layout',size,layout,background,variant};const ref=references.find(r=>r.size===size&&r.layout===layout&&r.background===background&&r.variant===variant);assert(ref);
   const result=await page.evaluate(async({size,layout,background,variant,url})=>{
    const options={size,layout,background,variant,zoom:1,labels:false};window.statusPreview.draw(options);const actual=document.getElementById('scene'),im=new Image();im.src=url;await im.decode();const expected=document.createElement('canvas');expected.width=im.width;expected.height=im.height;expected.getContext('2d').drawImage(im,0,0);
    const a=actual.getContext('2d').getImageData(0,0,actual.width,actual.height).data,b=expected.getContext('2d').getImageData(0,0,im.width,im.height).data;let different=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])different++;
    const text=window.statusPreview.draw({...options,labels:true});return {dimensions_match:actual.width===im.width&&actual.height===im.height,different_channels:different,text_metrics:text.textMetrics};
   },{size,layout,background,variant,url:base+`assets/ui/${prefix}/${ref.path}`});
   assert(result.dimensions_match);assert.equal(result.different_channels,0,JSON.stringify(stage));fixtureChecks.push({...stage,dimensions_match:true,rgba_match:true});
   for(const m of result.text_metrics){assert(m.width<=m.reserved_width+0.01);assert(m.height<=m.reserved_height+0.01);labelChecks.push({size,layout,background,variant,...m});}
  }
  for(const size of [16,32])for(const layout of ['row','grid'])for(const background of ['dark','light','checker'])for(const zoom of [1,3]){
   stage={phase:'controls',size,layout,background,zoom};for(const [id,value] of Object.entries({size,layout,background,zoom,variant:'all',labels:'yes'}))await page.locator('#'+id).selectOption(String(value));
   const measure=await page.locator('#scene').evaluate(c=>({width:c.width,height:c.height,css_width:c.getBoundingClientRect().width,css_height:c.getBoundingClientRect().height}));assert.equal(measure.css_width,measure.width*zoom);assert.equal(measure.css_height,measure.height*zoom);viewChecks.push({...stage,...measure});
   await page.screenshot({path:path.join(evidence,`preview-${size}-${layout}-${background}-${zoom}x.png`),fullPage:false});
   if(background==='dark'&&zoom===1){const data=await page.locator('#scene').evaluate(c=>c.toDataURL('image/png').split(',')[1]);fs.writeFileSync(path.join(evidence,`scene-${size}-${layout}-live-text.png`),Buffer.from(data,'base64'));}
  }
  for(const size of [16,32])for(const gray of ['no','yes']){
   await page.locator('#size').selectOption(String(size));await page.locator('#gray').selectOption(gray);await page.locator('#contact').evaluate(im=>im.decode());const d=await page.locator('#contact').evaluate(im=>({width:im.naturalWidth,height:im.naturalHeight,css_width:im.getBoundingClientRect().width}));assert.equal(d.width,6*size*4);assert.equal(d.height,3*size*5);assert.equal(d.css_width,d.width);contactChecks.push({size,gray,...d});
  }
  await page.setViewportSize({width:390,height:844});await page.locator('#size').selectOption('32');await page.locator('#zoom').selectOption('3');await page.locator('#contact').evaluate(im=>im.decode());await page.screenshot({path:path.join(evidence,'preview-mobile.png'),fullPage:false});const previewMobile=await page.evaluate(()=>({viewport:innerWidth,document_width:document.documentElement.scrollWidth,horizontal_overflow_px:Math.max(0,document.documentElement.scrollWidth-innerWidth),canvas_scrolls_within_surface:document.getElementById('scene').parentElement.scrollWidth>document.getElementById('scene').parentElement.clientWidth}));assert.equal(previewMobile.horizontal_overflow_px,0);assert(previewMobile.canvas_scrolls_within_surface);
  for(const url of await page.locator('.links a').evaluateAll(as=>as.map(a=>a.href)))assert.equal((await page.request.get(url)).status(),200,url);
  assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);assert.equal(fixtureChecks.length,96);assert.equal(labelChecks.length,144);assert.equal(viewChecks.length,24);
  const report={passed:true,date:'2026-10-10',collections:results,png_downloads:12,editor_png_exports:12,fixture_rgba_matches:96,fixture_checks:fixtureChecks,label_checks:labelChecks,controls:viewChecks,contact_checks:contactChecks,mobile:{library:mobile,preview:previewMobile},page_errors:errors,http_errors:badResponses,console_messages:consoleMessages};fs.writeFileSync(path.join(evidence,'browser-validation.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:true,png_downloads:12,editor_png_exports:12,fixture_rgba_matches:96,label_checks:144,controls:24,mobile_overflow:0}));
 }catch(error){
  if(page)await page.screenshot({path:path.join(evidence,'browser-debug-failure.png'),fullPage:false}).catch(()=>{});
  fs.writeFileSync(path.join(evidence,'browser-debug-failure.json'),JSON.stringify({passed:false,stage,error:String(error),page_errors:errors,bad_responses:badResponses,console:consoleMessages},null,2)+'\n');throw error;
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
