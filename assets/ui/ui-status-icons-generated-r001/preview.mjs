const $=id=>document.getElementById(id),read=async path=>{const r=await fetch(new URL(path,import.meta.url));if(!r.ok)throw Error(path);return r.json();};
const load=async path=>{const im=new Image();im.src=new URL(path,import.meta.url);await im.decode();return im;};
const spec=await read('status-layout.json'),icons=new Map(),frames=new Map();
const names=Object.keys(spec.ids),frameNames=['window_nw','window_n','window_ne','window_w','window_center','window_e','window_sw','window_s','window_se'];
for(const size of [16,32]){
 icons.set(size,await Promise.all(names.map(name=>load(`generated-${size}/source/${name}.png`))));
 frames.set(size,await Promise.all(frameNames.map(name=>load(`../ui-basic-generated-r001/generated-${size}/source/${name}.png`))));
}
function draw(options={}){
 const opt={size:Number($('size').value),layout:$('layout').value,background:$('background').value,variant:$('variant').value,zoom:Number($('zoom').value),labels:$('labels').value==='yes',...options};
 const layout=spec.layouts.find(x=>x.id===opt.layout),size=opt.size,k=size/16,[cols,rows]=layout.panel_cells,canvas=$('scene');canvas.width=cols*size;canvas.height=rows*size;canvas.style.width=`${canvas.width*opt.zoom}px`;canvas.style.height=`${canvas.height*opt.zoom}px`;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;
 if(opt.background==='checker')for(let y=0;y<canvas.height;y+=size/2)for(let x=0;x<canvas.width;x+=size/2){ctx.fillStyle=((x+y)/(size/2))%2?'#7c8490':'#575d68';ctx.fillRect(x,y,size/2,size/2);}
 else{ctx.fillStyle=opt.background==='dark'?'#101620':'#ebe4d5';ctx.fillRect(0,0,canvas.width,canvas.height);}
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const id=(y===0?0:y===rows-1?2:1)*3+(x===0?0:x===cols-1?2:1);ctx.drawImage(frames.get(size)[id],x*size,y*size);}
 const ids=opt.variant==='all'?[0,1,2,3,4,5]:opt.variant==='none'?[]:[Number(opt.variant.slice(4))];
 for(const id of ids){const r=layout.slots16[id];ctx.drawImage(icons.get(size)[id],r[0]*k,r[1]*k);}
 const textMetrics=[];
 if(opt.labels){
  ctx.fillStyle='#f8f0de';ctx.textBaseline='top';ctx.font=`${10*k}px 'Noto Sans JP',sans-serif`;ctx.fillText('状態',layout.title_rect16[0]*k,layout.title_rect16[1]*k);
  ctx.font=`${8*k}px 'Noto Sans JP',sans-serif`;ctx.textAlign='center';
  for(const id of ids){const rect=layout.labels16[id].map(v=>v*k),text=spec.labels[names[id]],m=ctx.measureText(text);ctx.fillText(text,(rect[0]+rect[2])/2,rect[1]);textMetrics.push({id,text,width:m.width,height:m.actualBoundingBoxAscent+m.actualBoundingBoxDescent,reserved_width:rect[2]-rect[0],reserved_height:rect[3]-rect[1]});}
 }
 $('status').textContent=`${size}px / ${ids.length}種類を表示`;document.body.dataset.ready='true';document.body.dataset.variant=opt.variant;return {options:opt,ids,textMetrics,width:canvas.width,height:canvas.height};
}
function update(){draw();$('contact').src=`evidence/contact-${$('size').value}${$('gray').value==='yes'?'-grayscale':''}.png`;}
for(const id of ['size','layout','background','variant','zoom','labels','gray'])$(id).addEventListener('change',update);
window.statusPreview={draw,spec};update();
