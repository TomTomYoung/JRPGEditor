// The four silhouettes are drawn on the same pixel grid as their landscape.
export function paintEncounter(canvas,shape,terrain='grass',dungeon=false){
  const c=canvas.getContext('2d'),w=160,h=90;
  canvas.width=w;canvas.height=h;
  const rect=(x,y,dx,dy,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),dx,dy)};
  const oval=(x,y,a,b,col)=>{
    for(let j=-b;j<=b;j++){
      const span=Math.floor(a*Math.sqrt(1-j*j/(b*b)));
      rect(x-span,y+j,span*2+1,1,col);
    }
  };
  const swamp=terrain==='swamp';
  const colors=dungeon?['#101422','#222439','#31354f','#424159','#504854','#65585d','#84746c']:
    swamp?['#293450','#524565','#845776','#c88273','#ffd691','#775276','#684670']:
    ['#163555','#275378','#4780a1','#75acbe','#f1d68e','#39726b','#629171'];
  for(let i=0;i<5;i++)rect(0,16*i,w,16,colors[i]);
  if(!dungeon)oval(119,38,13,13,'#ffe7a9');
  for(let i=0;i<160;i++){
    const ridge=47+Math.sin(i*.085)*6+Math.cos(i*.15)*4;
    rect(i,ridge,1,40,colors[5]);
    rect(i,59+Math.sin(i*.135)*3,1,31,colors[6]);
  }
  for(let j=0;j<2;j++)for(let i=0;i<6;i++){
    const x=j?159-7*i:7*i,y=18+((i*13+j*7)%26);
    if(dungeon){
      rect(x,0,9,78,colors[0]);rect(x+1,0,6,73,colors[1]);
      rect(x+2,0,2,70-i*4,colors[2]);rect(x,70-i*2,7,5,colors[3]);
    }else{
      rect(x-1,y,3,66-y,colors[0]);
      for(let a=0;a<4;a++)for(let b=0;b<13;b++){
        rect(x-b/2,y+a*7+b,1+b,1,a%2?colors[1]:colors[0]);
      }
    }
  }
  for(let i=0;i<50;i++){
    rect((i*37)%160,67+(i*13)%23,2+(i%5),1,i%2?colors[5]:colors[3]);
  }
  oval(80,73,33,4,'#142238');oval(80,72,26,3,'#0e1926');
  const ink='#17172a',amber='#ffbd68',ivory='#ffeed4';
  const both=fn=>{for(const sign of [-1,1]){
    c.save();c.translate(80,0);c.scale(sign,1);fn();c.restore();
  }};
  if(shape==='wing'){
    both(()=>{
      for(let x=4;x<=53;x++){
        const top=Math.round(32-Math.sin(x/23)*20+(x>39?(x-39)*1.55:0));
        const bottom=Math.round(51-Math.abs(Math.sin(x/7))*9);
        rect(x,top,1,bottom-top,ink);rect(x,top+2,1,Math.max(0,bottom-top-5),'#6c4f9f');
        rect(x,top+2,1,3,'#d786bb');
        if(x%14===6)rect(x,top+4,2,Math.max(0,bottom-top-6),'#3f3b6c');
      }
      rect(10,17,6,17,ink);rect(11,19,3,11,'#ed9abd');
    });
    oval(80,42,14,17,ink);oval(80,40,12,14,'#514578');oval(80,48,6,7,'#a272ae');
    both(()=>{rect(3,37,7,4,amber);rect(6,37,2,3,ink);rect(2,44,2,5,ivory)});
  }else if(shape==='wisp'){
    for(let i=0;i<15;i++)oval(80+Math.floor(38*Math.cos(i*2.34)),46+Math.floor(27*Math.sin(i*2.34)),i%3+1,i%3+1,i%2?'#f6ffcd':'#6bdcc8');
    for(let i=0;i<36;i++)oval(80+Math.sin(i/5)*5,48-i,Math.floor(20-i*.55),3,'#25688b');
    oval(80,46,21,18,'#439caa');oval(80,45,18,16,'#86e9d8');oval(80,48,15,12,'#34516d');
    both(()=>{rect(4,43,5,9,'#f9ffd3');rect(5,42,3,2,ivory);rect(2,57,3,1,'#65ccbe')});
  }else if(shape==='shell'){
    both(()=>{
      for(let i=0;i<3;i++){
        rect(16+i*6,48-i*3,12,6,ink);rect(25+i*6,47-i*3,4,20+i*2,ink);
        rect(26+i*6,47-i*3,2,10,'#7f9d62');
      }
    });
    oval(80,43,31,24,ink);oval(80,42,28,22,'#367066');
    for(let j=0;j<3;j++){
      oval(80,42-j*6,25-j*4,9,'#284f51');oval(80,40-j*6,24-j*4,8,j===2?'#acc96e':'#689b55');
    }
    oval(80,56,17,14,ink);oval(80,53,14,11,'#31474c');
    both(()=>{rect(4,51,8,4,amber);rect(11,62,7,8,ivory);rect(8,68,6,3,ivory)});
  }else{
    both(()=>{
      for(let i=0;i<16;i++){
        rect(22-i/2,11+i,2+i/2,4,ink);rect(23-i/2,13+i,1+i/3,3,ivory);
      }
      oval(23,57,12,15,ink);oval(23,55,10,13,'#825056');
      for(let i=0;i<3;i++)rect(19+i*5,67,3,5,ivory);
    });
    oval(80,43,29,24,ink);oval(80,42,26,21,'#733e48');
    both(()=>{
      for(let i=0;i<4;i++){
        rect(i*6,25+i*4,7,12,'#ac6352');rect(i*6,25+i*4,7,3,'#f49860');
      }
      rect(6,40,14,8,ink);rect(8,41,10,4,amber);rect(11,41,2,4,ink);
    });
    oval(80,54,14,9,'#cd7855');oval(80,52,7,4,ink);rect(65,56,31,6,ink);
    both(()=>{rect(8,56,4,9,ivory);rect(3,48,7,2,'#edaf6d')});
  }
}
