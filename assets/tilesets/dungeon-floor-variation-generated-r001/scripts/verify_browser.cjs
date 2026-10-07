// Real asset manager + tileset editor, static variants. Requires Playwright/Chromium.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright':'playwright');
const batch=path.resolve(__dirname,'..'),root=path.resolve(batch,'../../..'),evidence=path.join(batch,'evidence'),prefix=path.basename(batch),errors=[],badResponses=[];
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(!u.pathname.startsWith('/DQ1Editor/')){res.writeHead(404).end();return;}const f=path.resolve(root,decodeURIComponent(u.pathname.slice(11)));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(fs.readFileSync(f));});
const watch=p=>{p.on('pageerror',e=>errors.push(String(e)));p.on('response',r=>{if(r.status()>=400)badResponses.push({url:r.url(),status:r.status()});});};
async function fonts(p){if(process.env.DQ1_FONT_CSS)await p.addStyleTag({content:fs.readFileSync(process.env.DQ1_FONT_CSS,'utf8')+"\nbody,button,input,select,textarea{font-family:'Noto Sans JP',system-ui,sans-serif!important}"});await p.evaluate(()=>document.fonts.ready);}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/DQ1Editor/`;
 const browser=await chromium.launch({headless:true,...(process.env.DQ1_CHROMIUM?{executablePath:process.env.DQ1_CHROMIUM}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});const context=await browser.newContext({viewport:{width:1500,height:1080},acceptDownloads:true});const results=[];
 try{
  const page=await context.newPage();watch(page);
  for(const size of [32,16]){
   const id=`${prefix}-${size}`,c=JSON.parse(fs.readFileSync(path.join(root,'assets/catalog.json'))).collections.find(c=>c.id===id),m=JSON.parse(fs.readFileSync(path.join(root,c.manifest)));
   await page.goto(base+`assets.html?collection=${id}`);await page.waitForFunction(id=>document.body.dataset.ready==='true'&&document.body.dataset.collection===id,id);
   assert.equal(await page.locator('#gallery button.asset').count(),3);assert.match(await page.locator('#sourceStatus').innerText(),/candidate/);assert.equal(await page.locator('#autotileGallery button').count(),0);
   await page.locator('#mode').selectOption('animation');assert.equal(await page.locator('#gallery button.asset').count(),0);await page.locator('#mode').selectOption('all');assert.equal(await page.locator('#gallery button.asset').count(),3);
   await page.evaluate(async({base,manifestPath,m,size,prefix})=>{
    const images=new Map();for(const t of m.tiles)images.set(t.id,await createImageBitmap(await(await fetch(new URL(t.source.path,new URL(manifestPath,base)))).blob()));window.qaImages=images;
    window.qaCompare=(canvasId,im,repeat=false)=>{const c=document.getElementById(canvasId),e=document.createElement('canvas');e.width=c.width;e.height=c.height;const ctx=e.getContext('2d');ctx.imageSmoothingEnabled=false;if(repeat){for(let y=0;y<3;y++)for(let x=0;x<3;x++)ctx.drawImage(im,x*64,y*64,64,64);}else ctx.drawImage(im,0,0,e.width,e.height);const a=c.getContext('2d').getImageData(0,0,e.width,e.height).data,b=ctx.getImageData(0,0,e.width,e.height).data;return a.every((v,i)=>v===b[i]);};
    window.qaSample=await createImageBitmap(await(await fetch(base+`assets/tilesets/${prefix}/evidence/sample-map-${size}.png`)).blob());
   },{base,manifestPath:c.manifest,m,size,prefix});
   const downloads=[],checks=[];let provenanceReads=0;
   for(const t of m.tiles){
    await page.locator(`#gallery button.asset[data-id="${t.id}"]`).click();await page.waitForFunction(()=>!document.getElementById('savePNG').disabled);
    assert.match(await page.locator('#selectedMeta').innerText(),new RegExp('ID '+t.id+'(?: |・|$)'));
    const pixels=await page.evaluate(id=>({selected:qaCompare('selectedCanvas',qaImages.get(id)),repeat:qaCompare('repeatCanvas',qaImages.get(id),true),sample:qaCompare('sampleCanvas',qaSample)}),t.id);assert.equal(pixels.selected,true);assert.equal(pixels.repeat,true);assert.equal(pixels.sample,true);checks.push({id:t.id,...pixels});
    const promise=page.waitForEvent('download');await page.locator('#savePNG').click();const download=await promise;assert.equal(await download.failure(),null);const got=fs.readFileSync(await download.path());
    assert.equal(got.readUInt32BE(16),size);assert.equal(got.readUInt32BE(20),size);
    assert(await page.evaluate(async({b64,id})=>{const im=new Image();im.src='data:image/png;base64,'+b64;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const ctx=c.getContext('2d');ctx.drawImage(im,0,0);const a=ctx.getImageData(0,0,c.width,c.height).data;ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(qaImages.get(id),0,0);const b=ctx.getImageData(0,0,c.width,c.height).data;return a.every((v,i)=>v===b[i]);},{b64:got.toString('base64'),id:t.id}));downloads.push({id:t.id,filename:download.suggestedFilename(),pixel_match:true});
    for(const [k,v] of Object.entries(t.source))if(k.endsWith('_repository_path')){assert.equal((await page.request.get(base+v)).status(),200);provenanceReads++;}
   }
   await page.locator('#mode').selectOption('representatives');assert.equal(await page.locator('#gallery button.asset').count(),3);await page.locator('#gallery button.asset[data-id="2"]').click();await fonts(page);await page.screenshot({path:path.join(evidence,`library-${size}.png`),fullPage:true});
   const popup=context.waitForEvent('page');await page.locator('#editTile').click();const editor=await popup;watch(editor);await editor.waitForFunction(id=>document.body.dataset.libraryLoaded===id,id);assert.equal(await editor.locator('#tileLibrary button').count(),3);assert.equal(await editor.locator('#animationList option').count(),0);
   const editorNames=[],editorExports=[];for(let i=0;i<3;i++){
    await editor.locator('#tileLibrary button').nth(i).click();editorNames.push(await editor.locator('#tileName').inputValue());assert.equal(await editor.locator('#tileId').inputValue(),String(i));
    const promise=editor.waitForEvent('download');await editor.locator('#exportTile').click();const download=await promise;assert.equal(await download.failure(),null);const bytes=fs.readFileSync(await download.path());
    assert(await editor.evaluate(async({b64,url})=>{const a=new Image(),b=new Image();a.src='data:image/png;base64,'+b64;b.src=url;await Promise.all([a.decode(),b.decode()]);const c=document.createElement('canvas');c.width=a.width;c.height=a.height;const ctx=c.getContext('2d');ctx.drawImage(a,0,0);const x=ctx.getImageData(0,0,c.width,c.height).data;ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(b,0,0);const y=ctx.getImageData(0,0,c.width,c.height).data;return x.every((v,j)=>v===y[j]);},{b64:bytes.toString('base64'),url:new URL(m.tiles[i].source.path,new URL(c.manifest,base)).href}));editorExports.push({id:i,pixel_match:true});
   }assert.deepEqual(editorNames,m.tiles.map(t=>t.name));await editor.locator('#tileLibrary button').nth(2).click();await fonts(editor);await editor.screenshot({path:path.join(evidence,`editor-${size}.png`),fullPage:true});await editor.close();
   results.push({collection:id,tiles:3,animations:0,autotiles:0,png_downloads:downloads,canvas_checks:checks,source_url_reads:provenanceReads,editor_tiles:3,editor_names:editorNames,editor_png_exports:editorExports,sample_cells:432});
  }
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(evidence,'library-16-mobile.png'),fullPage:true});const mobile=await page.evaluate(()=>({viewport:innerWidth,document_width:document.documentElement.scrollWidth,horizontal_overflow_px:Math.max(0,document.documentElement.scrollWidth-innerWidth)}));assert.equal(mobile.horizontal_overflow_px,0);assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);
  fs.writeFileSync(path.join(evidence,'browser-validation.json'),JSON.stringify({date:'2026-10-07',browser:await browser.version(),passed:true,results,mobile,page_errors:errors,bad_responses:badResponses,scope:'all6 PNG saves and pixel checks, static selection/repeat/mixed sample, source URLs, editor3 IDs per size; no gameplay apply'},null,2)+'\n');console.log(JSON.stringify({passed:true,collections:2,png_downloads:6,selected_checks:6,repeat_checks:6,mixed_map_checks:6,page_errors:errors,bad_responses:badResponses}));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
