// DQ1_SPARSE_MONSTERS=1 records missing unrelated monster PNGs in sparse local checkouts; default is strict.
// Verify rendered scenes against independently composed reference pixels and real editor round trips.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright':'playwright');
const batch=path.resolve(__dirname,'..'),root=path.resolve(batch,'../../..'),evidence=path.join(batch,'evidence');
const errors=[],badResponses=[],sparseMonsterMissing=new Set(),mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');if(!u.pathname.startsWith('/DQ1Editor/')){res.writeHead(404).end();return;}
 const file=path.resolve(root,decodeURIComponent(u.pathname.slice('/DQ1Editor/'.length)));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(fs.readFileSync(file));
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/DQ1Editor/`;
 const browser=await chromium.launch({headless:true,...(process.env.DQ1_CHROMIUM?{executablePath:process.env.DQ1_CHROMIUM}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
 const context=await browser.newContext({viewport:{width:1200,height:1000},deviceScaleFactor:1,acceptDownloads:true}),results=[];
 function watch(page){page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400){const pathname=new URL(r.url()).pathname;const local=path.join(root,pathname.slice('/DQ1Editor/'.length));if(process.env.DQ1_SPARSE_MONSTERS==='1'&&r.status()===404&&/^\/DQ1Editor\/assets\/monsters\/(generated\/batch-\d+|approved)\/[^/]+\.png$/.test(pathname)&&!fs.existsSync(local))sparseMonsterMissing.add(pathname);else badResponses.push({url:r.url(),status:r.status()});}});page.on('dialog',async d=>{errors.push(d.message());await d.dismiss();});}
 try{
  const page=await context.newPage();watch(page);await page.goto(base+'minimum-maps.html?set=terrain-state');
  const index=JSON.parse(fs.readFileSync(path.join(batch,'index.json')));
  for(const entry of index.scenes){
   await page.locator('#scene').selectOption(entry.id);await page.waitForFunction(id=>document.body.dataset.ready==='true'&&document.body.dataset.scene===id,entry.id);
   const checks=[];
   for(const state of entry.states){
   if(entry.states.length>1)await page.locator('#state').selectOption(state);
   for(const time of entry.times_ms){
    await page.locator('#time').fill(String(time));await page.locator('#time').dispatchEvent('input');
    const match=await page.evaluate(async url=>{const im=new Image();im.src=url;await im.decode();const expected=document.createElement('canvas');expected.width=im.width;expected.height=im.height;expected.getContext('2d').drawImage(im,0,0);const c=document.getElementById('map'),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data,b=expected.getContext('2d').getImageData(0,0,im.width,im.height).data;return c.width===im.width&&c.height===im.height&&a.every((v,i)=>v===b[i]);},base+`assets/maps/terrain-state-r001/evidence/${entry.id}-${state}-t${time}.png`);
    assert(match,`${entry.id} t${time}`);checks.push({state,time});
   }
   for(const [selector,file] of [['#source',entry.scene],['#native',entry.native_exports[state]]]){
    const promise=page.waitForEvent('download');await page.locator(selector).click();const dl=await promise;assert.equal(await dl.failure(),null);assert.deepEqual(fs.readFileSync(await dl.path()),fs.readFileSync(path.join(batch,file)));
   }
   const editor=await context.newPage();watch(editor);await editor.goto(base+'editor.html');await editor.locator('#modeMapBtn').click();
   const source=JSON.parse(fs.readFileSync(path.join(batch,entry.native_exports[state])));await editor.locator('#mapJsonBox').fill(JSON.stringify(source));await editor.locator('#mapJsonImport').click();
   await editor.waitForFunction(async expected=>{
    document.getElementById('mapJsonExport').click();const got=JSON.parse(document.getElementById('mapJsonBox').value);
    if(got.n!==expected.n||got.cols!==expected.cols||got.rows!==expected.rows||got.cells.length!==expected.cells.length)return false;
    const n=expected.n;async function pixels(src){if(!src)return [];const im=new Image();im.src=src;await im.decode();const c=document.createElement('canvas');c.width=c.height=n;c.getContext('2d').drawImage(im,0,0);return c.getContext('2d').getImageData(0,0,n,n).data;}
    return (await Promise.all(got.cells.map(async(src,i)=>{const [a,b]=await Promise.all([pixels(src),pixels(expected.cells[i])]);return a.length===b.length&&a.every((v,j)=>v===b[j]);}))).every(Boolean);
   },source,{timeout:30000,polling:200});
   if(entry.id==='castle-32'&&state==='open')await editor.screenshot({path:path.join(evidence,'editor-castle-32.png'),fullPage:true});await editor.close();
   await page.locator('#time').fill('0');await page.locator('#time').dispatchEvent('input');if(entry.size===32)await page.screenshot({path:path.join(evidence,`browser-${entry.id}-${state}.png`),fullPage:true});
   results.push({scene:entry.id,state,pixel_matched_times_ms:checks.filter(c=>c.state===state).map(c=>c.time),downloads:2,editor_roundtrip_cells:source.cells.length});
   }
  }
  await page.locator('#play').click();await page.waitForFunction(()=>document.getElementById('map').dataset.time!=='0');await page.locator('#play').click();assert.equal(await page.locator('#play').innerText(),'再生');
  await page.setViewportSize({width:390,height:844});const overflow=await page.evaluate(()=>Math.max(0,document.documentElement.scrollWidth-innerWidth));assert.equal(overflow,0);await page.screenshot({path:path.join(evidence,'browser-mobile.png'),fullPage:true});
  assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);
  const report={passed:true,browser:await browser.version(),results,mobile_overflow_px:overflow,animation_control:true,page_errors:errors,bad_responses:badResponses,sparse_checkout_missing_monster_pngs:[...sparseMonsterMissing].sort(),scope:'Display-only scene composition and baked native visual-v1 import/export. Gameplay and reference-preserving editor round trip are not verified.'};
  fs.writeFileSync(path.join(evidence,'browser-validation.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:true,scenes:results.length,canvas_frames:results.reduce((n,r)=>n+r.pixel_matched_times_ms.length,0),downloads:results.length*2,editor_roundtrip_cells:results.reduce((n,r)=>n+r.editor_roundtrip_cells,0),mobile_overflow_px:overflow}));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
