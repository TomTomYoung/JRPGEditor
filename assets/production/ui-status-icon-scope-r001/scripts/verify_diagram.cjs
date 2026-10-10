// Render the SVG dimension drawing with existing UI references. No production icon test.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright':'playwright');
const batch=path.resolve(__dirname,'..'),root=path.resolve(batch,'../../..'),errors=[],failed=[];
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');if(url.pathname==='/favicon.ico'){res.writeHead(204).end();return;}
 const p=path.resolve(root,'.'+decodeURIComponent(url.pathname));
 if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.png')?'image/png':'text/plain'}).end(fs.readFileSync(p));
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.DQ1_CHROMIUM?{executablePath:process.env.DQ1_CHROMIUM}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:920,height:690},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)failed.push(r.url());});
  await page.goto(`http://127.0.0.1:${server.address().port}/assets/production/ui-status-icon-scope-r001/evidence/layout.svg`);
  if(process.env.DQ1_FONT_CSS)await page.evaluate(css=>{const s=document.createElementNS('http://www.w3.org/2000/svg','style');s.textContent=css+"\ntext{font-family:'Noto Sans JP',sans-serif!important}";document.documentElement.append(s);},fs.readFileSync(process.env.DQ1_FONT_CSS,'utf8'));
  await page.evaluate(()=>document.fonts.ready);
  const details=await page.evaluate(async()=>{
   const urls=[...new Set([...document.querySelectorAll('image')].map(e=>new URL(e.getAttribute('href'),location.href).href))];
   const refs=[];for(const url of urls){const r=await fetch(url);if(!r.ok)throw Error(url);const img=await createImageBitmap(await r.blob());refs.push({path:new URL(url).pathname,width:img.width,height:img.height});img.close();}
   const overflow=[...document.querySelectorAll('text')].map(e=>({text:e.textContent,rect:e.getBBox()})).filter(x=>x.rect.x<0||x.rect.y<0||x.rect.x+x.rect.width>920||x.rect.y+x.rect.height>690).map(x=>x.text);
   return{image_elements:document.querySelectorAll('image').length,unique_reference_images:refs,text_overflow:overflow};
  });
  assert.equal(details.image_elements,109);assert.equal(details.unique_reference_images.length,9);assert.deepEqual(details.text_overflow,[]);assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
  await page.screenshot({path:path.join(batch,'evidence/layout-browser.png')});
  const report={passed:true,scope:'SVG dimension drawing only; no status artwork, native icon downloads, or game integration tested',browser:browser.version(),font_css_supplied:Boolean(process.env.DQ1_FONT_CSS),...details,page_errors:errors,http_failures:failed};
  fs.writeFileSync(path.join(batch,'evidence/diagram-browser-validation.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:true,image_elements:109,references:9,text_overflow:0}));
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
