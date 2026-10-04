const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
const ROOT=path.resolve('aipaint-work/AIPaint');
const OUT=path.resolve('output/dq1-comparison/aipaint');
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'};
const server = http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const sub=url.pathname==='/'?'index.html':url.pathname.replace(/^\//,'');
 const p=path.resolve(ROOT,sub);
 if(!p.startsWith(ROOT+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);res.end();return;}
 res.setHeader('Content-Type',MIME[path.extname(p)]||'application/octet-stream');res.end(fs.readFileSync(p));
});
function sha(b){return crypto.createHash('sha256').update(b).digest('hex');}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.PAINT_CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
 await page.goto('http://127.0.0.1:'+server.address().port+'/');
 await page.waitForFunction(()=>!!window.paintAgent);
 await page.selectOption('#production-purpose','pixel-tileset');
 const names=process.argv.slice(2).length?process.argv.slice(2):fs.readdirSync(path.join(OUT,'jobs')).filter(n=>n.endsWith('.job.json')).map(n=>n.replace('.job.json',''));
 for(const name of names){
  const jobPath=path.join(OUT,'jobs',name+'.job.json');const job=JSON.parse(fs.readFileSync(jobPath));
  const r=await page.evaluate(async job=>{
   const a=window.paintAgent,s=a.getState();
   const result=a.runJob({job,replace:true,expectedDocumentId:s.documentId,expectedRevision:s.revision});
   const ref={documentId:result.documentId,revision:result.revision};
   const image=await a.exportImage(ref);const project=a.exportProject(ref);const blobB64=blob=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;reader.readAsDataURL(blob);});
   const layers={};
   for(const l of project.layers){const c=document.createElement('canvas');c.width=project.width;c.height=project.height;c.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(atob(l.pixels),v=>v.charCodeAt(0)),project.width,project.height),0,0);layers[l.id]=c.toDataURL('image/png').split(',')[1];}
   const raster=a.composite();const rgbaSHA256=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raster.data)),b=>b.toString(16).padStart(2,'0')).join('');
   const prev=document.createElement('canvas');prev.width=project.width*6;prev.height=project.height*6;const pc=prev.getContext('2d');pc.imageSmoothingEnabled=false;const base=document.createElement('canvas');base.width=project.width;base.height=project.height;base.getContext('2d').putImageData(new ImageData(raster.data,project.width,project.height),0,0);pc.drawImage(base,0,0,prev.width,prev.height);
   return {image:await blobB64(image.blob),project,layers,preview:prev.toDataURL('image/png').split(',')[1],checks:result.checks,rgbaSHA256,imageSHA256:image.sha256,capabilities:a.getCapabilities()};
  },job);
  const dest=path.join(OUT,name);fs.mkdirSync(path.join(dest,'layers'),{recursive:true});
  const data={'image.png':Buffer.from(r.image,'base64'),'preview-6x.png':Buffer.from(r.preview,'base64'),'project.paint.json':Buffer.from(JSON.stringify(r.project,null,2))};
  for(const [id,b] of Object.entries(r.layers))data['layers/'+id+'.png']=Buffer.from(b,'base64');
  for(const [f,b] of Object.entries(data))fs.writeFileSync(path.join(dest,f),b);
  fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify({source:'AIPaint browser paintAgent.runJob/exportImage/exportProject',sourceCommit:'489da171e1eff45092831c32ad9e4740cb84d029',browser:browser.version(),jobId:job.jobId,status:'rendered',githubStored:false,checks:r.checks,renderer:r.capabilities,jobSHA256:sha(fs.readFileSync(jobPath)),rgbaSHA256:r.rgbaSHA256,files:Object.fromEntries(Object.entries(data).map(([f,b])=>[f,{bytes:b.length,sha256:sha(b)}]))},null,2));
  if(sha(data['image.png'])!==r.imageSHA256)throw Error('PNG digest mismatch');
  console.log(JSON.stringify({name,checks:r.checks,pngSHA256:r.imageSHA256}));
 }
 // A UI screenshot establishes that the published editable app has the composed atlas loaded.
 await page.screenshot({path:path.join(OUT,'aipaint-ui.png'),fullPage:true});
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
