// Archive data is inserted only by the build tool. The game packer removes it
// before capturing its template, so downloaded games omit the tool collection.
export function offlineTools(archive,art){
  const {files,media}=archive;
  const base='https://studio.invalid/';
  const imports={},cache=new Map();
  const makeBlob=(data,type)=>URL.createObjectURL(new Blob([data],{type}));
  function resource(src){
    const url=new URL(src,base);
    if(!url.href.startsWith(base))return null;
    const key=url.pathname.slice(1);
    if(cache.has(key))return cache.get(key);
    let link;
    if(Object.hasOwn(files,key))link=makeBlob(files[key],key.endsWith('.json')?'application/json':'text/plain');
    else if(Object.hasOwn(media,key)||Object.hasOwn(art,key)){
      const data=media[key]||art[key];
      const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
      link=makeBlob(bytes,data.startsWith('UklG')?'image/webp':'image/png');
    }
    if(link)cache.set(key,link);
    return link;
  }
  for(const [name,source] of Object.entries(files)){
    if(!name.endsWith('.mjs'))continue;
    const address=base+name;
    // Relative imports inside a blob need a stable referrer.
    const module=source.replaceAll('import.meta.url',JSON.stringify(address))
      .replace(/(['"])(\.\.?\/[^'"\n]*?\.mjs)\1/g,(_,q,s)=>JSON.stringify(new URL(s,address).href))
      .replaceAll('new URL(location.href)','new URL(document.baseURI)')
      .replaceAll("history.replaceState(null,'',url);","")
      .replaceAll('image.src=url;','image.src=localImage(url);')
      .replaceAll('img.src=item.image;','img.src=localImage(item.image);')
      .replaceAll('atlas.src=new URL(m.atlas.image,url);','atlas.src=localImage(new URL(m.atlas.image,url));');
    imports[address]=makeBlob(module,'text/javascript');
  }
  // Only files in the bundled catalogue can satisfy an asset request.
  window.studioResource=resource;
  const loader='('+function(){
    const local=u=>parent.studioResource(String(u));
    window.localImage=u=>local(u)||u;
    const original=window.fetch.bind(window);
    window.fetch=(resource,options)=>{
      const url=new URL(resource.url||resource,document.baseURI);
      if(['blob:','data:'].includes(url.protocol))return original(resource,options);
      const src=local(url);
      return src?original(src,options):Promise.resolve(new Response('',{status:404}));
    };
    document.addEventListener('click',e=>{
      const a=e.target.closest('a[download]');
      if(!a||!a.href.startsWith('https://studio.invalid/'))return;
      e.preventDefault();
      const link=local(a.href);
      if(!link)return;
      const b=document.createElement('a');
      b.download=a.download||a.href.split('/').pop();b.href=link;b.click();
    });
  }.toString()+')()';
  return (frame,page,query)=>{
    const scriptEnd='<'+ '/script>';
    const head='<base href="'+base+page+query.replaceAll('&','&amp;').replaceAll('"','&quot;')+'">'+
      '<script type="importmap">'+JSON.stringify({imports})+scriptEnd+'<script>'+loader+scriptEnd;
    frame.srcdoc=files[page]
      .replace(/<link rel="stylesheet" href="\.\/([^"]+)">/g,(_,name)=>'<style>'+files[name].replace(/url\('\.\.\/assets\/[^']+'\)/g,'none')+'</style>')
      .replace(/<script src="\.\/([^"]+)"><\/script>/g,(_,name)=>'<script>'+files[name].replace(/<\/script/gi,'<\\/script')+scriptEnd)
      .replace(/<script type="module" src="(?:\.\/)?([^"]+)"><\/script>/g,(_,name)=>'<script type="module">import '+JSON.stringify(base+name)+';'+scriptEnd)
      .replace('img.src = monsterRepoPath(item, source);','img.src = localImage(monsterRepoPath(item, source));')
      .replace(/<meta charset="utf-8"\s*\/?>/i,token=>token+head);
  };
}
