// Run the real asset library and editor over HTTP. Requires Playwright/Chromium.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright':'playwright');
const batch=path.resolve(__dirname,'..'),root=path.resolve(batch,'../../..'),evidence=path.join(batch,'evidence'),errors=[],badResponses=[];
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');if(!u.pathname.startsWith('/DQ1Editor/')){res.writeHead(404).end();return;}
 const f=path.resolve(root,decodeURIComponent(u.pathname.slice('/DQ1Editor/'.length)));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(fs.readFileSync(f));
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/DQ1Editor/`;
 const browser=await chromium.launch({headless:true,...(process.env.DQ1_CHROMIUM?{executablePath:process.env.DQ1_CHROMIUM}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
 const context=await browser.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:1,acceptDownloads:true}),results=[];
 try{
  const page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)badResponses.push({url:r.url(),status:r.status()});});
  for(const size of [32,16]){
   const id=`interior-generated-r001-${size}`,catalog=JSON.parse(fs.readFileSync(path.join(root,'assets/catalog.json'))),c=catalog.collections.find(c=>c.id===id),m=JSON.parse(fs.readFileSync(path.join(root,c.manifest)));
   await page.goto(base+`assets.html?collection=${id}`);await page.waitForFunction(id=>document.body.dataset.ready==='true'&&document.body.dataset.collection===id,id);
   assert.equal(await page.locator('#gallery button.asset').count(),72);assert.match(await page.locator('#sourceStatus').innerText(),/candidate/);
   await page.evaluate(async({base,c,m,size})=>{
    window.qaImages=new Map();const dir=new URL(c.manifest,base);
    for(const t of m.tiles){const im=new Image();im.src=new URL(t.source.path,dir);await im.decode();qaImages.set(t.id,im);}
    window.qaCompare=(canvasId,im,repeat=false)=>{const actual=document.getElementById(canvasId),test=document.createElement('canvas');test.width=actual.width;test.height=actual.height;const ctx=test.getContext('2d');ctx.imageSmoothingEnabled=false;
     if(repeat){for(let y=0;y<3;y++)for(let x=0;x<3;x++)ctx.drawImage(im,x*64,y*64,64,64);}else ctx.drawImage(im,0,0,test.width,test.height);
     const a=actual.getContext('2d').getImageData(0,0,test.width,test.height).data,b=ctx.getImageData(0,0,test.width,test.height).data;return a.every((v,i)=>v===b[i]);};
    const expected=new Image();expected.src=new URL(`assets/tilesets/interior-generated-r001/evidence/sample-${size}-closed.png`,base);await expected.decode();window.qaSample=qaCompare('sampleCanvas',expected);
   },{base,c,m,size});
   assert(await page.evaluate(()=>qaSample));let selectedChecks=0,downloads=0;
   const chosen=new Set([0,1,3,11,31,50,51,52,53,100,106,114,122,124,128,136]);
   for(const t of m.tiles){
    await page.locator(`#gallery button.asset[data-id="${t.id}"]`).click();await page.waitForFunction(()=>!document.getElementById('savePNG').disabled);
    assert(await page.evaluate(id=>qaCompare('selectedCanvas',qaImages.get(id))&&qaCompare('repeatCanvas',qaImages.get(id),true),t.id),`${id}:${t.id}`);selectedChecks++;
    if(chosen.has(t.id)){
     const event=page.waitForEvent('download');await page.locator('#savePNG').click();const dl=await event;const got=fs.readFileSync(await dl.path()).toString('base64');
     assert(await page.evaluate(async({b64,id})=>{const im=new Image();im.src='data:image/png;base64,'+b64;await im.decode();const a=document.createElement('canvas'),b=document.createElement('canvas');a.width=b.width=im.width;a.height=b.height=im.height;a.getContext('2d').drawImage(im,0,0);b.getContext('2d').drawImage(qaImages.get(id),0,0);return a.toDataURL()===b.toDataURL();},{b64:got,id:t.id}));downloads++;
    }
   }
   await page.locator('#gallery button.asset[data-id="51"]').click();await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:path.join(evidence,`library-${size}.png`),fullPage:true});
   const event=context.waitForEvent('page');await page.locator('#editTile').click();const editor=await event;editor.on('pageerror',e=>errors.push(String(e)));editor.on('response',r=>{if(r.status()>=400)badResponses.push({url:r.url(),status:r.status()});});
   await editor.waitForFunction(id=>document.body.dataset.libraryLoaded===id,id);assert.equal(await editor.locator('#tileLibrary button').count(),72);assert.equal(await editor.locator('#animationList option').count(),0);assert.equal(await editor.locator('#autotileList option').count(),0);
   await editor.screenshot({path:path.join(evidence,`editor-${size}.png`),fullPage:true});await editor.close();
   const urls=new Set();for(const t of m.tiles)for(const [key,value]of Object.entries(t.source))if(key.endsWith('_repository_path'))urls.add(value);
   for(const url of urls){const r=await context.request.get(base+url);assert.equal(r.status(),200,url);}
   results.push({collection:id,selected_pixel_checks:selectedChecks,repeat_pixel_checks:selectedChecks,png_downloads:downloads,all_sample_pixels_match:true,source_png_reads:m.tiles.length,provenance_urls:urls.size,editor_tiles:72,editor_animations:0,editor_autotiles:0});
  }
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(evidence,'library-16-mobile.png'),fullPage:true});
  const mobile=await page.evaluate(()=>({width:innerWidth,horizontal_overflow_px:Math.max(0,document.documentElement.scrollWidth-innerWidth)}));assert.equal(mobile.horizontal_overflow_px,0);assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);
  const report={date:'2026-10-06',passed:true,browser:await browser.version(),results,mobile,page_errors:errors,bad_responses:badResponses};fs.writeFileSync(path.join(evidence,'browser-validation.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
