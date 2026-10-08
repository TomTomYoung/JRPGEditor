// Candidate artwork compositor only; no game battle behavior.
const root=new URL('../../../../',import.meta.url),read=async p=>(await fetch(p)).json();
const [inventory,geometry,positions]=await Promise.all([read('./inventory.json'),read('./battle-layout.json'),read('./placements.json')]);
const load=async url=>{const im=new Image();im.src=url;await im.decode();return im;},sprites=new Map(),backgrounds=new Map(),uis=new Map();
await Promise.all(inventory.approved.map(async m=>sprites.set(m.id,await load(new URL(m.path,root)))));
for(const width of [640,320]){
 for(const theme of ['desert','mountain','swamp','castle_interior'])backgrounds.set(`${width}-${theme}`,await load(`./generated-${width}/source/${theme}.png`));
 const size=width/20,base=new URL(`assets/ui/ui-basic-generated-r001/generated-${size}/`,root),m=await read(new URL('manifest.json',base));
 const tiles=new Map(await Promise.all(m.tiles.map(async t=>[t.id,await load(new URL(t.source.path,base))])));uis.set(width,tiles);
}
function render(canvas,width,theme,id,{guides=false,text=false,ui=true,monster=true}={}){
 const scale=width/320,size=16*scale,pos=positions.placements.find(p=>p.width===width&&p.id===id),sprite=sprites.get(id),tiles=uis.get(width);canvas.width=width;canvas.height=240*scale;const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
 ctx.drawImage(backgrounds.get(`${width}-${theme}`),0,0);if(monster)ctx.drawImage(sprite,...pos.draw_origin,sprite.width*scale,sprite.height*scale);
 if(ui)for(const panel of geometry.panels){const [l,t]=panel.rect,[w,h]=panel.cells;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const row=y===0?0:y===h-1?2:1,col=x===0?0:x===w-1?2:1;ctx.drawImage(tiles.get(row*3+col),l*scale+x*size,t*scale+y*size);}}
 if(ui)ctx.drawImage(tiles.get(9),32*scale,184*scale);
 const textChecks=[];
 if(text&&ui){ctx.font=`${8*scale}px monospace`;ctx.fillStyle='#f8f0de';ctx.textBaseline='top';for(const [value,x,y,maxX] of [['Fight',48,188,108],['Spell',48,204,108],['Run',48,220,108],['Layout preview',128,188,300],['No battle logic',128,204,300]]){ctx.fillText(value,x*scale,y*scale);textChecks.push({value,inside_panel:x*scale+ctx.measureText(value).width<=maxX*scale&&(y+8)<=228});}}
 if(guides){ctx.lineWidth=scale;ctx.strokeStyle='#a8dcff';ctx.beginPath();ctx.moveTo(0,geometry.horizon_y*scale+.5);ctx.lineTo(width,geometry.horizon_y*scale+.5);ctx.stroke();const [l,t,r,b]=geometry.quiet_rect;ctx.setLineDash([4*scale,3*scale]);ctx.strokeStyle='#c5efd0';ctx.strokeRect(l*scale,t*scale,(r-l)*scale,(b-t)*scale);ctx.setLineDash([]);ctx.strokeStyle='#ffc985';ctx.strokeRect(pos.visible_rect[0],pos.visible_rect[1],pos.visible_rect[2]-pos.visible_rect[0],pos.visible_rect[3]-pos.visible_rect[1]);}
 return {width,theme,id,placement:pos,text_checks:textChecks};
}
const menu=document.getElementById('monster');for(const m of inventory.approved){const o=document.createElement('option');o.value=m.id;o.textContent=`${m.name} (${m.size.join('×')})`;menu.append(o);}menu.value='eclipse_titan';
function redraw(){const width=Number(document.getElementById('size').value),theme=document.getElementById('theme').value,id=menu.value,zoom=Number(document.getElementById('zoom').value),c=document.getElementById('scene');const result=render(c,width,theme,id,{guides:document.getElementById('guides').checked,text:document.getElementById('liveText').checked,ui:document.getElementById('showUI').checked,monster:document.getElementById('showMonster').checked});c.style.width=c.width*zoom+'px';c.style.height=c.height*zoom+'px';document.getElementById('readout').textContent=`visible bounds: [${result.placement.visible_rect.join(', ')}] / source scale: ${result.placement.scale} / display zoom: ${zoom}`;return result;}
for(const id of ['size','theme','monster','zoom','guides','liveText','showUI','showMonster'])document.getElementById(id).addEventListener('change',redraw);
window.battleBackground={render,inventory,geometry,redraw};redraw();document.body.dataset.ready='true';
