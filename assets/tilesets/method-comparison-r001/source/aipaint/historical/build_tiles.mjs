import fs from 'node:fs';
import path from 'node:path';
const OUT=path.resolve('output/dq1-comparison/aipaint');
fs.mkdirSync(path.join(OUT,'jobs'),{recursive:true});
const C={ink:'#202D36',dark:'#33433F',leaf:'#3E5945',grass:'#568447',light:'#7CA35B',tip:'#A8BC70',wood:'#6B604E',earth:'#947B53',sand:'#C6A16A',gold:'#E0C48B',stone:'#455A66',slate:'#66818A',pale:'#92A0A0',water:'#39738B',wave:'#63A7AF',cream:'#E7D9AC'};
const layers=[['ground','地面'],['shadow','接地影'],['forms','地形と物体'],['detail','ハイライトと細部']];
let cmds=[];
const color=c=>(C[c]||c)+'FF';
const rect=(l,x,y,w,h,c)=>cmds.push({type:'shape.rect',layerId:l,x,y,width:w,height:h,fill:color(c)});
const line=(l,x,y,x2,y2,c,size=1)=>cmds.push({type:'shape.line',layerId:l,x,y,x2,y2,color:color(c),size});
const ellipse=(l,x,y,w,h,c)=>cmds.push({type:'shape.ellipse',layerId:l,x,y,width:w,height:h,fill:color(c)});
const pixel=(l,x,y,c)=>cmds.push({type:'pixel.set',layerId:l,x,y,color:color(c)});
// A polygon is authored as deliberate vertices and converted to horizontal PaintCore lines.
function poly(l,points,c){
 const ys=points.map(p=>p[1]);
 for(let y=Math.max(0,Math.min(...ys));y<=Math.min(31,Math.max(...ys));y++){
   const hits=[];
   for(let i=0;i<points.length;i++){
     const [x1,y1]=points[i],[x2,y2]=points[(i+1)%points.length];
     if(y1===y2) continue;
     const cy=y+0.5;
     if(cy>=Math.min(y1,y2)&&cy<Math.max(y1,y2))hits.push(x1+(cy-y1)*(x2-x1)/(y2-y1));
   }
   hits.sort((a,b)=>a-b);
   for(let i=0;i+1<hits.length;i+=2){const x=Math.max(0,Math.ceil(hits[i]-0.5)),x2=Math.min(31,Math.floor(hits[i+1]-0.5));if(x2>=x)line(l,x,y,x2,y,c);}
 }
}
function tuft(x,y,c='light'){
 line('ground',x,y,x+1,y+1,c);line('ground',x+2,y-1,x+2,y,c);pixel('ground',x+4,y,c);
}
function grass(which=0){
 rect('ground',0,0,32,32,'grass');
 if(which===0){tuft(3,6);tuft(21,14);tuft(10,26);line('ground',24,27,26,27,'leaf');line('ground',7,16,8,16,'leaf');}
 else {tuft(19,6);tuft(5,18);tuft(21,27);line('ground',12,10,13,10,'leaf');line('ground',10,28,12,28,'leaf');}
}
function groundQuiet(){rect('ground',0,0,32,32,'grass');tuft(2,28);tuft(25,5);}
function dirt(){
 rect('ground',0,0,32,32,'sand');
 for(const [x,y,w] of [[5,4,5],[20,8,3],[8,18,4],[23,25,4],[1,27,3]])line('detail',x,y,x+w,y,'gold');
 for(const [x,y,w] of [[13,9,3],[26,15,2],[3,22,3],[16,29,4]])line('detail',x,y,x+w,y,'earth');
 pixel('detail',7,10,'wood');pixel('detail',21,19,'earth');
}
function water(){
 rect('ground',0,0,32,32,'water');
 for(const [x,y,w] of [[2,5,7],[19,12,8],[4,21,10],[24,29,5]]){
  line('detail',x,y,x+w,y,'wave');pixel('detail',x-1,y+1,'wave');pixel('detail',x+w+1,y-1,'wave');
 }
 line('detail',14,0,21,0,'wave');line('detail',14,31,21,31,'wave');
}
function tree(){
 groundQuiet();ellipse('shadow',5,25,23,5,'leaf');
 rect('forms',14,20,6,9,'wood');rect('forms',14,21,2,7,'earth');line('forms',12,28,15,25,'wood');line('forms',19,25,21,28,'wood');
 const outer=[[13,2],[20,2],[20,4],[24,4],[24,7],[27,7],[27,11],[29,11],[29,17],[27,17],[27,21],[23,21],[23,24],[17,24],[17,25],[11,25],[11,23],[6,23],[6,20],[3,20],[3,15],[2,15],[2,10],[5,10],[5,6],[9,6],[9,4],[13,4]];
 poly('forms',outer,'dark');
 poly('forms',[[12,4],[20,4],[20,6],[24,6],[24,10],[27,10],[27,17],[24,17],[24,21],[19,21],[19,23],[11,23],[11,21],[7,21],[7,18],[4,18],[4,11],[7,11],[7,7],[12,7]],'leaf');
 poly('forms',[[11,5],[19,5],[19,7],[23,7],[23,12],[25,12],[25,16],[21,16],[21,19],[15,19],[15,21],[9,21],[9,18],[5,18],[5,12],[8,12],[8,8],[11,8]],'grass');
 poly('detail',[[11,6],[17,6],[17,8],[21,8],[21,11],[18,11],[18,13],[12,13],[12,15],[8,15],[8,12],[7,12],[7,10],[10,10],[10,8],[11,8]],'light');
 line('detail',12,7,15,7,'tip');line('detail',9,11,11,11,'tip');
 line('detail',8,18,11,18,'light');line('detail',17,16,20,16,'light');line('detail',20,12,23,12,'light');
 line('detail',17,22,20,22,'dark');line('detail',23,17,25,17,'dark');
}
function smallOak(x,y){
 const P=pts=>pts.map(([px,py])=>[x+px,y+py]);
 rect('forms',x+7,y+11,3,8,'wood');rect('forms',x+7,y+14,1,4,'earth');
 poly('forms',P([[6,0],[10,0],[10,1],[13,1],[13,3],[15,3],[15,6],[16,6],[16,11],[14,11],[14,14],[11,14],[11,15],[5,15],[5,14],[2,14],[2,12],[0,12],[0,7],[1,7],[1,4],[3,4],[3,2],[6,2]]),'dark');
 poly('forms',P([[6,2],[11,2],[11,3],[13,3],[13,6],[15,6],[15,10],[12,10],[12,13],[6,13],[6,12],[3,12],[3,10],[1,10],[1,7],[3,7],[3,4],[6,4]]),'leaf');
 poly('forms',P([[6,2],[10,2],[10,4],[13,4],[13,7],[12,7],[12,10],[8,10],[8,12],[4,12],[4,9],[2,9],[2,6],[4,6],[4,4],[6,4]]),'grass');
 poly('forms',P([[6,3],[10,3],[10,5],[11,5],[11,7],[7,7],[7,9],[3,9],[3,6],[5,6],[5,4],[6,4]]),'light');
 line('forms',x+6,y+3,x+8,y+3,'tip');line('forms',x+9,y+10,x+11,y+10,'light');
}
function forest(){
 groundQuiet();ellipse('shadow',1,25,30,5,'leaf');
 smallOak(8,1);smallOak(0,10);smallOak(15,10);
}
function boulder(x,y,w,h){
 const px=v=>Math.round(x+v*w/22),py=v=>Math.round(y+v*h/18);
 const P=pts=>pts.map(([a,b])=>[px(a),py(b)]);
 poly('forms',P([[0,9],[3,3],[10,0],[17,1],[22,6],[22,15],[16,18],[5,18],[0,14]]),'dark');
 poly('forms',P([[2,9],[5,4],[11,2],[16,3],[20,7],[20,14],[15,16],[5,16],[2,13]]),'stone');
 poly('forms',P([[2,9],[5,4],[11,2],[16,3],[18,8],[13,11],[4,11]]),'slate');
 poly('forms',P([[5,5],[11,3],[15,4],[16,7],[11,9],[4,9]]),'pale');
 line('forms',px(5),py(5),px(9),py(4),'cream');
 line('forms',px(12),py(16),px(16),py(16),'slate');
}
function rock(){
 groundQuiet();ellipse('shadow',2,25,29,4,'leaf');
 boulder(6,7,13,12);boulder(14,13,16,15);boulder(2,18,12,10);
}
function mountain(){
 groundQuiet();ellipse('shadow',1,25,30,5,'leaf');
 poly('forms',[[1,26],[5,19],[10,7],[14,14],[19,3],[23,11],[30,27],[26,29],[5,29]],'dark');
 poly('forms',[[3,26],[7,17],[10,9],[15,19],[19,5],[22,13],[28,26],[23,27],[6,27]],'stone');
 poly('forms',[[3,26],[10,9],[11,17],[9,21],[12,26]],'slate');
 poly('forms',[[12,27],[19,5],[20,16],[18,22],[22,27]],'slate');
 poly('detail',[[7,17],[10,10],[12,16],[11,17],[10,15],[9,18]],'pale');
 poly('detail',[[15,16],[19,6],[22,14],[20,13],[19,15],[18,12],[16,17]],'pale');
 poly('detail',[[17,11],[19,6],[20,10],[19,11],[18,10]],'cream');
 line('detail',7,23,9,20,'pale');line('detail',15,24,17,20,'pale');line('detail',23,23,25,26,'dark');
}
function pathTile(kind){
 grass(0);
 // Walkable shoulders meet on x=8..23 / y=8..23 on every connected border.
 const regions={v:[[8,0,16,32]],h:[[0,8,32,16]],ne:[[8,0,16,24],[8,8,24,16]],cross:[[8,0,16,32],[0,8,32,16]]}[kind];
 for(const r of regions)rect('forms',...r,'earth');
 const core={v:[[9,0,14,32]],h:[[0,9,32,14]],ne:[[9,0,14,23],[9,9,23,14]],cross:[[9,0,14,32],[0,9,32,14]]}[kind];
 for(const r of core)rect('forms',...r,'sand');
 // Single-pixel soft shoulders are deliberately asymmetric under the northwest light.
 if(kind==='v'){line('detail',9,0,9,31,'gold');line('detail',22,0,22,31,'earth');line('detail',14,8,16,8,'gold');line('detail',17,24,19,24,'earth');}
 if(kind==='h'){line('detail',0,9,31,9,'gold');line('detail',0,22,31,22,'earth');line('detail',7,14,10,14,'gold');line('detail',23,18,25,18,'earth');}
 if(kind==='ne'){line('detail',9,0,9,22,'gold');line('detail',22,0,22,8,'earth');line('detail',23,9,31,9,'gold');line('detail',10,22,31,22,'earth');line('detail',13,14,16,14,'gold');line('detail',26,18,28,18,'earth');}
 if(kind==='cross'){line('detail',9,0,9,8,'gold');line('detail',22,0,22,8,'earth');line('detail',0,9,8,9,'gold');line('detail',23,9,31,9,'gold');line('detail',0,22,8,22,'earth');line('detail',23,22,31,22,'earth');line('detail',9,23,9,31,'gold');line('detail',22,23,22,31,'earth');line('detail',13,13,15,13,'gold');line('detail',17,21,20,21,'earth');}
}
function cottage(){
 groundQuiet();ellipse('shadow',3,26,27,5,'leaf');
 rect('forms',6,12,21,16,'wood');rect('forms',7,13,18,13,'sand');rect('forms',8,14,16,10,'cream');rect('forms',24,16,2,10,'earth');
 rect('forms',7,24,18,2,'earth');rect('forms',14,20,6,8,'wood');rect('forms',15,21,4,7,'dark');line('detail',15,21,15,26,'earth');pixel('detail',18,24,'gold');
 rect('forms',9,19,3,3,'wood');rect('forms',9,19,2,2,'water');pixel('detail',9,19,'wave');
 rect('forms',21,19,3,3,'wood');rect('forms',21,19,2,2,'water');pixel('detail',21,19,'wave');
 rect('forms',22,4,4,8,'wood');rect('forms',22,4,3,6,'slate');line('detail',22,4,25,4,'pale');
 poly('forms',[[7,5],[25,5],[29,15],[29,18],[3,18],[3,15]],'wood');
 poly('forms',[[8,6],[24,6],[27,15],[5,15]],'earth');
 poly('forms',[[8,6],[23,6],[26,13],[6,13]],'sand');
 line('detail',9,6,22,6,'gold');line('detail',8,8,23,8,'gold');line('detail',7,11,24,11,'gold');
 line('detail',5,15,27,15,'gold');line('detail',4,17,28,17,'dark');
 for(const [x,y] of [[10,9],[16,9],[21,12],[8,13],[14,14],[23,7]])pixel('detail',x,y,'earth');
 line('detail',13,28,21,28,'gold');
}
function castle(){
 groundQuiet();ellipse('shadow',1,27,30,4,'leaf');
 // Back keep, central court, and two crenellated foreground towers.
 rect('forms',10,5,12,18,'dark');rect('forms',11,6,10,15,'slate');rect('forms',11,8,8,12,'pale');
 for(const x of [10,14,18])rect('forms',x,3,3,5,'stone');
 for(const x of [10,14,18])line('detail',x,3,x+2,3,'pale');
 rect('forms',14,10,3,5,'dark');line('detail',14,10,14,12,'stone');
 rect('forms',5,16,22,13,'dark');rect('forms',6,17,19,10,'slate');rect('forms',7,17,17,6,'pale');
 for(const x of [6,10,14,18,22])rect('forms',x,14,3,4,'slate');
 for(const x of [6,10,14,18,22])line('detail',x,14,x+2,14,'cream');
 for(const x of [2,23]){
  rect('forms',x,10,8,19,'dark');rect('forms',x+1,10,5,16,'slate');rect('forms',x+1,11,4,13,'pale');
  rect('forms',x,8,2,4,'stone');rect('forms',x+3,8,2,4,'stone');rect('forms',x+6,8,2,4,'stone');
  line('detail',x,8,x+1,8,'cream');line('detail',x+3,8,x+4,8,'cream');line('detail',x+6,8,x+7,8,'cream');
  rect('forms',x+3,15,2,4,'dark');line('detail',x+1,23,x+4,23,'slate');line('detail',x+1,27,x+6,27,'stone');
 }
 rect('forms',13,23,7,6,'ink');rect('forms',14,21,5,8,'ink');rect('forms',15,20,3,1,'ink');
 line('detail',14,24,14,28,'wood');line('detail',16,23,16,28,'wood');line('detail',18,24,18,28,'wood');line('detail',14,24,18,24,'wood');
 line('detail',11,29,21,29,'sand');
}
function cave(){
 groundQuiet();ellipse('shadow',2,26,28,4,'leaf');
 poly('forms',[[2,28],[2,23],[5,18],[7,11],[12,7],[20,7],[26,12],[28,19],[30,27],[27,29],[6,29]],'dark');
 poly('forms',[[4,26],[7,17],[9,12],[13,9],[19,9],[24,13],[26,21],[28,27],[5,27]],'stone');
 poly('forms',[[6,23],[9,15],[11,11],[17,9],[18,12],[14,15],[13,21],[11,25]],'slate');
 poly('detail',[[9,15],[11,11],[15,10],[13,13],[13,17],[11,19]],'pale');
 poly('forms',[[9,28],[9,21],[11,18],[13,16],[18,15],[22,18],[24,22],[24,28]],'ink');
 poly('forms',[[10,28],[11,23],[13,20],[19,20],[22,24],[23,28]],'dark');
 poly('forms',[[11,29],[12,27],[22,27],[24,30],[24,32],[9,32]],'earth');
 poly('detail',[[12,29],[14,27],[21,27],[22,30],[23,32],[10,32]],'sand');
 line('detail',14,30,18,30,'gold');line('detail',20,12,23,15,'slate');line('detail',25,22,26,25,'slate');
}
function bridge(){
 water();
 // Water ripples stay beneath the bridge so they never cross the wooden deck.
 for(const c of cmds)if(c.layerId==='detail')c.layerId='ground';
 rect('shadow',0,24,32,3,'stone');
 rect('forms',0,8,32,17,'wood');rect('forms',0,10,32,12,'earth');
 for(let x=0;x<32;x+=4){rect('forms',x,10,3,12,'sand');line('detail',x,10,x,21,'gold');line('detail',x+2,12,x+2,15,'earth');}
 line('forms',0,8,31,8,'dark');line('forms',0,9,31,9,'gold');line('forms',0,22,31,22,'dark');line('forms',0,23,31,23,'sand');line('forms',0,24,31,24,'wood');
 for(const x of [3,15,27]){rect('detail',x,6,3,5,'wood');rect('detail',x,6,2,3,'gold');rect('detail',x,22,3,5,'wood');rect('detail',x,22,2,3,'sand');}
}
const builders=[['grass_a',()=>grass(0)],['grass_b',()=>grass(1)],['dirt',dirt],['water',water],['tree',tree],['forest',forest],['rock',rock],['mountain',mountain],['path_vertical',()=>pathTile('v')],['path_horizontal',()=>pathTile('h')],['path_corner_ne',()=>pathTile('ne')],['path_cross',()=>pathTile('cross')],['cottage',cottage],['castle',castle],['cave',cave],['bridge_horizontal',bridge]];
function job(id,width,height,commands){
 const all=layers.map(([id,name])=>({type:'layer.add',id,name})).concat(commands);
 const batches=[];
 for(let i=0;i<all.length;i+=700)batches.push({batchId:id+'-draw-'+batches.length,expectedRevision:batches.length,commands:all.slice(i,i+700)});
 return {schemaVersion:'paint-job/1',jobId:'dq1-'+id+'-v001',idempotencyKey:'dq1-'+id+'-v001',rendererProfile:'pixel-v0.1',source:{kind:'blank',documentId:'dq1-'+id+'-v001',width,height,mode:'pixel',background:'transparent',colorSpace:'srgb'},batches,output:{assetId:id,revisionId:'v001',publishMode:'pull_request',reviewStatus:'candidate'},checks:{width,height,requireTransparency:false,maxOpaqueColors:16}};
}
const entries=[];const atlas=[];
for(let i=0;i<builders.length;i++){
 const [id,build]=builders[i];cmds=[];build();
 const j=job(id,32,32,cmds);fs.writeFileSync(path.join(OUT,'jobs',id+'.job.json'),JSON.stringify(j,null,2));
 entries.push({id,index:i,x:(i%4)*32,y:Math.floor(i/4)*32,width:32,height:32,commands:cmds.length});
 for(const cmd of cmds){const c=structuredClone(cmd);c.x+=(i%4)*32;c.y+=Math.floor(i/4)*32;if('x2'in c)c.x2+=(i%4)*32;if('y2'in c)c.y2+=Math.floor(i/4)*32;atlas.push(c);}
}
fs.writeFileSync(path.join(OUT,'jobs','atlas.job.json'),JSON.stringify(job('atlas',128,128,atlas),null,2));
fs.writeFileSync(path.join(OUT,'tileset.json'),JSON.stringify({tileWidth:32,tileHeight:32,columns:4,rows:4,palette:Object.values(C),sourceRepository:'https://github.com/TomTomYoung/AIPaint',sourceCommit:'489da171e1eff45092831c32ad9e4740cb84d029',renderer:'AIPaint Pixel Core 0.1.0, browser paintAgent',tiles:entries},null,2));
console.log(JSON.stringify({tiles:entries,totalCommands:atlas.length,output:OUT},null,2));
