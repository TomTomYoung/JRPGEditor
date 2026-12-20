import {newMap,project,materials,setGround,putEvent,passItem,pair,indexAt,note} from './studio-world.mjs';

import {adventureCatalog} from './studio-adventure.mjs';

export function valley(){
 const W=23,H=15,A=9*W+3,B=9*W+19,G=4*W+11;
 const tiles=Array.from({length:W*H},(_,i)=>{
  const x=i%W,y=i/W|0,l=[9,9,10,11,11,11,10,10,11,11,11,10,9,7,6][y],r=[12,12,12,12,11,12,12,11,11,11,12,13,14,14,16][y];
  if(x>=l&&x<=r)return 'w';
  if((x-1)**2+(y-1)**2<11||(x-20)**2+(y-1)**2<9||x+y<6||x>20&&y<6||x<4&&y>12||x<2&&y>11||x>18&&y>12)return 'm';
  if((x-5)**2+(y-2)**2<7||(x-17)**2+(y-2)**2<6||(x-16)**2+(y-12)**2<6||(x-1)**2+(y-6)**2<6||(x-6)**2+(y-12)**2<6||(x-21)**2+(y-7)**2<5||x===8&&y===6||x===9&&y===7||x===13&&y===6)return 'f';
  if((x-15)**2+(y-7)**2<3)return 's';
  return 'g'
 });
 for(let x=5;x<=17;x++)tiles[4*W+x]='p';
 for(let y=4;y<=9;y++)for(let x of [5,17])tiles[y*W+x]='p';
 for(let x=3;x<=19;x++)if(x!==11)tiles[9*W+x]='p';
 tiles[G]='k';
 const field=newMap('valley','風待ちの谷','overworld'),town=newMap('town','風見の町','town'),cave=newMap('cave','潮鳴りの洞窟','dungeon');
 const p=project(field);
 p.title='風見の町と潮の鐘';p.maps.push(town,cave);p.entry='town';
 p.routes.push({map:'valley',i:A,goal:B,gate:true});
 field.gameplay.start_position={x:3,y:9,facing:'E'};
 town.gameplay.start_position={x:11,y:9,facing:'N'};
 cave.gameplay.start_position={x:3,y:11,facing:'E'};
 for(const [i,c] of field.cells.entries())setGround(c,Object.keys(materials).find(k=>materials[k][3]===tiles[i])||'bridge');
 setGround(field.cells[A],'town');setGround(field.cells[B],'cave');
 putEvent(p,field,G,{type:'door',requires_item:'magic_key'});
 field.gameplay.encounter_enabled=true;field.gameplay.default_encounter_rate=0;
 field.gameplay.encounter_tables={
   '森':{entries:[{monster_id:'wing',weight:3},{monster_id:'moss',weight:1}]},
   '沼':{entries:[{monster_id:'light',weight:1}]}
 };
 for(const c of field.cells){
   if(c.terrain==='forest'){c.encounter_zone='森';c.encounter_rate=64}
   if(c.terrain==='swamp'){c.encounter_zone='沼';c.encounter_rate=96}
 }
 for(const c of town.cells){
   const {x,y}=c;
   if([0,1,21,22].includes(x)||[0,1,14].includes(y))setGround(c,'forest');
   if([0,22].includes(x)||[0,14].includes(y))setGround(c,'wall');
   if((y===7&&x>1&&x<21)||(x===11&&y>=2&&y<14))setGround(c,'floor');
   if([4,8,14,18].includes(x)&&[4,10].includes(y)){setGround(c,'town');c.passable=false}
   if(y<6&&x>=10&&x<=12)setGround(c,'water');
   if(y===6&&[6,16].includes(x))setGround(c,'forest');
 }
 const person=indexAt(town,9,7);
 putEvent(p,town,person,{type:'npc',npc_id:'鐘守のミナ',facing:'S'},{
   text:'霧で船が帰れないの。東の洞窟にある潮の鐘を持ってきて。北の関所でこの通行証を見せてね。',give:passItem,need:'潮の鐘',reward:80,
   after:'聞こえる？　沖から船の鐘が返ってきたよ。おかえりなさい！'});
 putEvent(p,town,indexAt(town,14,5),{type:'npc',npc_id:'渡し守のトワ'},{
   text:'潮が引くと、川底の杭が頭を出すんだ。',tree:[
     {say:'どの話がいい？',answers:[
       {label:'橋の話',to:1,need:'',flag:'古い橋の噂'},
       {label:'鐘の話',to:2,need:'',flag:''},
       {label:'杭が残っている場所は？',to:3,need:'古い橋の噂',flag:''}]},
     {say:'町から東へ続く道が、川の手前で途切れているだろう。昔はそこにも橋があった。',answers:[{label:'ほかの話も聞く',to:0,need:'',flag:''}]},
     {say:'洞窟には宝箱が二つ。潮の鐘なら東の箱だよ。',answers:[]},
     {say:'川の両岸を見てごらん。道と道が向かい合っている、あそこだ。',answers:[]}
   ]});
 putEvent(p,town,indexAt(town,15,7),{type:'inn',price:4});
 putEvent(p,town,indexAt(town,4,7),{type:'shop',shop_id:'薬草屋'});
 putEvent(p,town,indexAt(town,11,12),{type:'sign',text_id:'道案内'},{text:'南へ出ると風待ちの谷。東の洞窟へは北の関所を通れ。'});
 for(const c of cave.cells){
   let {x,y}=c;
   const rock=x<2||x>20||y<2||y>12||(x===6&&y>4)||(x===11&&y<10)||(x===16&&y!==5)||(y===7&&x<5)||(y===8&&x>=18);
   setGround(c,rock?'wall':y===6&&x===9?'swamp':'floor');
 }
 setGround(cave.cells[W*11+3],'stairs');setGround(town.cells[13*W+11],'stairs');
 pair(p,field,A,town,13*W+11);pair(p,field,B,cave,11*W+3);
 putEvent(p,cave,3*W+19,{type:'chest',item_id:'潮の鐘',gold:12});
 putEvent(p,cave,3*W+3,{type:'chest',item_id:'薬草',gold:6},{gear:'jacket'});
 putEvent(p,cave,5*W+16,{type:'boss',battle_id:'岩の番獣'},{foe:'warden'});
 p.routes.push({map:'cave',i:W*11+3,goal:W*3+19,gate:false});
 return p;
}

// A separate, editable project. The standard story and its balancing stay intact.
export function journeyChallenge(){
  const p=valley(),[,town,cave]=p.maps;
  p.title='潮の鐘と帰り道';
  Object.assign(p.combat.foes.find(e=>e.id==='warden'),{attack:11,hp:24});
  delete note(p,cave,indexAt(cave,3,3)).gear;
  p.combat.foes.push({id:'bat',name:'潮騒の飛獣',shape:'wing',attack:8,hp:24,defense:1,exp:3,gold:2,resist:0});
  cave.gameplay.encounter_enabled=true;
  cave.gameplay.default_encounter_rate=0;
  cave.gameplay.encounter_tables={'岩門':{entries:[{monster_id:'bat',weight:1}]}};
  Object.assign(cave.cells[indexAt(cave,15,5)],{encounter_zone:'岩門',encounter_rate:102});
  note(p,town,indexAt(town,9,7)).text='東の洞窟から潮の鐘を持ち帰ってほしいの。これが北の関所の通行証よ。町の西にある薬草屋で、旅の支度をしていってね。';
  note(p,town,indexAt(town,11,12)).text='岩門の手前には飛獣が棲む。行きも帰りも傷には気をつけろ。';
  const cat=adventureCatalog(p);
  p.adventure={goals:cat.goals.filter(g=>['paid','flags','won'].includes(g.kind)).map(g=>g.id),
    finish:cat.start,home:true,style:'blade',runs:100,services:true};
  return p;
}
