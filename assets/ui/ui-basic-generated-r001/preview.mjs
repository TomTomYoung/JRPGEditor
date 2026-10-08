// Batch-only compositor. Deliberately separate from game/editor runtime loaders.
const layout=await(await fetch('./ui-layout.json')).json(),bundles=new Map();
const load=async url=>{const im=new Image();im.src=url;await im.decode();return im;};
for(const size of layout.sizes){
 const m=await(await fetch(`./generated-${size}/manifest.json`)).json();
 const tiles=new Map(await Promise.all(m.tiles.map(async t=>[t.id,await load(`./generated-${size}/${t.source.path}`)])));
 bundles.set(size,{tiles,hero:await load(`./source/preview-references/hero-${size}.png`),floor:await load(`./source/preview-references/floor-${size}.png`)});
}
const rgba=rgb=>`rgb(${rgb.join(',')})`;
function drawBackground(ctx,size,w,h,bg){
 if(bg!=='checker'){ctx.fillStyle=rgba(layout.backgrounds[bg]);ctx.fillRect(0,0,w,h);return;}
 const unit=size/2;for(let y=0;y<h;y+=unit)for(let x=0;x<w;x+=unit){ctx.fillStyle=rgba(layout.backgrounds.checker[(x/unit+y/unit)%2]);ctx.fillRect(x,y,unit,unit);}
}
function drawFrame(ctx,size,w,h){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<3||h<3)throw Error('minimum integer3x3 cells');
 const {tiles}=bundles.get(size);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)ctx.drawImage(tiles.get(layout.frame.ids[y===0?0:y===h-1?2:1][x===0?0:x===w-1?2:1]),x*size,y*size);
}
function renderScene(canvas,size,sceneId,bg,withText=true){
 const scene=layout.scenes.find(s=>s.id===sceneId),[w,h]=scene.cells,{tiles,hero,floor}=bundles.get(size);
 canvas.width=w*size;canvas.height=h*size;const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;drawBackground(ctx,size,canvas.width,canvas.height,bg);
 if(scene.frame!==false)drawFrame(ctx,size,w,h);
 else{for(let y=0;y<h;y++)for(let x=0;x<w;x++)ctx.drawImage(floor,x*size,y*size);ctx.drawImage(hero,size,size);}
 for(const symbol of scene.symbols)ctx.drawImage(tiles.get(symbol.id),symbol.cell[0]*size,symbol.cell[1]*size);
 const textChecks=[];
 if(withText){ctx.font=`${size/2}px monospace`;ctx.fillStyle='#f8f0de';ctx.textBaseline='middle';for(const text of scene.text){const x=text.cell[0]*size,y=(text.cell[1]+0.5)*size,width=ctx.measureText(text.value).width;ctx.fillText(text.value,x,y);textChecks.push({value:text.value,x,y,width,within_panel:x+width<canvas.width-layout.frame.content_inset[String(size)]});}}
 return {scene:sceneId,size,background:bg,with_text:withText,text_checks:textChecks};
}
const labels={minimum:'最小3×3セル',dialogue:'会話7×4セル',menu:'メニュー10×6セル',selection:'既存の床・勇者へ重ね表示'};
function redraw(){
 const size=Number(document.getElementById('size').value),bg=document.getElementById('background').value,zoom=Number(document.getElementById('zoom').value);document.getElementById('scenes').replaceChildren();
 for(const scene of layout.scenes){const section=document.createElement('section'),h=document.createElement('h2'),c=document.createElement('canvas');h.textContent=labels[scene.id];c.dataset.scene=scene.id;renderScene(c,size,scene.id,bg);c.style.width=c.width*zoom+'px';c.style.height=c.height*zoom+'px';section.append(h,c);document.getElementById('scenes').append(section);}
}
for(const id of ['size','background','zoom'])document.getElementById(id).addEventListener('change',redraw);
window.uiPreview={layout,renderScene,drawFrame,redraw};redraw();document.body.dataset.ready='true';
