// Actual HTTP + Chromium, using the repository app and its modules.
// Run from any directory: node path/to/verify_browser.cjs
// Requires Playwright; set NODE_PATH or CODEX_PRIMARY_RUNTIME_NODE_MODULES.
// Set DQ1_CHROMIUM to an installed Chromium executable when needed.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const {chromium} = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright' : 'playwright');
const batch = path.resolve(__dirname, '..');
const root = path.resolve(batch, '../../..');
const evidence = path.join(batch, 'evidence');
const mime = {'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png'};
const errors = [], badResponses = [];
const server = http.createServer((req,res)=>{
  const u = new URL(req.url,'http://localhost');
  if (!u.pathname.startsWith('/DQ1Editor/')) {res.writeHead(404).end();return;}
  const file = path.resolve(root, decodeURIComponent(u.pathname.slice('/DQ1Editor/'.length)));
  if (!file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(fs.readFileSync(file));
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base = `http://127.0.0.1:${server.address().port}/DQ1Editor/`;
  const executable = process.env.DQ1_CHROMIUM;
  const browser = await chromium.launch({headless:true,...(executable?{executablePath:executable}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
  const context = await browser.newContext({viewport:{width:1500,height:1080},deviceScaleFactor:1,acceptDownloads:true});
  const results = [];
  try {
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('response',r=>{if(r.status()>=400)badResponses.push({url:r.url(),status:r.status()});});
    for (const size of [32,16]) {
      const id=`overworld-grass-swamp-generated-r001-${size}`;
      await page.goto(base+`assets.html?collection=${id}`);
      await page.waitForFunction(id=>document.body.dataset.ready==='true' && document.body.dataset.collection===id,id);
      assert.equal(await page.locator('#gallery button.asset').count(),17);
      assert.match(await page.locator('body').innerText(),/草／沼静止境界14種/);
      assert.equal(await page.locator('#sampleCanvas').getAttribute('width'),String(size*24));
      assert.equal(await page.locator('#sampleCanvas').getAttribute('height'),String(size*18));
      assert.match(await page.locator('#sourceStatus').innerText(),/candidate/);
      const paths=[];
      console.log(`checking ${id}`);
      for (const i of [1,3,5,7,15]) {
        await page.locator(`#gallery button.asset[data-id="${i}"]`).click();
        await page.waitForFunction(()=>!document.getElementById('savePNG').disabled);
        const downloadPromise=page.waitForEvent('download');
        await page.locator('#savePNG').click();
        const download=await downloadPromise;
        assert.equal(await download.failure(),null);
        const png=fs.readFileSync(await download.path());
        assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);
        console.log(`downloaded ${size}px tile${i}`);
        paths.push({tile_id:i,filename:download.suggestedFilename(),dimensions:[size,size]});
      }
      const collection=JSON.parse(fs.readFileSync(path.join(root,'assets/catalog.json'))).collections.find(c=>c.id===id);
      const manifest=JSON.parse(fs.readFileSync(path.join(root,collection.manifest)));
      const requests=[];
      for(const tile of manifest.tiles) {
        for(const key of Object.keys(tile.source).filter(k=>k==='path'||k.endsWith('_repository_path'))) {
          const url=key==='path'?new URL(tile.source.path,new URL(collection.manifest,base)).href:base+tile.source[key];
          const response=await page.request.get(url);assert.equal(response.status(),200);requests.push({tile:tile.name,field:key,status:200});
        }
      }
      await page.evaluate(async({base,collection,manifest})=>{
        window.qaImages=new Map();
        for(const tile of manifest.tiles)qaImages.set(tile.id,await createImageBitmap(await (await fetch(new URL(tile.source.path,new URL(collection.manifest,base)))).blob()));
        window.qaCompare=(canvasId,im,repeat=false)=>{
          const actual=document.getElementById(canvasId),e=document.createElement('canvas');e.width=actual.width;e.height=actual.height;
          const c=e.getContext('2d');c.imageSmoothingEnabled=false;
          if(repeat){for(let y=0;y<3;y++)for(let x=0;x<3;x++)c.drawImage(im,x*64,y*64,64,64);}
          else c.drawImage(im,0,0,e.width,e.height);
          const a=actual.getContext('2d').getImageData(0,0,e.width,e.height).data,b=c.getImageData(0,0,e.width,e.height).data;
          return a.every((v,i)=>v===b[i]);
        };
      },{base,collection,manifest});
      const samplePixels=await page.evaluate(async({base,collection})=>{
        const im=await createImageBitmap(await (await fetch(new URL('sample-map.png',new URL(collection.manifest,base)))).blob());return qaCompare('sampleCanvas',im);
      },{base,collection});assert.equal(samplePixels,true);
      assert.equal(await page.locator('#autotileGallery button').count(),0);
      for (let mask=0;mask<17;mask++) {
        await page.locator(`#gallery button.asset[data-id="${mask}"]`).click();
        assert.match(await page.locator('#selectedMeta').innerText(),new RegExp('ID '+mask+'(?: |・|$)'));
        await page.waitForFunction(()=>!document.getElementById('savePNG').disabled);
        const pixels=await page.evaluate(mask=>({selected:qaCompare('selectedCanvas',qaImages.get(mask)),repeat:qaCompare('repeatCanvas',qaImages.get(mask),true)}),mask);
        assert.equal(pixels.selected,true);assert.equal(pixels.repeat,true);

      }
      await page.locator('#gallery button.asset[data-id="5"]').click();
      await page.evaluate(()=>window.scrollTo(0,0));
      await page.screenshot({path:path.join(evidence,`library-${size}.png`),fullPage:true});
      const popupPromise=context.waitForEvent('page');
      await page.locator('#editTile').click();
      const editor=await popupPromise;
      editor.on('pageerror',e=>errors.push(String(e)));
      await editor.waitForFunction(id=>document.body.dataset.libraryLoaded===id,id);
      assert.equal(await editor.locator('#tileLibrary button').count(),17);
      assert.match(editor.url(),new RegExp('asset='+id));
      await editor.screenshot({path:path.join(evidence,`editor-${size}.png`),fullPage:true});
      await editor.close();
      results.push({collection:id,tiles:17,new_boundary_shapes:14,connection_adjusted_existing:1,reused_grass:2,sample_dimensions:[size*24,size*18],autotile_masks:0,status:'candidate',png_downloads:paths,source_requests:requests,editor_tiles:17,selected_png_pixel_checks:17,repeat_png_pixel_checks:17,sample_png_pixels_match:true});
    }
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:path.join(evidence,'library-16-mobile.png'),fullPage:true});
    const mobile=await page.evaluate(()=>({viewport_width:innerWidth,document_width:document.documentElement.scrollWidth,horizontal_overflow_px:Math.max(0,document.documentElement.scrollWidth-innerWidth)}));
    assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);
    fs.writeFileSync(path.join(evidence,'browser-validation.json'),JSON.stringify({date:'2026-10-05',browser:await browser.version(),results,mobile,page_errors:errors,bad_responses:badResponses,scope:'17 source images per collection via HTTP; representative PNG downloads1/3/5/7/15; all17 tile selections and selected/repeat PNG pixel checks; full sample PNG pixel comparison; editor transfer; manual corner-mask placement; repeated preview pixel fidelity does not imply self-tiling for mixed boundaries; no gameplay apply'},null,2)+'\n');
    console.log(JSON.stringify({passed:true,collections:results.length,page_errors:errors,bad_responses:badResponses}));
  } finally {await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
