import { materials, idOf, portal } from './studio-world.mjs';
const grass='#9ec965',grass2='#93c05b',water='#308ebe',shallow='#51c0c6';
export const tileSize=24;
export function painter(c,m){
 const {width:W,height:H}=m.size,d=[-W,1,W,-1];
 const tiles=m.cells.map(cell=>materials[cell.terrain][3]);
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const rand=(seed)=>{let a=Math.sin(seed*71.473+3.23)*7241.134;return a-Math.floor(a)};
 function pine(x,y,z){
  const dark='#204c42',mid=z?'#2a7454':'#30775b',sun=z?'#65a756':'#75b45b';
  rect(x-5,y-2,13,3,'#35594366');rect(x-1,y-4,3,5,'#604831');
  for(let j=0;j<3;j++){
   let a=y-15+j*4,w=4+j;
   for(let h=0;h<6;h++){let k=Math.min(w,h+j);rect(x-k,a+h,2*k+1,1,dark);if(h<5)rect(x-k,a+h,k+Math.max(1,k-1),1,mid);if(h<4)rect(x-k,a+h,1+Math.floor(k/2),1,sun)}
   rect(x-1,a+2,2,2,'#57984e')
  }
 }
 function peak(x,y,w){
  for(let j=0;j<=w+2;j++){
   let k=Math.min(w,Math.floor(j*.95));rect(x-k,y+j,2*k+1,2,'#46454c');
   if(j>0&&j<w+2){rect(x-k+1,y+j,k,1,j<5?'#fff3d2':'#c29668');rect(x+1,y+j,k-1,1,j<4?'#b4c4c0':'#795b51');if(j>4)rect(x-k+2,y+j,2,1,'#edbe7e');if(j>6)rect(x-1,y+j,2,1,'#976b51')}
  }
 }
 function plank(){
  rect(0,4,24,17,'#49352c');rect(0,6,24,12,'#986036');
  for(let j=0;j<6;j++){rect(j*4,6,3,12,'#dfab69');rect(j*4,6,1,12,'#ffe193')}
  for(let y of [3,17]){rect(0,y,24,2,'#693820');rect(0,y,24,1,'#dea357');for(let x of [1,18]){rect(x,y-2,5,6,'#55332a');rect(x+1,y-1,3,2,'#ffd987')}}
 }
 function gate(){
  rect(2,6,20,13,'#333846');rect(5,8,14,10,'#72432e');
  for(let x of [3,17]){rect(x,5,4,13,'#b7b3a1');rect(x,6,2,10,'#ffefc8');rect(x-1,16,6,3,'#5b5e63')}
  for(let x=8;x<17;x+=3)rect(x,8,1,10,'#eeb45e');
  rect(1,3,22,5,'#6e3027');rect(2,3,20,2,'#e26238');rect(4,1,16,2,'#f1a451');rect(10,6,5,5,'#633f25');rect(11,7,3,3,'#ffe275')
 }
 function base(t,i,solo=false){
  let x=i%W,y=i/W|0,near=(k)=>solo?t:((k===1&&x===W-1)||(k===3&&x===0))?t:tiles[i+d[k]]||t;
  const wet=u=>u==='w'||u==='b'||u==='k'||u==='s';
  const isWet=wet(t),marsh=t==='s',green=rand(i)<.28?grass2:grass;
  rect(0,0,24,24,isWet?(marsh?'#6f608c':water):green);
  if(isWet){
   for(let j=0;j<4;j++){
    if(wet(near(j))&&((near(j)==='s')===marsh))continue;
    c.save();c.translate(12,12);c.rotate(j*Math.PI/2);c.translate(-12,-12);
    for(let k=0;k<24;k+=3){let n=Math.floor(rand(i+k*7)*2);rect(k,0,3,6+n,marsh?'#897799':shallow);rect(k,0,3,4+n,marsh?'#be98ac':'#b5ece0');rect(k,0,3,3+n,'#956834');rect(k,0,3,1+n,'#dab463');rect(k,0,3,n,grass)}
    c.restore()
   }
   for(let k=0;k<6;k++){let a=4+Math.floor(rand(i*46+k)*15),b=4+Math.floor(rand(i*34+k)*15);rect(a,b,2+k%3,1,marsh?'#c1a4c3':k%2?'#85dcd9':'#286f9a');if(k===2)rect(a-1,b-1,2,1,'#e3efcd')}
   if(t==='b'||t==='k')plank();if(t==='k')gate();
  }else{
   for(let a=0;a<12;a++){let u=1+Math.floor(rand(i*127+a)*20),v=2+Math.floor(rand(i*371+a)*20);rect(u,v,2,1,a%2?'#5b9c4b':'#bbdb68');if(a%3===0)rect(u+2,v-1,1,1,'#63a34e');if(a===2&&i%4===3)rect(u,v-1,2,2,'#fff0a0')}
   if(t==='m'){peak(8,1+i%3,8);peak(14+i%2,7,9);rect(3,18,5,2,'#85a54d')}
   if(t==='f'){pine(7,15,i%2);pine(17,17,(i+1)%2);pine(11,23,i%3)}
   if(t==='g'&&!solo&&idOf(m)==='town'&&W===23&&H===15&&((x>=2&&x<=4&&y===10)||(x>=3&&x<=4&&y===11))){
    rect(1,1,22,22,'#99603b');for(let j=2;j<22;j+=4){rect(2,j,20,3,'#d4933d');rect(2,j,19,1,'#fadb71');for(let t=3;t<21;t+=4)rect(t,j-1,1,2,'#ffe688')}
    if(y===10){rect(0,0,24,2,'#8c5836');rect(0,0,24,1,'#ffdb92');for(let j=1;j<24;j+=8)rect(j,-1,2,4,'#935832')}
   }
   if(t==='p'){
    for(let j=0;j<4;j++)if(['p','k','b','t','v','a'].includes(near(j))||solo&&j%2){
     c.save();c.translate(12,12);c.rotate(j*Math.PI/2);c.translate(-12,-12);
     rect(5,0,14,13,'#ba924e');rect(6,0,12,13,'#eac37a');rect(7,1,1,6,'#ffe29b');c.restore()
    }
    rect(6,6,12,12,'#ebc880');for(let j=0;j<5;j++)rect(7+Math.floor(rand(i+j)*9),7+Math.floor(rand(i*6+j)*10),2,1,j%2?'#c69a59':'#fee49b')
   }
  }
 }
 function cottage(x,y){
  rect(x-1,y+2,16,12,'#573c31');rect(x,y+3,14,10,'#f4dfac');rect(x+5,y+6,4,7,'#5e3930');rect(x+1,y+6,3,3,'#3a5659');rect(x+10,y+6,3,3,'#3a5659');
  for(let j=0;j<6;j++){rect(x+3-j,y-2+j,8+j*2,2,'#742e25');rect(x+4-j,y-2+j,6+j*2,1,j%2?'#ed7840':'#d3502c')}
 }
 function town(){
  rect(-6,9,36,15,'#69813e');rect(-4,9,32,13,'#e6c078');
  cottage(4,-6);cottage(-7,6);cottage(14,6);rect(10,11,3,2,'#fff2a1')
 }
 function fort(){
  rect(-4,1,32,20,'#39434e');rect(-2,4,28,15,'#c4c6ba');rect(7,11,10,10,'#31323c');rect(9,9,6,3,'#31323c');
  for(let x of [-5,6,18]){
   let y=x===6?-10:-4;
   rect(x,y,11,18,'#37485a');rect(x+1,y+1,9,15,'#dae1d6');rect(x+7,y+1,3,15,'#919fab');rect(x+4,y+6,2,5,'#30404e');
   for(let k=0;k<3;k++)rect(x+k*4,y-2,3,4,'#eae8d2')
  }
  rect(11,-22,1,11,'#423738');rect(12,-22,10,6,'#db4d31');rect(12,-22,8,2,'#fd955f')
 }
 function stone(i,wall){
   const dark=m.metadata.type==='dungeon';
   rect(0,0,24,24,wall?(dark?'#252a3b':'#575b67'):(dark?'#4b5059':'#96856a'));
   const bh=wall?8:12;
   for(let y=0;y<24;y+=bh){
     for(let x=(y/bh)%2?-6:0;x<24;x+=12){
       const bright=rand(i*31+x+y*23)>.55;
       const color=wall?(dark?(bright?'#42495f':'#383d51'):(bright?'#8e959c':'#7e838d')):(bright?'#797675':'#706e70');
       rect(x,y,11,bh-1,color);rect(x,y,11,1,'#f8e9b72e');rect(x+1,y+bh-3,9,2,'#1514222e');
     }
   }
   if(wall&&tiles[i+W]!=='z')rect(0,19,24,5,'#161b306e');
 }
 function ground(i,t=tiles[i],solo=false){
   c.save();c.beginPath();c.rect(0,0,24,24);c.clip();
   if(t==='z'||(t==='p'&&m.metadata.type==='dungeon'))stone(i,t==='z');
   else if(t==='d'){
     rect(0,0,24,24,'#ecc07d');
     for(let j=0;j<4;j++){const x=Math.floor(rand(i+j)*17);rect(x,j*6+2,5,1,'#cd905c');rect(x+3,j*6+1,5,1,'#ffe09d')}
   }else {
     base(t,i,solo);
     if(t==='t'||t==='c'){c.save();c.translate(4,7);c.scale(.65,.65);t==='t'?town():fort();c.restore()}
     if(t==='v'){peak(12,0,11);rect(7,11,11,10,'#352e35');rect(9,9,7,11,'#191d2e');rect(8,13,9,8,'#191d2e');rect(6,20,14,2,'#946944')}
     if(t==='a'){rect(1,1,22,22,'#303449');for(let j=0;j<5;j++){rect(3+j,3+j*4,17-j*2,3,'#d8c2a2');rect(3+j,5+j*4,17-j*2,1,'#8f7b72')}}
     if(t==='r'){rect(0,0,24,24,'#884f86');for(let j=0;j<24;j+=4)rect(j,0,2,24,'#edaadb')}
   }
   c.restore();
 }
 function event(i,s,sprite){
   const cell=m.cells[i],e=cell.event;if(!e)return;
   const k=JSON.stringify([idOf(m),i]);
   if(e.type==='door'){gate();return}
   if(e.type==='chest'){
     const open=s?.opened.includes(k);
     rect(2,6,20,15,'#532f2d');rect(3,7,18,12,'#c75838');rect(3,12,18,2,'#ffdc76');
     for(const x of [4,17])rect(x,7,2,12,'#ffd96a');
     if(open)rect(3,6,18,7,'#3a2a2b');else rect(10,11,4,5,'#fff091');
     return;
   }
   if(e.type==='npc'&&sprite?.naturalWidth){c.drawImage(sprite,0,0,32,32,-2,-6,28,28);return}
   if(e.type==='boss'&&s?.won.includes(k))return;
   if(portal(e)&&['town','stairs','cave','castle'].includes(cell.terrain))return;
   const color=e.type==='boss'?'#ab372a':portal(e)?'#2c4881':'#744225';
   rect(2,4,20,17,'#23253b');rect(3,5,18,15,color);
   c.fillStyle='#fff1b9';c.font='bold 13px sans-serif';c.textAlign='center';
   c.fillText(({sign:'札',inn:'宿',shop:'店',healer:'癒',boss:'敵',quest_flag:'旗',npc:'人'})[e.type]||'↗',12,17);
 }
 return {ground,event};
}
export function hero(c,s,sprite){
 c.save();c.imageSmoothingEnabled=false;
 if(sprite?.naturalWidth){
   const frame=({S:0,W:2,E:4,N:6})[s.dir]+s.steps%2;
   c.drawImage(sprite,(frame%4)*32,Math.floor(frame/4)*32,32,32,-4,-8,32,32);
 }else{
   c.fillStyle='#1b2d3b';c.fillRect(4,2,16,20);c.fillStyle='#f9db98';c.fillRect(6,5,12,7);
   c.fillStyle='#7ac3f3';c.fillRect(6,13,12,7);
 }
 c.restore();
}
