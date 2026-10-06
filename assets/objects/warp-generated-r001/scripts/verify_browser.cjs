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
      const id=`${prefix}-${size}`,collection=JSON.parse(fs.readFileSync(path.join(root,'assets/catalog.json'))).collections.find(c=>c.id===id);
      const manifest=JSON.parse(fs.readFileSync(path.join(root,collection.manifest)));
      await page.goto(base+`assets.html?collection=${id}`);
      await page.waitForFunction(id=>document.body.dataset.ready==='true'&&document.body.dataset.collection===id,id);
      assert.equal(await page.locator('#gallery button.asset').count(),1);
      assert.equal(await page.locator('#sampleCanvas').getAttribute('width'),String(size*4));assert.match(await page.locator('#sourceStatus').innerText(),/candidate/);
      await page.locator('#mode').selectOption('all');assert.equal(await page.locator('#gallery button.asset').count(),4);
      const downloads=[];
      for(const i of [0,1,2,3]){
        await page.locator(`#gallery button.asset[data-id="${i}"]`).click();await page.waitForFunction(()=>!document.getElementById('savePNG').disabled);
        const promise=page.waitForEvent('download');await page.locator('#savePNG').click();const download=await promise;
        assert.equal(await download.failure(),null);const png=fs.readFileSync(await download.path());assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);
        assert(await page.evaluate(async({b64,url})=>{
          const got=new Image(),expected=new Image();got.src='data:image/png;base64,'+b64;expected.src=url;await Promise.all([got.decode(),expected.decode()]);
          function pixels(im){const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);return c.getContext('2d').getImageData(0,0,c.width,c.height).data;}
          const a=pixels(got),b=pixels(expected);return a.every((v,i)=>v===b[i]);
        },{b64:png.toString('base64'),url:new URL(manifest.tiles.find(t=>t.id===i).source.path,new URL(collection.manifest,base)).href}));
        downloads.push({id:i,filename:download.suggestedFilename(),dimensions:[size,size]});
      }
      await page.locator('#mode').selectOption('animation');assert.equal(await page.locator('#gallery button.asset').count(),1);
      await page.locator('#mode').selectOption('representatives');
      const urls=new Set();let sourceCount=0;
      for(const t of manifest.tiles){
        urls.add(new URL(t.source.path,new URL(collection.manifest,base)).href);sourceCount++;
        for(const [k,v] of Object.entries(t.source))if(k.endsWith('_repository_path'))urls.add(base+v);
      }
      for(const url of urls)assert.equal((await page.request.get(url)).status(),200,url);
      // Preload expected PNGs. Compare all displayed pixels, not only DOM labels.
      await page.evaluate(async({base,manifestPath,manifest,prefix,size})=>{
        const expected=new Map();
        async function bitmap(url){return createImageBitmap(await (await fetch(url)).blob());}
        for(const t of manifest.tiles)expected.set(t.id,await bitmap(new URL(t.source.path,new URL(manifestPath,base))));
        window.qaImages=expected;window.qaMaps=[];
        for(let f=0;f<4;f++)window.qaMaps.push(await bitmap(base+`assets/objects/${prefix}/evidence/sample-map-${size}-f${f}.png`));
        window.qaCompare=(canvasId,im,repeat=false)=>{
          const actual=document.getElementById(canvasId),e=document.createElement('canvas');e.width=actual.width;e.height=actual.height;
          const ctx=e.getContext('2d');ctx.imageSmoothingEnabled=false;
          if(repeat){for(let y=0;y<3;y++)for(let x=0;x<3;x++)ctx.drawImage(im,x*64,y*64,64,64);}
          else ctx.drawImage(im,0,0,e.width,e.height);
          const a=actual.getContext('2d').getImageData(0,0,e.width,e.height).data,b=ctx.getImageData(0,0,e.width,e.height).data;
          return a.every((v,i)=>v===b[i]);
        };
      },{base,manifestPath:collection.manifest,manifest,prefix,size});
      const contextChecks=await page.evaluate(async({base,prefix,size})=>{
        async function image(url){const im=new Image();im.src=url;await im.decode();return im;}
        const floors=[];
        for(const key of ['overworld-integrated','town','interior','castle','dungeon']){
          const url=base+`assets/tilesets/${key}-generated-r001/generated-${size}/manifest.json`,m=await(await fetch(url)).json();floors.push(await image(new URL(m.tiles.find(t=>t.id===0).source.path,url)));
        }
        const marker=await image(base+`assets/objects/objects-generated-r001/generated-${size}/source/warp_marker.png`);
        const hero=await image(base+`assets/characters/hero-generated-r001/generated-${size}/source/hero_down_0.png`);let matches=0;
        for(let phase=0;phase<4;phase++){
          const c=document.createElement('canvas');c.width=size*10;c.height=size*15;const ctx=c.getContext('2d');
          for(let j=0;j<5;j++){
            for(let y=0;y<3;y++)for(let x=0;x<10;x++)ctx.drawImage(floors[j],x*size,(j*3+y)*size);
            for(const x of [1,4,7]){if(x!==1)ctx.drawImage(marker,x*size,(j*3+1)*size);if(x!==4)ctx.drawImage(qaImages.get(phase),x*size,(j*3+1)*size);ctx.drawImage(hero,(x+1)*size,(j*3+1)*size);}
          }
          const im=await image(base+`assets/objects/${prefix}/evidence/context-${size}-f${phase}.png`),e=document.createElement('canvas');e.width=c.width;e.height=c.height;e.getContext('2d').drawImage(im,0,0);
          const a=ctx.getImageData(0,0,c.width,c.height).data,b=e.getContext('2d').getImageData(0,0,c.width,c.height).data;if(a.every((v,i)=>v===b[i]))matches++;
        }
        return matches;
      },{base,prefix,size});assert.equal(contextChecks,4);
      assert.equal(await page.locator('#autotileGallery button').count(),0);let manualChecks=0;
      for(let mask=0;mask<1;mask++){
        await page.locator(`#gallery button.asset[data-id="${mask*4}"]`).click();
        await page.waitForFunction(()=>!document.getElementById('savePNG').disabled);
        assert.match(await page.locator('#selectedMeta').innerText(),new RegExp('ID '+(mask*4)+'(?: |・|$)'));
        for(let f=0;f<4;f++){
          const expectedId=manifest.animations[mask].frames[f];
          const result=await page.evaluate(({f,expectedId})=>{
            const slider=document.getElementById('frame');slider.value=f;slider.dispatchEvent(new Event('input',{bubbles:true}));
            return {selected:qaCompare('selectedCanvas',qaImages.get(expectedId)),repeat:qaCompare('repeatCanvas',qaImages.get(expectedId),true),info:document.getElementById('frameInfo').textContent};
          },{f,expectedId});
          assert.equal(result.selected,true,`${id} mask${mask} f${f} selected`);assert.equal(result.repeat,true);assert.match(result.info,new RegExp('ID '+expectedId+' '));manualChecks++;
        }
      }
      await page.locator('#gallery button.asset[data-id="0"]').click();await page.locator('#animate').check();
      const playback=await page.evaluate(async()=>{
        const seen=new Set(),samples=[];const until=performance.now()+1400;
        while(performance.now()<until){
          const info=document.getElementById('frameInfo').textContent,match=info.match(/^(\d+) \/ 4 · ID (\d+)/);
          if(match){const f=Number(match[1])-1,id=Number(match[2]);seen.add(f);samples.push({frame:f,selected:qaCompare('selectedCanvas',qaImages.get(id)),map:qaCompare('sampleCanvas',qaMaps[f])});}
          await new Promise(r=>setTimeout(r,35));
        }
        return {phases:[...seen].sort(),samples:samples.length,all_selected_pixels_match:samples.every(x=>x.selected),all_map_pixels_match:samples.every(x=>x.map)};
      });
      assert.deepEqual(playback.phases,[0,1,2,3]);assert.equal(playback.all_selected_pixels_match,true);assert.equal(playback.all_map_pixels_match,true);
      await page.locator('#animate').uncheck();await page.locator('#gallery button.asset[data-id="0"]').click();await page.evaluate(()=>window.scrollTo(0,0));
      if(process.env.DQ1_FONT_CSS)await page.addStyleTag({content:fs.readFileSync(process.env.DQ1_FONT_CSS,'utf8')+"\nbody,button,input,select,textarea{font-family:'Noto Sans JP',system-ui,sans-serif!important}"});await page.evaluate(()=>document.fonts.ready);
      await page.screenshot({path:path.join(evidence,`library-${size}.png`),fullPage:true});
      const popupPromise=context.waitForEvent('page');await page.locator('#editTile').click();const editor=await popupPromise;
      editor.on('pageerror',e=>errors.push(String(e)));editor.on('response',r=>{if(r.status()>=400)badResponses.push({url:r.url(),status:r.status()});});
      await editor.waitForFunction(id=>document.body.dataset.libraryLoaded===id,id);
      assert.equal(await editor.locator('#tileLibrary button').count(),4);assert.equal(await editor.locator('#animationList option').count(),1);
      const editorPlayback=[];
      for(const anim of manifest.animations){
        await editor.locator('#animationList').selectOption(anim.id);assert.equal(await editor.locator('#animationFrames').inputValue(),anim.frames.join(', '));
        assert.equal(await editor.locator('#animationDurations').inputValue(),'200, 200, 200, 200');await editor.locator('#playAnimation').click();
        const distinct=await editor.evaluate(async()=>{const seen=new Set(),until=performance.now()+1100;while(performance.now()<until){seen.add(document.getElementById('animationPreview').toDataURL());await new Promise(r=>setTimeout(r,25));}return seen.size;});
        assert.equal(distinct,4);await editor.locator('#playAnimation').click();editorPlayback.push({animation:anim.id,distinct_frames:distinct});
      }
      if(process.env.DQ1_FONT_CSS)await editor.addStyleTag({content:fs.readFileSync(process.env.DQ1_FONT_CSS,'utf8')+"\nbody,button,input,select,textarea{font-family:'Noto Sans JP',system-ui,sans-serif!important}"});await editor.evaluate(()=>document.fonts.ready);
      await editor.screenshot({path:path.join(evidence,`editor-${size}.png`),fullPage:true});await editor.close();
      results.push({collection:id,context_phase_panels:contextChecks*5,tiles:4,representatives:1,animation_filter:1,animations:1,status:'candidate',png_downloads:downloads,source_png_http_reads:sourceCount,unique_provenance_and_source_urls:urls.size,manual_frame_pixel_checks:manualChecks,repeat_pixel_checks:manualChecks,autotile_masks:0,playback,editor_tiles:4,editor_animations:1,editor_playback:editorPlayback});
    }
    await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(evidence,'library-16-mobile.png'),fullPage:true});
    const mobile=await page.evaluate(()=>({viewport_width:innerWidth,document_width:document.documentElement.scrollWidth,horizontal_overflow_px:Math.max(0,document.documentElement.scrollWidth-innerWidth),overflow_elements:[...document.querySelectorAll('[id]')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>({id:e.id,right:Math.round(e.getBoundingClientRect().right)}))}));
    assert.equal(mobile.horizontal_overflow_px,0);assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);
    fs.writeFileSync(path.join(evidence,'browser-validation.json'),JSON.stringify({date:'2026-10-07',browser:await browser.version(),passed:true,results,mobile,page_errors:errors,bad_responses:badResponses,scope:'All4 warp frames per size; one 800ms loop and all4 phases; timed sample pixels; editor playback; no gameplay apply.'},null,2)+'\n');
    console.log(JSON.stringify({passed:true,collections:2,manual_frame_checks:8,repeat_checks:8,live_playback:true,editor_playback:true,page_errors:errors,bad_responses:badResponses}));
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
