// Real candidate art, existing sprites/UI and rectangular storage verification.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright':'playwright');
const batch=path.resolve(__dirname,'..'),root=path.resolve(batch,'../../../..'),evidence=path.join(batch,'evidence'),read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const errors=[],badResponses=[],watch=p=>{p.on('pageerror',e=>errors.push(String(e)));p.on('response',r=>{if(r.status()>=400)badResponses.push({url:r.url(),status:r.status()});});};
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(!u.pathname.startsWith('/DQ1Editor/'))return res.writeHead(404).end();const f=path.resolve(root,decodeURIComponent(u.pathname.slice(11)));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(fs.readFileSync(f));});
async function fonts(p){if(process.env.DQ1_FONT_CSS)await p.addStyleTag({content:fs.readFileSync(process.env.DQ1_FONT_CSS,'utf8')+"\nbody,button,input,select{font-family:'Noto Sans JP',system-ui,sans-serif!important}"});await p.evaluate(()=>document.fonts.ready);}
async function pngEqual(page,bytes,url,width,height){return page.evaluate(async({b64,url,width,height})=>{const a=new Image(),b=new Image();a.src='data:image/png;base64,'+b64;b.src=url;await Promise.all([a.decode(),b.decode()]);if(a.width!==width||a.height!==height||b.width!==width||b.height!==height)return false;const c=document.createElement('canvas');c.width=width;c.height=height;const ctx=c.getContext('2d');ctx.drawImage(a,0,0);const x=ctx.getImageData(0,0,width,height).data;ctx.clearRect(0,0,width,height);ctx.drawImage(b,0,0);const y=ctx.getImageData(0,0,width,height).data;return x.every((v,i)=>v===y[i]);},{b64:bytes.toString('base64'),url,width,height});}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/DQ1Editor/`;
 const browser=await chromium.launch({headless:true,...(process.env.DQ1_CHROMIUM?{executablePath:process.env.DQ1_CHROMIUM}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});const context=await browser.newContext({viewport:{width:1480,height:1050},acceptDownloads:true});let stage='init',page;
 try{
  page=await context.newPage();watch(page);await page.goto(base+'assets/battle/backgrounds/battle-background-remaining-generated-r001/preview.html');await page.waitForFunction(()=>document.body.dataset.ready==='true');await fonts(page);
  const expected=read(path.join(evidence,'composite-hashes.json'));
  stage='320-composites';const composites=await page.evaluate(async expected=>{
   const c=document.createElement('canvas'),results=[];
   for(const row of expected.cases.flatMap(row=>[{...row,ui:true},{...row,ui:false,rgba_sha256:row.no_ui_rgba_sha256,reference:row.no_ui_reference}])){
    const render=battleBackground.render(c,row.width,row.theme,row.monster,{ui:row.ui}),data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(v=>v.toString(16).padStart(2,'0')).join('');let exact=hash===row.rgba_sha256,maxDelta=0,changedPixels=0,outsideSemi=0;
    if(!exact&&row.semi_alpha){
     const ref=new Image(),sprite=new Image();ref.src=row.reference;sprite.src=new URL('../../../../'+battleBackground.inventory.approved.find(m=>m.id===row.monster).path,location.href).href;await Promise.all([ref.decode(),sprite.decode()]);
     const e=document.createElement('canvas');e.width=c.width;e.height=c.height;e.getContext('2d').drawImage(ref,0,0);const target=e.getContext('2d').getImageData(0,0,e.width,e.height).data;
     const a=document.createElement('canvas');a.width=sprite.width;a.height=sprite.height;a.getContext('2d').drawImage(sprite,0,0);const alpha=a.getContext('2d').getImageData(0,0,a.width,a.height).data;
     const [ox,oy]=render.placement.draw_origin,scale=render.placement.scale;
     for(let i=0;i<data.length;i+=4){let delta=0;for(let k=0;k<4;k++)delta=Math.max(delta,Math.abs(data[i+k]-target[i+k]));if(!delta)continue;changedPixels++;maxDelta=Math.max(maxDelta,delta);const x=(i/4)%c.width,y=Math.floor(i/4/c.width),sx=Math.floor((x-ox)/scale),sy=Math.floor((y-oy)/scale),sa=sx>=0&&sy>=0&&sx<a.width&&sy<a.height?alpha[(sy*a.width+sx)*4+3]:0;if(sa===0||sa===255||data[i+3]!==target[i+3])outsideSemi++;}
    }
    const text=battleBackground.render(c,row.width,row.theme,row.monster,{text:true});results.push({ui:row.ui,width:row.width,theme:row.theme,monster:row.monster,pixel_match:exact,semi_alpha:row.semi_alpha,max_channel_delta:maxDelta,changed_pixels:changedPixels,outside_semi_alpha_pixels:outsideSemi,render_match:exact||(row.semi_alpha&&changedPixels>0&&maxDelta<=1&&outsideSemi===0),text_in_bounds:text.text_checks.every(t=>t.inside_panel)});
   }
   return results;
  },expected);assert.equal(composites.length,640);if(composites.some(c=>!c.render_match||!c.text_in_bounds))console.log(JSON.stringify({failed:composites.filter(c=>!c.render_match||!c.text_in_bounds).slice(0,12)}));assert(composites.every(c=>c.render_match&&c.text_in_bounds));
  const views=[];
  for(const width of [640,320])for(const theme of ['desert','mountain','swamp','castle_interior']){
   await page.locator('#size').selectOption(String(width));await page.locator('#theme').selectOption(theme);await page.locator('#zoom').selectOption(width===640?'1':'2');await page.locator('#monster').selectOption(theme==='swamp'?'marsh_colossus':theme==='mountain'?'grave_hound':theme==='desert'?'moss_blob':'eclipse_titan');
   await page.screenshot({path:path.join(evidence,`browser-layout-${width}-${theme}.png`),fullPage:true});views.push({width,theme,zoom:width===640?1:2});
  }
  // Native lower resolution and2x master are both explicitly observed, beyond default views.
  for(const [width,zoom] of [[320,1],[640,2]]){await page.locator('#size').selectOption(String(width));await page.locator('#zoom').selectOption(String(zoom));const dim=await page.locator('#scene').evaluate(c=>({w:c.width,h:c.height,cw:c.getBoundingClientRect().width,ch:c.getBoundingClientRect().height}));assert.equal(dim.cw,dim.w*zoom);assert.equal(dim.ch,dim.h*zoom);views.push({width,zoom,dimensions:dim});}
  const controls=[];
  for(const width of [640,320])for(const theme of ['desert','mountain','swamp','castle_interior']){
   await page.locator('#size').selectOption(String(width));await page.locator('#theme').selectOption(theme);await page.locator('#liveText').uncheck();await page.locator('#guides').uncheck();
   for(const [ui,monster] of [[false,false],[false,true],[true,true]]){
    await page.locator('#showUI').setChecked(ui);await page.locator('#showMonster').setChecked(monster);
    const equal=await page.evaluate(({width,theme,ui,monster})=>{const e=document.createElement('canvas');battleBackground.render(e,width,theme,document.getElementById('monster').value,{ui,monster});const c=document.getElementById('scene'),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data,b=e.getContext('2d').getImageData(0,0,e.width,e.height).data;return a.every((v,i)=>v===b[i]);},{width,theme,ui,monster});assert(equal);controls.push({width,theme,ui,monster,canvas_equal:true});
   }
  }
  // The two candidates are registered in the actual catalog. No response replacement.
  stage='rectangular-carrier';const catalog=read(path.join(root,'assets/catalog.json')),fixture=read(path.join(batch,'collections.json'));
  assert.equal(catalog.collections.length,82);for(const c of fixture.collections)assert.deepEqual(catalog.collections.find(x=>x.id===c.id),c);
  const carriers=[];
  for(const col of fixture.collections){
   const m=read(path.join(root,col.manifest)),width=m.tile_size.width,height=m.tile_size.height,checks=[];
   await page.goto(base+`assets.html?collection=${col.id}`);await page.waitForFunction(id=>document.body.dataset.ready==='true'&&document.body.dataset.collection===id,col.id);await fonts(page);assert.equal(await page.locator('#gallery button.asset').count(),4);
   const gallery=await page.locator('#gallery canvas').first().evaluate(c=>({width:c.width,height:c.height,objectFit:getComputedStyle(c).objectFit}));assert.equal(gallery.width/gallery.height,4/3);assert.equal(gallery.objectFit,'contain');
   for(const t of m.tiles){
    await page.locator(`#gallery button.asset[data-id="${t.id}"]`).click();await page.waitForFunction(()=>!document.getElementById('savePNG').disabled);const url=new URL(t.source.path,new URL(col.manifest,base)).href;
    const canvases=await page.evaluate(async({url,atlasURL})=>{const im=new Image(),atlas=new Image();im.src=url;atlas.src=atlasURL;await Promise.all([im.decode(),atlas.decode()]);const eq=(c,draw)=>{const e=document.createElement('canvas');e.width=c.width;e.height=c.height;const ec=e.getContext('2d');ec.imageSmoothingEnabled=false;draw(ec,e);const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data,b=ec.getImageData(0,0,e.width,e.height).data;return a.every((v,i)=>v===b[i]);};return {detail:eq(document.getElementById('selectedCanvas'),(ctx,c)=>{const s=Math.min(c.width/im.width,c.height/im.height),w=im.width*s,h=im.height*s;ctx.drawImage(im,(c.width-w)/2,(c.height-h)/2,w,h);}),sample:eq(document.getElementById('sampleCanvas'),(ctx)=>ctx.drawImage(atlas,0,0))};},{url,atlasURL:new URL('atlas.png',new URL(col.manifest,base)).href});assert(canvases.detail&&canvases.sample);
    const wait=page.waitForEvent('download');await page.locator('#savePNG').click();const dl=await wait;assert.equal(await dl.failure(),null);const bytes=fs.readFileSync(await dl.path());assert(await pngEqual(page,bytes,url,width,height));checks.push({id:t.id,library_png_equal:true,...canvases});
   }
   await page.locator('#gallery').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(evidence,`browser-library-${width}.png`),fullPage:false});
   const wait=context.waitForEvent('page');await page.locator('#editTile').click();const editor=await wait;watch(editor);await editor.waitForFunction(id=>document.body.dataset.libraryLoaded===id,col.id);await fonts(editor);
   await editor.locator('#chipZoom').fill('4');await editor.locator('#chipZoom').dispatchEvent('input');await editor.locator('#atlasZoom').fill('1');await editor.locator('#atlasZoom').dispatchEvent('input');
   const thumbnail=await editor.locator('#tileLibrary canvas').first().evaluate(c=>({width:c.width,height:c.height,css_width:c.getBoundingClientRect().width,css_height:c.getBoundingClientRect().height,objectFit:getComputedStyle(c).objectFit}));assert.equal(thumbnail.width/thumbnail.height,4/3);assert(Math.abs(thumbnail.css_width-thumbnail.css_height)<1);assert.equal(thumbnail.objectFit,'fill');
   for(const t of m.tiles){await editor.locator('#tileLibrary button').nth(t.id).click();const size=await editor.locator('#chipCanvas').evaluate(c=>[c.width,c.height]);assert.deepEqual(size,[width*4,height*4]);const promise=editor.waitForEvent('download');await editor.locator('#exportTile').click();const dl=await promise;assert.equal(await dl.failure(),null);assert(await pngEqual(editor,fs.readFileSync(await dl.path()),new URL(t.source.path,new URL(col.manifest,base)).href,width,height));checks[t.id].editor_png_equal=true;}
   await editor.locator('#chipRotateCW').click();assert.match(await editor.locator('#message').innerText(),/Non-square tiles cannot rotate/);assert.equal(await editor.locator('#dirtyState').innerText(),'clean');await editor.screenshot({path:path.join(evidence,`browser-editor-${width}.png`),fullPage:false});await editor.close();carriers.push({collection:col.id,width,height,gallery,editor_thumbnail:thumbnail,editor_repeat:'source draws to square by code inspection; not canonical background preview',rotation_rejected:true,checks});
  }
  assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);
  const report={passed:true,date:'2026-10-08',browser:await browser.version(),actual_collections:82,candidate_collections:2,catalog_response_override:false,composites,views,controls,carriers,page_errors:errors,bad_responses:badResponses,semi_alpha_policy:'Exact bytes for source PNGs; composites exact except approved non-binary alpha pixels may differ by at most1 RGB channel value between Pillow and Chromium. Alpha/UI/outside those pixels must remain exact.',limits:'Final candidate art and existing approved40/UI. No gameplay integration or formal adoption. Rectangular editor thumbnails/repeat remain square.'};fs.writeFileSync(path.join(evidence,'browser-validation.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:true,composite_raster_checks:640,placements_on_four_backgrounds:320,library_png_saves:8,editor_png_exports:8,rectangular_carriers:2,page_errors:0,http_errors:0}));
 }catch(e){if(page)await page.screenshot({path:path.join(evidence,'browser-debug.png')}).catch(()=>{});fs.writeFileSync(path.join(evidence,'browser-failure.json'),JSON.stringify({stage,error:String(e),errors,badResponses},null,2)+'\n');throw e;}
 finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
