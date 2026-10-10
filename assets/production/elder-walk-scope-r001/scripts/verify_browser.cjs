// Display actual reference sprites and planned geometry over HTTP. No elder art exists yet.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright':'playwright');
const batch=path.resolve(__dirname,'..'),root=path.resolve(batch,'../../..'),errors=[],badResponses=[];
const mime={'.html':'text/html','.mjs':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(!u.pathname.startsWith('/DQ1Editor/')){res.writeHead(404).end();return;}const f=path.resolve(root,decodeURIComponent(u.pathname.slice(11)));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(fs.readFileSync(f));});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/DQ1Editor/`;
 const browser=await chromium.launch({headless:true,...(process.env.DQ1_CHROMIUM?{executablePath:process.env.DQ1_CHROMIUM}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage({viewport:{width:1500,height:1120},deviceScaleFactor:1});page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)badResponses.push({url:r.url(),status:r.status()});});
  await page.goto(base+'assets/production/elder-walk-scope-r001/preview.html');await page.waitForFunction(()=>document.body.dataset.ready==='true');
  if(process.env.DQ1_FONT_CSS)await page.addStyleTag({content:fs.readFileSync(process.env.DQ1_FONT_CSS,'utf8')+"\nbody,button,input,select,textarea{font-family:'Yu Gothic',system-ui,sans-serif!important}"});await page.evaluate(()=>document.fonts.ready);
  await page.locator('#dimensions').evaluate(im=>im.decode());assert.equal(await page.locator('.swatch').count(),16);
  const conditions=[];const decoded=new Set();
  for(const size of [16,32])for(const zoom of [1,4])for(const phase of [0,1])for(const region of ['field','town','interior','castle','dungeon']){
   for(const [id,v]of Object.entries({size,zoom,phase,region}))await page.locator('#'+id).selectOption(String(v));
   await page.waitForFunction(selection=>document.body.dataset.ready==='true'&&document.body.dataset.selection===selection,[size,zoom,phase,region].join('/'));
   const check=await page.evaluate(async({size,zoom,phase})=>{const canvas=document.getElementById('roster'),im=new Image();im.src=`evidence/roster-${size}-f${phase}.png`;await im.decode();const expected=document.createElement('canvas');expected.width=im.width;expected.height=im.height;expected.getContext('2d').drawImage(im,0,0);const a=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data,b=expected.getContext('2d').getImageData(0,0,expected.width,expected.height).data;return {rgba_match:a.length===b.length&&a.every((v,i)=>v===b[i]),css_width:canvas.getBoundingClientRect().width,native_width:canvas.width,native_height:canvas.height,context:[...document.querySelectorAll('#context canvas')].map(c=>({path:c.dataset.path,width:c.width,css_width:c.getBoundingClientRect().width}))};},{size,zoom,phase});
   assert(check.rgba_match);assert.equal(check.native_width,size*4);assert.equal(check.native_height,size*6);assert.equal(check.css_width,size*4*zoom);for(const t of check.context){assert.equal(t.width,size);assert.equal(t.css_width,size*zoom);decoded.add(t.path);}conditions.push({size,zoom,phase,region,...check});
   if(region==='castle'&&phase===0)await page.screenshot({path:path.join(batch,`evidence/browser-${size}-${zoom}x.png`),fullPage:false});
  }
  await page.setViewportSize({width:390,height:844});await page.locator('#size').selectOption('16');await page.locator('#zoom').selectOption('1');await page.waitForFunction(()=>document.body.dataset.ready==='true');await page.screenshot({path:path.join(batch,'evidence/browser-mobile.png'),fullPage:true});
  const overflow=await page.evaluate(()=>Math.max(0,document.documentElement.scrollWidth-innerWidth));assert.equal(overflow,0);assert.deepEqual([...decoded].sort(),[...new Set(JSON.parse(fs.readFileSync(path.join(batch,'evidence/context-inputs.json'))).references.map(x=>x.path))].sort());assert.equal(decoded.size,42);
  const timing=await page.evaluate(async base=>{const {resolveAnimationFrame}=await import(base+'src/tileset-animation.mjs');let n=0;for(const size of [32,16])for(let d=0;d<4;d++){const a={id:'elder-'+d,frames:[d*2,d*2+1],durations_ms:[180,180],loop:true};for(const t of [0,179,180,359,360,539,540,719,720,1000000]){if(resolveAnimationFrame(a,t)!==a.frames[Math.floor(t%360/180)])throw Error('timing');n++;}}return n;},base);assert.equal(timing,80);
  assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);
  const report={passed:true,date:'2026-10-11',browser:await browser.version(),conditions,condition_count:40,roster_source_pngs:96,context_distinct_urls:decoded.size,planned_animation_boundary_checks:timing,mobile_horizontal_overflow_px:overflow,page_errors:errors,bad_responses:badResponses,elder_production_pngs:0,scope:'Existing PNG pixels and designed bounds; no validation of generated elder art.'};
  fs.writeFileSync(path.join(batch,'evidence/browser-validation.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:true,conditions:40,existing_pngs:96,context_urls:decoded.size,boundaries:timing,page_errors:errors}));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
