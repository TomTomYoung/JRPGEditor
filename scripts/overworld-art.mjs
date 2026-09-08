/** Original 16px overworld artwork. All marks become AIPaint commands, not Canvas calls. */
export const ART_VERSION = 'overworld-r001';
export const AIPAINT_COMMIT = '8d72e54f6c3a794084167faaa7cefdd936597949';
export const AIPAINT_CORE_BLOB = 'fa403774d1da0500d4c5af4927c465f242f65e12';
export const P = Object.freeze({
  grass:'#587C43', grassDark:'#4D703B', grassLight:'#71944F', grassPale:'#8BA563',
  ink:'#283C39', pineDark:'#264E3D', pine:'#346849', pineLight:'#50854F', pineTip:'#85A25A',
  water:'#30618B', waterDark:'#28527A', wave:'#4183A5', foam:'#8DC3BD',
  sand:'#C4A36A', sandDark:'#A78A5B', sandLight:'#E0C489',
  rockDark:'#454F54', rock:'#67716E', rockLight:'#949D8C', snow:'#D2D9BA',
  woodDark:'#593F31', wood:'#986B42', woodLight:'#C89B61',
  roofDark:'#743F39', roof:'#AD624A', roofLight:'#D98C61',
  plaster:'#D2BD8A', plasterDark:'#A98F69', gold:'#E9BF69',
  mud:'#4B5C4B', mudLight:'#697951', pool:'#3C5555',
  violetDark:'#3C405C', violet:'#725E8D', violetLight:'#B39AB6',
});
const hex = color => `${P[color] ?? color}FF`;
function drawing() {
  const layers = []; let active;
  const d = {
    layer(id, background) { active={id,name:id,pixels:new Map(),background}; layers.push(active); return d; },
    dot(x,y,color) { if (x>=0&&x<16&&y>=0&&y<16) active.pixels.set(y*16+x,{x,y,color:hex(color)}); return d; },
    rect(x,y,w,h,color) { for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)d.dot(i,j,color); return d; },
    sprite(x,y,rows,colors) { rows.forEach((row,j)=>[...row].forEach((v,i)=>{if(v!=='.')d.dot(x+i,y+j,colors[v]);}));return d; },
    commands() { return layers.flatMap(l=>[
      {type:'layer.add',id:l.id,name:l.name},
      ...(l.background?[{type:'shape.rect',layerId:l.id,x:0,y:0,width:16,height:16,fill:hex(l.background)}]:[]),
      ...(l.pixels.size?[{type:'pixel.setMany',layerId:l.id,pixels:[...l.pixels.values()]}]:[])
    ]); }
  }; return d;
}
function grass(d,variant=0) {
  d.layer('ground','grass').layer('grass-marks');
  const sprigs=[[[3,3],[10,10],[2,12]],[[8,3],[3,9],[11,12]],[[11,5],[5,11],[3,2]]][variant%3];
  for(const [x,y] of sprigs) d.dot(x,y,'grassLight').dot(x+1,y+1,'grassDark').dot(x+2,y,'grassLight');
  if(variant===2) d.dot(9,8,'grassPale').dot(9,9,'grassLight');
  return d;
}
function tree(d,x,y,type=0) {
  const rows=type===2?[
    '...LL....','..LTTD...','.LTTTTD..','LTTTTTDD.','LTTTTTDD.','.TTTTDDD.','..TTDDD..','...WW....','...WW....'
  ]:[
    '....L....','...LLD...','...TTD...','..LTTDD..','.LTTTTDD.','...TTD...','..LTTDD..','.LTTTTDD.','LTTTTTDDD','..TTDDD..','...WW....','...WW....'
  ];
  d.sprite(x,y,rows,{L:type===1?'pineTip':'pineLight',T:'pine',D:'pineDark',W:'woodDark'});
}
function forest(variant) {
  const d=grass(drawing(),0).layer('trees');
  if(variant===2){tree(d,1,0,2);tree(d,7,5,2);tree(d,-2,7,2);}
  else {tree(d,7,-1,variant);tree(d,-2,1,variant);tree(d,3,4,variant);}
  return d;
}
function desert(variant) {
  const d=drawing().layer('ground','sand').layer('dunes');
  const bands=[[[2,5],[8,11]],[[7,4],[1,11]],[[1,3],[9,9],[3,12]]][variant];
  for(const [x,y] of bands) {
    d.rect(x,y,4,1,'sandLight').rect(x-1,y+1,3,1,'sandDark').dot(x+4,y-1,'sandLight');
  }
  d.dot(12,13,'sandDark').dot(4,8,'sandLight');
  return d;
}
function peak(d,cx,top,base,half,snow=false) {
  for(let y=top;y<=base;y++){
    const w=Math.round((y-top)/(base-top)*half);
    for(let x=cx-w;x<=cx+w;x++){
      let c=x<cx?'rockLight':x===cx?'rock':'rockDark';
      if(x===cx-w)c='rock';
      if(snow&&y<top+3)c=x<=cx?'snow':'rockLight';
      d.dot(x,y,c);
    }
  }
  d.rect(cx-half,base+1,half*2+1,1,'ink');
  d.dot(cx+2,base-2,'rock').dot(cx-2,base-1,'rock');
}
function mountain(variant) {
  const d=grass(drawing()).layer('peaks');
  if(variant===1){peak(d,4,4,12,4);peak(d,10,1,13,5,true);}
  else if(variant===2){peak(d,5,2,12,4);peak(d,11,5,13,4);}
  else if(variant===3){peak(d,7,1,13,6,true);d.dot(6,7,'snow').dot(8,6,'rockLight');}
  else {peak(d,11,5,12,3);peak(d,6,2,13,5);}
  return d;
}
function water(d,frame=0) {
  d.layer('water','water').layer('ripples');
  for(const [x,y] of [[2,3],[6,8],[3,12]]) {
    const offset=[0,1,0,-1][frame];
    d.rect(x+offset,y,3,1,'wave').dot(x+offset-1,y+1,'waterDark');
    if(frame===1||frame===2)d.dot(x+offset+3,y,'wave');
  }
  return d;
}
function swamp(frame=0){
  const d=drawing().layer('ground','mud').layer('pools');
  d.sprite(0,0,[
    '................','................','...ppppp........','..ppPPppp.......',
    '...ppppp....pp..','...........pPpp.','................','.....pppppp.....',
    '....ppPPpppp....','.....pppppp.....','................','..pppp..........',
    '.ppPppp.........','..pppp..........','................','................'
  ],{p:'pool',P:'waterDark'});
  d.layer('reeds');
  for(const[x,y]of [[3,5],[12,10],[8,13]])d.dot(x,y,'mudLight').dot(x,y-1,'grassLight').dot(x+2,y-1,'grassLight').dot(x+1,y,'grassDark');
  d.dot(5+frame,3,'mudLight').dot(7-frame,8,'mudLight');return d;
}
function bridge(vertical){
  const d=water(drawing()).layer('bridge');
  const dot=(x,y,c)=>vertical?d.dot(y,x,c):d.dot(x,y,c);
  for(let x=0;x<16;x++)for(let y=2;y<14;y++) {
    const c=y===2||y===13?'woodDark':y===3||y===11?'woodLight':y===12?'woodDark':x%4===0?'woodDark':x%4===1?'woodLight':'wood';
    dot(x,y,c);
  }
  for(const x of [1,5,9,13])for(const y of [1,2,12,13])dot(x,y,y===1||y===12?'woodLight':'wood');
  return d;
}
function landmark(type){
  const d=grass(drawing()).layer('building');
  const colors={o:'ink',a:'plaster',b:'plasterDark',r:'roof',R:'roofLight',d:'roofDark',
    s:'rock',S:'rockLight',l:'snow',w:'woodDark',g:'gold',p:'sand'};
  const patterns={
    town_entrance:[
      '................','................','....dd..........','...dRRd...dd....',
      '..dRRRRd.dRRd...','.drrrrrrdrrrrd..','.ooooooooooooo..','..aabab..abab...',
      '..aowab..aowb...','..aowab..aowb...','..bbbbb..bbbb...', '...pppppppp.....',
      '.....pppp.......','......pp........','......pp........','................'
    ],
    castle_entrance:[
      '...w......w.....','...wrr....wrr...','.l.l..ll..l.l...', '.SSS..SS..SSS...',
      '.Sso..SS..osS...', '.SsoSSSSSSosS...', '.SSSSSSSSSSSS...', '.SsSSsSSsSSsS...',
      '.SSSSSooSSSSS...', '.SsoSoowoSosS...', '.SSSSowwoSSSS...', '.SsSSowwoSSsS...',
      '.ooooowwooooo...', '.....pppp.......','.....pppp.......','................'
    ],
    cave_entrance:[
      '................','.......ss.......','.....sSSSs......','....sSSSSss.....',
      '...sSSSSssss....','..sSSSSsssss....','..sSSoooossss...', '.sSSoooooossss..',
      '.sSoooooooooss..','.sSoooooooooss..','.sSoooooooooss..','.ssoooooooooss..',
      '..sswwppwwss....','....pppppp......','.....pppp.......','................'
    ]
  };
  d.sprite(0,0,patterns[type],colors);return d;
}
function barrier(){
  const d=drawing().layer('ground','violetDark').layer('runes');
  for(let i=0;i<16;i++){
    d.dot(i,(i+4)%16,'violet').dot(i,(19-i)%16,'violet');
    if(i%2===0)d.dot(i,i,'violetLight');
  }
  d.rect(6,6,4,4,'violetLight').rect(7,7,2,2,'snow');return d;
}
function shoreline(mask,frame){
  const d=water(drawing(),frame).layer('shore');
  // Cardinal-only coastline. Exposed edges have grass, a bank, then shallow water.
  // Diagonal inner corners require a future 8-neighbor set; do not infer diagonals.
  const distances=(x,y)=>[(mask&1)?99:y,(mask&2)?99:15-x,(mask&4)?99:15-y,(mask&8)?99:x];
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    const q=distances(x,y),v=Math.min(...q);
    if(v===0)d.dot(x,y,'grass');
    else if(v===1)d.dot(x,y,'grassLight');
    else if(v===2)d.dot(x,y,'sand');
    else if(v===3)d.dot(x,y,'foam');
    else if(v===4)d.dot(x,y,'wave');
  }
  return d;
}
export const MINIMUM_NAMES=['grass','forest','desert','mountain','water','swamp','bridge_horizontal','bridge_vertical','town_entrance','castle_entrance','cave_entrance','barrier'];
export function makeArt(){
  const tiles=[];
  const add=(id,name,ja,terrain,art,group='terrain')=>tiles.push({id,name,ja,terrain,group,commands:art.commands()});
  add(0,'grass','草原','grass',grass(drawing()));
  add(1,'forest','針葉樹の森','forest',forest(0));
  add(2,'desert','砂漠','desert',desert(0));
  add(3,'mountain','岩山','mountain',mountain(0));
  add(4,'water','水面 0','water',water(drawing()));
  add(5,'swamp','沼 0','swamp',swamp(0));
  add(6,'bridge_horizontal','横橋','bridge',bridge(false),'structure');
  add(7,'bridge_vertical','縦橋','bridge',bridge(true),'structure');
  for(const [id,name,ja,t] of [[8,'town_entrance','町の入口','town'],[9,'castle_entrance','城の入口','castle'],[10,'cave_entrance','洞窟の入口','cave']])add(id,name,ja,t,landmark(name),'landmark');
  add(11,'barrier','結界','barrier',barrier());
  add(12,'grass_variant_01','草原 差分1','grass',grass(drawing(),1));
  add(13,'grass_variant_02','草原 差分2','grass',grass(drawing(),2));
  add(14,'forest_variant_01','明るい森','forest',forest(1));
  add(15,'forest_variant_02','広葉樹の森','forest',forest(2));
  add(16,'desert_variant_01','砂漠 差分1','desert',desert(1));
  add(17,'desert_variant_02','砂漠 差分2','desert',desert(2));
  for(let i=1;i<=3;i++)add(17+i,`mountain_variant_0${i}`,`山 差分${i}`,'mountain',mountain(i));
  for(let i=1;i<=3;i++)add(20+i,`water_frame_0${i}`,`水面 ${i}`,'water',water(drawing(),i),'animation');
  for(let i=1;i<=2;i++)add(23+i,`swamp_frame_0${i}`,`沼 ${i}`,'swamp',swamp(i),'animation');
  for(let m=0;m<15;m++)for(let f=0;f<4;f++)add(100+m*4+f,`shore_${String(m).padStart(2,'0')}_f${f}`,`水際 ${m} / ${f}`,'water',shoreline(m,f),'shoreline');
  return tiles;
}
export const waterFrames=mask=>mask===15?[4,21,22,23]:[0,1,2,3].map(f=>100+mask*4+f);
export function makeJob(tile){
  return {schemaVersion:'paint-job/1',jobId:`ow-${tile.name}-r001`,idempotencyKey:`ow-${tile.name}-r001`,rendererProfile:'pixel-v0.1',
    source:{kind:'blank',documentId:`ow-${tile.name}`,width:16,height:16,mode:'pixel',background:'transparent',colorSpace:'srgb'},
    batches:[{batchId:'draw-r001',expectedRevision:0,commands:tile.commands}],
    output:{assetId:tile.name,revisionId:'r001',publishMode:'pull_request',reviewStatus:'candidate'},
    checks:{width:16,height:16,requireTransparency:false,maxOpaqueColors:20}};
}
export function makeSample(){
  const width=30,height=20,cells=[];
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    let tile_id=[0,0,12,0,13][(x*7+y*11)%5];
    if((x-5)**2+(y-5)**2<22||(x-7)**2+(y-15)**2<14)tile_id=[1,14,15][(x+y)%3];
    if(y<2+(x%7===0?1:0)||x>27&&y<14)tile_id=[3,18,19,20][(x+2*y)%4];
    if(x>19&&y>12)tile_id=[2,16,17][(x+y)%3];
    if((x-22)**2+(y-7)**2<12)tile_id=5;
    const lake=(x-15)**2/27+(y-7)**2/17<1;
    const river=(x===15||x===16)&&y>=8;
    if(lake||river)tile_id=4;
    cells.push({x,y,tile_id});
  }
  const at=(x,y)=>cells[y*width+x];
  for(const c of cells)if(c.tile_id===4){
    let mask=0;for(const [dx,dy,bit] of [[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]]){
      const n=cells[(c.y+dy)*width+c.x+dx];
      if(c.x+dx>=0&&c.x+dx<width&&n&&(n.tile_id===4||n.tile_id>=100))mask|=bit;
    }c.tile_id=waterFrames(mask)[0];
  }
  at(8,10).tile_id=8;at(23,4).tile_id=9;at(6,2).tile_id=10;
  for(let x=8;x<=23;x++)if(x!==15&&x!==16)at(x,11).tile_id=2;
  at(15,11).tile_id=6;at(16,11).tile_id=6;
  at(24,8).tile_id=11;
  return {format:'dq1editor-tileset-preview',version:1,tileset_id:'overworld',width,height,cells,
    note:'Visual composition only; not a gameplay map. Terrain, events and passability are not applied.'};
}
