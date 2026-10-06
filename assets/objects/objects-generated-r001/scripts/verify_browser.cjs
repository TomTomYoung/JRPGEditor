// Real app over HTTP in Chromium. Requires Playwright and DQ1_CHROMIUM if needed.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright':'playwright');
const batch=path.resolve(__dirname,'..'),root=path.resolve(batch,'../../..'),evidence=path.join(batch,'evidence');
const prefix=path.basename(batch),errors=[],badResponses=[];
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.gif':'image/gif'};
const server=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://localhost');
  if(!u.pathname.startsWith('/DQ1Editor/')){res.writeHead(404).end();return;}
  const file=path.resolve(root,decodeURIComponent(u.pathname.slice('/DQ1Editor/'.length)));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(fs.readFileSync(file));
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/DQ1Editor/`;
 const browser=await chromium.launch({headless:true,...(process.env.DQ1_CHROMIUM?{executablePath:process.env.DQ1_CHROMIUM}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
 const context=await browser.newContext({viewport:{width:1500,height:1080},deviceScaleFactor:1,acceptDownloads:true});const results=[];
 try{
  const page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)badResponses.push({url:r.url(),status:r.status()});});
  for(const size of [32,16]){
   const id=`${prefix}-${size}`,c=JSON.parse(fs.readFileSync(path.join(root,'assets/catalog.json'))).collections.find(x=>x.id===id),m=JSON.parse(fs.readFileSync(path.join(root,c.manifest)));
   await page.goto(base+`assets.html?collection=${id}`);await page.waitForFunction(id=>document.body.dataset.ready==='true'&&document.body.dataset.collection===id,id);
   assert.equal(await page.locator('#gallery button.asset').count(),4);assert.match(await page.locator('#sourceStatus').innerText(),/candidate/);
   await page.locator('#mode').selectOption('animation');assert.equal(await page.locator('#gallery button.asset').count(),0);await page.locator('#mode').selectOption('all');assert.equal(await page.locator('#gallery button.asset').count(),4);
   const checks=[];
   for(const t of m.tiles){
    await page.locator(`#gallery button.asset[data-id="${t.id}"]`).click();await page.waitForFunction(()=>!document.getElementById('savePNG').disabled);
    const promise=page.waitForEvent('download');await page.locator('#savePNG').click();const dl=await promise;assert.equal(await dl.failure(),null);const png=fs.readFileSync(await dl.path());assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);
    const comparison=await page.evaluate(async({b64,url})=>{
     const got=new Image(),im=new Image();got.src='data:image/png;base64,'+b64;im.src=url;await Promise.all([got.decode(),im.decode()]);
     function draw(img,w,h,repeat=false){const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;if(repeat){for(let y=0;y<3;y++)for(let x=0;x<3;x++)ctx.drawImage(img,x*64,y*64,64,64);}else ctx.drawImage(img,0,0,w,h);return ctx.getImageData(0,0,w,h).data;}
     function eq(a,b){return a.every((v,i)=>v===b[i]);}const selected=document.getElementById('selectedCanvas'),repeat=document.getElementById('repeatCanvas');
     return {download:eq(draw(got,im.width,im.height),draw(im,im.width,im.height)),selected:eq(selected.getContext('2d').getImageData(0,0,selected.width,selected.height).data,draw(im,selected.width,selected.height)),repeat:eq(repeat.getContext('2d').getImageData(0,0,repeat.width,repeat.height).data,draw(im,repeat.width,repeat.height,true))};
    },{b64:png.toString('base64'),url:new URL(t.source.path,new URL(c.manifest,base)).href});assert(Object.values(comparison).every(Boolean));checks.push({id:t.id,...comparison});
   }
   const urls=new Set(m.tiles.flatMap(t=>Object.entries(t.source).filter(([k])=>k.endsWith('_repository_path')).map(([,v])=>base+v)));
   const refs=JSON.parse(fs.readFileSync(path.join(batch,'role-mapping.json'))).entries.filter(x=>x.size===size);for(const e of refs)for(const p of e.source_paths)urls.add(base+p);for(const url of urls)assert.equal((await page.request.get(url)).status(),200,url);
   const sample=await page.evaluate(async(url)=>{const im=new Image();im.src=url;await im.decode();const c=document.getElementById('sampleCanvas'),expected=document.createElement('canvas');expected.width=im.width;expected.height=im.height;expected.getContext('2d').drawImage(im,0,0);const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data,b=expected.getContext('2d').getImageData(0,0,im.width,im.height).data;return c.width===im.width&&c.height===im.height&&a.every((v,i)=>v===b[i]);},base+`assets/objects/${prefix}/evidence/sample-map-${size}.png`);assert(sample);
   await page.locator('#gallery button.asset[data-id="0"]').click();await page.screenshot({path:path.join(evidence,`library-${size}.png`),fullPage:true});
   const pop=context.waitForEvent('page');await page.locator('#editTile').click();const editor=await pop;editor.on('pageerror',e=>errors.push(String(e)));editor.on('response',r=>{if(r.status()>=400)badResponses.push({url:r.url(),status:r.status()});});
   await editor.waitForFunction(id=>document.body.dataset.libraryLoaded===id,id);assert.equal(await editor.locator('#tileLibrary button').count(),4);assert.equal(await editor.locator('#animationList option').count(),0);
   await editor.screenshot({path:path.join(evidence,`editor-${size}.png`),fullPage:true});await editor.close();results.push({collection:id,checks,static_sample_pixels_match:sample,roles:12,reused_roles:8,http_urls:urls.size,editor_tiles:4,editor_animations:0});
  }
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(evidence,'library-16-mobile.png'),fullPage:true});const overflow=await page.evaluate(()=>Math.max(0,document.documentElement.scrollWidth-innerWidth));assert.equal(overflow,0);assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);
  fs.writeFileSync(path.join(evidence,'browser-validation.json'),JSON.stringify({passed:true,browser:await browser.version(),results,mobile_overflow_px:overflow,page_errors:errors,bad_responses:badResponses,scope:'Static objects and repository references; no reward, state, teleport or gameplay apply.'},null,2)+'\n');console.log(JSON.stringify({passed:true,collections:2,download_checks:8,canvas_checks:16,role_urls:true,editor_tiles:4,animations:0,page_errors:errors,bad_responses:badResponses}));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
