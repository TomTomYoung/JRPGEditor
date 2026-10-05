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
      assert.equal(await page.locator('#gallery button.asset').count(),94);
      assert.equal(await page.locator('#sampleCanvas').getAttribute('width'),String(size*48));assert.match(await page.locator('#sourceStatus').innerText(),/candidate/);
      await page.locator('#mode').selectOption('all');assert.equal(await page.locator('#gallery button.asset').count(),172);
      const downloads=[];
      for(const i of [2,8,11,40,115,148,201,221,300,315,330]){
        await page.locator(`#gallery button.asset[data-id="${i}"]`).click();await page.waitForFunction(()=>!document.getElementById('savePNG').disabled);
        assert.match(await page.locator('#selectedMeta').innerText(),new RegExp('ID '+i+'(?: |・|$)'));
        console.log(`download ${size}px ID${i}`);
        const promise=page.waitForEvent('download');await page.locator('#savePNG').click();const download=await promise;
        assert.equal(await download.failure(),null);const png=fs.readFileSync(await download.path());assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);
        downloads.push({id:i,filename:download.suggestedFilename(),dimensions:[size,size]});
        // Chromium limits rapid multiple downloads; keep user actions below that rate.
        await page.waitForTimeout(180);
      }
      await page.locator('#mode').selectOption('animation');assert.equal(await page.locator('#gallery button.asset').count(),31);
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
        window.qaImages=expected;window.qaMapHashes=new Map();
        window.qaHash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');
        for(let wf=0;wf<4;wf++)for(let sf=0;sf<3;sf++){
          const im=await bitmap(base+`assets/tilesets/${prefix}/evidence/sample-${size}-water${wf}-swamp${sf}.png`),c=document.createElement('canvas');c.width=im.width;c.height=im.height;const ctx=c.getContext('2d');ctx.drawImage(im,0,0);
          qaMapHashes.set(await qaHash(ctx.getImageData(0,0,c.width,c.height).data),[wf,sf]);im.close();
        }
        window.qaLive=async()=>{
          const water=new Set(),swamp=new Set(),joint=new Set();let samples=0,selectedMatch=true,mapMatch=true;const until=performance.now()+4100;
          while(performance.now()<until){
            const info=document.getElementById('frameInfo').textContent,match=info.match(/ID (\d+)/);
            if(match)selectedMatch=qaCompare('selectedCanvas',qaImages.get(Number(match[1])))&&selectedMatch;
            const c=document.getElementById('sampleCanvas'),bytes=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
            const state=qaMapHashes.get(await qaHash(bytes));mapMatch=!!state&&mapMatch;
            if(state){water.add(state[0]);swamp.add(state[1]);joint.add(state.join(','));}samples++;await new Promise(r=>setTimeout(r,35));
          }
          return {water_phases:[...water].sort(),swamp_phases:[...swamp].sort(),joint_states:joint.size,samples,all_selected_pixels_match:selectedMatch,all_map_pixels_match:mapMatch};
        };
        window.qaCompare=(canvasId,im,repeat=false)=>{
          const actual=document.getElementById(canvasId),e=document.createElement('canvas');e.width=actual.width;e.height=actual.height;
          const ctx=e.getContext('2d');ctx.imageSmoothingEnabled=false;
          if(repeat){for(let y=0;y<3;y++)for(let x=0;x<3;x++)ctx.drawImage(im,x*64,y*64,64,64);}
          else ctx.drawImage(im,0,0,e.width,e.height);
          const a=actual.getContext('2d').getImageData(0,0,e.width,e.height).data,b=ctx.getImageData(0,0,e.width,e.height).data;
          return a.every((v,i)=>v===b[i]);
        };
      },{base,manifestPath:collection.manifest,manifest,prefix,size});
      assert.equal(await page.locator('#autotileRule option').count(),2);
      for(const rule of manifest.autotiles){await page.locator('#autotileRule').selectOption(rule.id);assert.equal(await page.locator('#autotileGallery button').count(),16);}
      let manualChecks=0,staticChecks=0;
      const animated=new Set(manifest.animations.flatMap(a=>a.frames));
      for(const tile of manifest.tiles.filter(t=>!animated.has(t.id))){
        await page.locator(`#gallery button.asset[data-id="${tile.id}"]`).click();await page.waitForFunction(()=>!document.getElementById('savePNG').disabled);
        const check=await page.evaluate(id=>({selected:qaCompare('selectedCanvas',qaImages.get(id)),repeat:qaCompare('repeatCanvas',qaImages.get(id),true)}),tile.id);
        assert.equal(check.selected,true,`${id} static ${tile.id}`);assert.equal(check.repeat,true);staticChecks++;
      }
      for(const a of manifest.animations){
        await page.locator(`#gallery button.asset[data-id="${a.frames[0]}"]`).click();await page.waitForFunction(()=>!document.getElementById('savePNG').disabled);
        for(let f=0;f<a.frames.length;f++){
          const expectedId=a.frames[f];
          const result=await page.evaluate(({f,expectedId})=>{
            const slider=document.getElementById('frame');slider.value=f;slider.dispatchEvent(new Event('input',{bubbles:true}));
            return {selected:qaCompare('selectedCanvas',qaImages.get(expectedId)),repeat:qaCompare('repeatCanvas',qaImages.get(expectedId),true),info:document.getElementById('frameInfo').textContent};
          },{f,expectedId});
          assert.equal(result.selected,true,`${id} ${a.id} f${f}`);assert.equal(result.repeat,true);assert.match(result.info,new RegExp('ID '+expectedId+' '));manualChecks++;
        }
      }
      assert.equal(staticChecks,63);assert.equal(manualChecks,109);
      await page.locator('#gallery button.asset[data-id="115"]').click();await page.locator('#animate').check();
      const playback=await page.evaluate(()=>qaLive());
      assert.deepEqual(playback.water_phases,[0,1,2,3]);assert.deepEqual(playback.swamp_phases,[0,1,2]);assert.equal(playback.all_selected_pixels_match,true);assert.equal(playback.all_map_pixels_match,true);
      await page.locator('#animate').uncheck();await page.locator('#gallery button.asset[data-id="115"]').click();await page.evaluate(()=>window.scrollTo(0,0));
      await page.screenshot({path:path.join(evidence,`library-${size}.png`),fullPage:true});
      const popupPromise=context.waitForEvent('page');await page.locator('#editTile').click();const editor=await popupPromise;
      editor.on('pageerror',e=>errors.push(String(e)));editor.on('response',r=>{if(r.status()>=400)badResponses.push({url:r.url(),status:r.status()});});
      await editor.waitForFunction(id=>document.body.dataset.libraryLoaded===id,id);
      assert.equal(await editor.locator('#tileLibrary button').count(),172);assert.equal(await editor.locator('#animationList option').count(),31);
      for(const a of manifest.animations){await editor.locator('#animationList').selectOption(a.id);assert.equal(await editor.locator('#animationFrames').inputValue(),a.frames.join(', '));assert.equal(await editor.locator('#animationDurations').inputValue(),a.durations_ms.join(', '));}
      assert.equal(await editor.locator('#autotileList option').count(),2);
      for(const a of manifest.autotiles){await editor.locator('#autotileList').selectOption(a.id);assert.deepEqual(JSON.parse(await editor.locator('#autotileMembers').inputValue()),a.members);}
      const editorPlayback=[];
      for(const [animation,frames]of [['water-15',4],['grass-swamp-05',3]]){
        await editor.locator('#animationList').selectOption(animation);await editor.locator('#playAnimation').click();
        const distinct=await editor.evaluate(async()=>{const seen=new Set(),until=performance.now()+1150;while(performance.now()<until){seen.add(document.getElementById('animationPreview').toDataURL());await new Promise(r=>setTimeout(r,30));}return seen.size;});
        assert.equal(distinct,frames);await editor.locator('#playAnimation').click();editorPlayback.push({animation,distinct_frames:distinct});
      }
      await editor.screenshot({path:path.join(evidence,`editor-${size}.png`),fullPage:true});await editor.close();
      results.push({collection:id,tiles:172,representatives:94,animation_filter:31,animations:31,status:'candidate',png_downloads:downloads,source_png_http_reads:sourceCount,unique_provenance_and_source_urls:urls.size,static_pixel_checks:staticChecks,manual_frame_pixel_checks:manualChecks,repeat_pixel_checks:staticChecks+manualChecks,autotile_masks:32,playback,editor_tiles:172,editor_animations:31,editor_definition_checks:31,editor_autotile_definition_checks:2,editorPlayback});
    }
    await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(evidence,'library-16-mobile.png'),fullPage:true});
    const mobile=await page.evaluate(()=>({viewport_width:innerWidth,document_width:document.documentElement.scrollWidth,horizontal_overflow_px:Math.max(0,document.documentElement.scrollWidth-innerWidth),overflow_elements:[...document.querySelectorAll('[id]')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>({id:e.id,right:Math.round(e.getBoundingClientRect().right)}))}));
    assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);assert.equal(mobile.horizontal_overflow_px,0);
    fs.writeFileSync(path.join(evidence,'browser-validation.json'),JSON.stringify({date:'2026-10-05',browser:await browser.version(),passed:true,results,mobile,page_errors:errors,bad_responses:badResponses,scope:'Real HTTP app: 11 PNG downloads per size; all172 source tiles displayed and repeated, including every frame of31 animations; live full sample pixels match12 allowed joint phase states; all31 editor animation and2 autotile definitions; timed water and swamp preview; mobile390 width with zero overflow; no gameplay apply.'},null,2)+'\n');
    console.log(JSON.stringify({passed:true,collections:2,static_checks:126,manual_frame_checks:218,repeat_checks:344,live_playback:true,editor_playback:true,page_errors:errors,bad_responses:badResponses}));
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
