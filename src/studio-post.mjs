import { storyPoint } from './studio-story.mjs';
import { newGoods,collectGoods } from './studio-goods.mjs';
import { postScenario,storyGoal,storyEnd } from './studio-story.mjs';
import {newMap,project,setGround,putEvent,indexAt,pair,spawn,idOf,byId} from './studio-world.mjs';
import {artKey,townKey,landscapeKey,skyKey,motionKey} from './studio-library.mjs';
import {adventureCatalog} from './studio-adventure.mjs';

// Five ordinary Studio maps. All exits, exchanges and fights use the shared rules.
export function postmark(){
  const make=(id,name,type,w,h,x,y,sky)=>{
    const m=newMap(id,name,type,w,h);
    m.gameplay.start_position={x,y,facing:'N'};
    m.studioArt={theme:true,backdrop:skyKey(sky),ground:{},events:{},props:{}};
    return m;
  };
  const town=make('platform','始発の町','town',19,13,9,8,'field');
  const office=make('post','丘の郵便局','interior',11,9,5,7,'field');
  const gorge=make('pass','風切り峠','overworld',21,13,1,7,'forest');
  const vault=make('vault','振り子の地下道','dungeon',17,13,2,10,'cave_dungeon');
  const tower=make('clock','時計塔の最上階','castle',13,11,6,9,'castle_interior');
  const p=project(town);p.maps.push(office,gorge,vault,tower);
  p.title='あしたの消印';p.frameSize=32;p.badge=artKey('ui-basic','cursor_right');p.story={id:'postmark',points:{}};
  const spot=(id,m,x,y)=>{p.story.points[id]=[idOf(m),indexAt(m,x,y)]};
  const ground=(m,x,y,t,key)=>{
    const i=indexAt(m,x,y);
    setGround(m.cells[i],t);
    if(key)m.studioArt.ground[i]=key;else delete m.studioArt.ground[i];
    return m.cells[i];
  };
  const box=(m,x,y,w,h,t)=>{for(let j=y;j<y+h;j++)for(let k=x;k<x+w;k++)ground(m,k,j,t)};
  const prop=(m,x,y,k,solid=true)=>{
    const i=indexAt(m,x,y);m.studioArt.props[i]=k;
    if(solid)m.cells[i].passable=false;
  };
  const event=(m,x,y,e,n={},art)=>{
    const i=indexAt(m,x,y);
    m.cells[i].passable=true;
    putEvent(p,m,i,e,n);
    if(art)m.studioArt.events[i]=art;
  };
  const link=(m,x,y,n,u,v)=>{
    pair(p,m,indexAt(m,x,y),n,indexAt(n,u,v));
  };
  const cast=role=>artKey(role,role.replaceAll('-','_')+'_down_0');
  const npc=(m,x,y,name,role,data)=>event(m,x,y,{type:'npc',npc_id:name},data,cast(role));
  const brazier=artKey('brazier','brazier_f0'),torch=artKey('torch','torch_f0');
  for(const m of [office,vault,tower]){
    const {width:w,height:h}=m.size;
    for(const c of m.cells)if(!c.x||!c.y||c.x===w-1||c.y===h-1)setGround(c,'wall');
  }
  // Station square, the postal counter, and an optional errand.
  for(const c of town.cells){
    const {x,y}=c;
    if(y===0||x===0||x===18){setGround(c,'forest');c.passable=false}
    if((y===7&&x>1)||(x===9&&y>=4&&y<12)||(x===4||x===14)&&y>4&&y<7)setGround(c,'floor');
  }
  const house=(left,w)=>{
    for(let y=1;y<=4;y++)for(let i=0;i<w;i++){
      const vertical=y===1||y===3?'n':'s',side=i===0?'w':i===w-1?'e':'';
      const key='house_'+(y<=2?'roof_':'wall_')+vertical+side;
      ground(town,left+i,y,'wall',townKey(key));
    }
    for(const offset of [1,w-2])ground(town,left+offset,3,'wall',townKey('house_window_middle'));
  };
  house(2,5);house(12,5);
  ground(town,4,4,'floor',townKey('house_door_open'));
  ground(town,14,4,'wall',townKey('house_door_closed'));
  for(const x of [1,5,12,16])for(const y of [5,9])prop(town,x,y,townKey('flower'),false);
  for(const x of [1,6,11,16])for(let i=0;i<4;i++)prop(town,x+i%2,10+(i>>1),townKey('town_tree_'+['nw','ne','sw','se'][i]));
  for(const x of [2,3,4,13,14,15])prop(town,x,11,townKey(x===2||x===13?'fence_02':x===4||x===15?'fence_08':'fence_10'));
  prop(town,9,4,townKey('well'));
  prop(town,1,7,townKey('flower'),false);
  for(const x of [8,10])for(const y of [2,3])prop(town,x,y,townKey('flower'),false);
  npc(town,9,6,'ニナ','villager-female',{give:'通行証',need:'父の返事',reward:25,
    text:'六時の汽車で、時計職人の修業に行くの。時計塔の父に手紙を書いたんだけど……左上の郵便局に、まだあるかな。',
    after:'父さんの字だ。……『行ってらっしゃい。帰りの時刻は、決めなくていい』'});
  npc(town,4,9,'駅長の孫ルイ','child',{text:'峠の北の森に、ぼくの笛を落としたんだ。おじいちゃんから借りた、大事な笛。',need:'銀の笛',give:'ホーム入場券',exchange:true,reward:3,
    after:'お礼に入場券をあげる。これがあれば、きっぷのない人もホームで見送れるよ！'});
  event(town,14,5,{type:'shop',shop_id:'駅前の売店'},{},cast('merchant'));
  event(town,14,9,{type:'inn',price:3},{},townKey('inn_sign'));
  event(town,17,7,{type:'door',requires_item:'magic_key'},{},cast('soldier'));
  event(town,9,10,{type:'sign',text_id:'timetable'},{text:'上り一番列車　午前六時発。お見送りの方も、入場券をお求めください。'},townKey('sign'));
  link(town,4,4,office,5,7);link(town,18,7,gorge,1,7);
  town.studioArt.events[indexAt(town,4,4)]=townKey('house_door_open');
  for(let j=0;j<2;j++)for(let k=0;k<2;k++){
    for(const x of [1,8])prop(office,x+k,1+j,artKey('interior','shelf_wood_'+k+'_'+j));
    prop(office,1+k,5+j,artKey('interior','table_wood_'+k+'_'+j));
    prop(office,8+k,5+j,artKey('fireplace','fireplace_wood_f0_'+k+'_'+j));
  }
  for(let k=0;k<3;k++)prop(office,4+k,3,artKey('interior','counter_wood_'+k+'_0'));
  for(let j=0;j<2;j++)for(let k=0;k<3;k++)prop(office,4+k,5+j,artKey('interior','rug_wood_'+k+'_'+j),false);
  npc(office,5,4,'郵便局長','elder',{give:'青い封筒',text:'一晩に七通も書き直してね。最後に残したのが、その青い一通だ。',tree:[
    {say:'「旅立ちの手紙には絵入りの消印を。どちらを押す？」',answers:[
      {label:'遠くまで走る汽車',flag:'汽車の消印',need:'',to:-1},
      {label:'巣に戻るつばめ',flag:'つばめの消印',need:'',to:-1}
    ]}
  ]});
  npc(office,3,6,'仕分け係','villager',{text:'封筒の隅に、小さい字がある。「お父さんへ。返事は一行でいいです」'});
  // The timetable is the end of the road, not another exit.
  for(let x=0;x<19;x++)ground(town,x,12,'wall');

  // A safe road across the stream, a shorter dangerous ford, and a forest spur.
  for(const c of gorge.cells){
    const {x,y}=c;
    if(!y||y===12||!x||x===20||x<5&&y<3||x>15&&y>9)setGround(c,'mountain');
    else if(x===10||x===11)setGround(c,'water');
    else if(y<5||x<7&&y>=9||x>15&&y<9)setGround(c,'forest');
    else if(y>=7&&x>=6&&x<=15)setGround(c,'swamp');
  }
  box(gorge,1,7,5,1,'floor');box(gorge,5,5,1,3,'floor');box(gorge,5,5,11,1,'floor');
  box(gorge,10,5,2,1,'bridge');box(gorge,10,8,2,1,'bridge');box(gorge,15,5,1,3,'floor');box(gorge,15,7,5,1,'floor');
  ground(gorge,1,7,'town');ground(gorge,19,7,'cave');
  event(gorge,7,2,{type:'chest',item_id:'銀の笛',gold:5});
  event(gorge,9,5,{type:'boss',battle_id:'切符食い'},{foe:'toll'});
  event(gorge,4,6,{type:'sign',text_id:'pass'},{text:'北の森は落とし物が多い。南の沼は一歩で体力を二つ奪う。小さな橋から渡れ。'},townKey('sign'));
  link(gorge,19,7,vault,2,10);
  for(const [m,name,ids] of [[gorge,'風の道',['moth','blob']],[vault,'歯車の影',['wisp','gnaw']]]){
    m.gameplay.encounter_enabled=true;m.gameplay.default_encounter_rate=0;
    m.gameplay.encounter_tables={[name]:{entries:ids.map(monster_id=>({monster_id,weight:1}))}};
    for(const c of m.cells)if(c.passable&&!c.event){
      c.encounter_zone=name;
      c.encounter_rate=m===gorge?(c.terrain==='forest'?38:9):13;
    }
  }
  // The winding passage, with a rest before the last fight.
  box(vault,4,4,2,8,'wall');box(vault,9,1,2,8,'wall');box(vault,13,5,3,2,'wall');
  for(const [x,y] of [[1,2],[3,7],[6,7],[8,2],[11,8],[15,4]])prop(vault,x,y,torch);
  event(vault,7,2,{type:'chest',item_id:'薬草',gold:12},{gear:'coat'});
  event(vault,12,9,{type:'healer',price:0},{},cast('priest'));
  event(vault,13,10,{type:'sign',text_id:'note'},{text:'止まった振り子に刻んである。「あの子の荷物を、あと一分だけ、持っていたい。」'},artKey('objects','quest_object_generic'));
  link(vault,14,2,tower,6,9);
  for(const x of [2,10])for(const y of [2,6])for(let j=0;j<2;j++)prop(tower,x,y+j,artKey('castle','pillar_floor0_0_'+j));
  for(const x of [4,8])for(const y of [2,8])prop(tower,x,y,brazier);
  for(let y=3;y<=8;y++)for(let x=5;x<=7;x++)prop(tower,x,y,artKey('castle','carpet_floor0_'+(x-5)+'_'+(y===3?0:y===8?2:1)),false);
  for(let x=1;x<=11;x++)if(x!==6)ground(tower,x,5,'barrier');
  event(tower,6,5,{type:'boss',battle_id:'あと一分の巨人'},{foe:'minute'});
  npc(tower,6,2,'時計守のオル','mage',{need:'青い封筒',give:'父の返事',exchange:true,reward:10,
    text:'私が止めた一分が、あんな大きなものになるとは。……娘から、手紙はなかったかい。',
    after:'『壊れた時計は送ってね。今度は私が直すから』……あいつ、もう職人の字を書いてる。これを娘に。長いと、また引き止めてしまうから。'});
  p.combat.foes=[
    ['moth','火の粉蛾','ember_moth',10,4,1,4,3],['blob','苔もち','moss_blob',9,5,1,4,3],
    ['toll','切符食い','quarry_beetle',23,7,3,12,9],['gnaw','歯車かじり','cave_gnawer',15,6,2,6,4],
    ['wisp','真鍮の精','brass_wisp',13,7,1,7,5],['minute','あと一分の巨人','eclipse_titan',58,9,4,28,15]
  ].map(([id,name,look,hp,attack,defense,exp,gold])=>({id,name,shape:'beast',art:'pixel:'+look,hp,attack,defense,exp,gold,resist:0}));
  p.combat.gear[0].name='旅人の杖';p.combat.gear[2].name='駅長の銀杖';p.combat.gear[3].name='夜行の外套';
  p.combat.spells.forEach((a,i)=>a.art=motionKey(['fire','heal','lightning'][i]));
  p.combat.spells.push({id:'frost',name:'霜柱',power:20,mp:4,level:2,kind:'strike',art:motionKey('ice')});
  spot('nina',town,9,6);spot('clerk',office,5,4);spot('boy',town,4,9);spot('father',tower,6,2);
  spot('toll',gorge,9,5);spot('clinic',vault,12,9);spot('titan',tower,6,5);spot('flute',gorge,7,2);
  const goals=adventureCatalog(p).goals.filter(g=>g.kind==='paid'&&g.key!==JSON.stringify(p.story.points.boy)).map(g=>g.id);
  p.adventure={goals,style:'survive',runs:10,services:true,finish:null};
  p.scenario=postScenario(p);
  p.members=[{id:'riku',name:'見習いのリク',look:'child',start:false,attack:1,defense:1,skill:'mend',command:'応急手当',strength:10}];
  const sorter=storyPoint(office,indexAt(office,3,6)),clerk=JSON.stringify(p.story.points.clerk);
  const action=(kind,key,num=0,extra={})=>({kind,key,num,...extra});
  p.scenario.rules.unshift({id:'firstDelivery',name:'見習いの初配達',trigger:'choice',at:clerk,once:true,when:[],actions:[
    action('face',clerk,0,{dir:'W'}),action('emote',sorter,520,{icon:'!'}),
    action('move',sorter,240,{target:storyPoint(office,indexAt(office,4,5))}),
    action('face',sorter,0,{dir:'N'}),action('wait','',280),
    action('caption','仕分け係「峠まで行くの？　リク、あんたも配達に出てみるかい」',2200),
    action('join','riku'),action('move','ally/riku',240,{target:storyPoint(office,indexAt(office,6,5))}),
    action('face','ally/riku',0,{dir:'W'}),action('caption','リク「はいっ！　……あの、手紙のほうを持ってもいいですか」',2100)
  ]});
  p.goods=collectGoods(p);
  p.goods.push({...newGoods('dewDrop','朝露のしずく'),description:'魔力を少し取り戻す。',icon:'ice',kind:'consumable',effect:'mp',amount:4,limit:9,start:1,sold:true,buy:8,sell:3},
    {...newGoods('star','星のかけら'),description:'敵1体に光を放つ。',icon:'star',kind:'consumable',effect:'damage',amount:18,timing:'battle',limit:5,sold:true,buy:12,sell:4});
  return p;
}
export function mailState(p,s){
  if(p.story?.id!=='postmark'||!p.story.points)return null;
  const has=(type,k)=>s[type].includes(JSON.stringify(p.story.points[k]));
  const ending=!!storyEnd(p,s),goal=storyGoal(p,s)?.name;
  const stamp=s.flags.find(v=>['汽車の消印','つばめの消印'].includes(v));
  return {goal,ending,stamp,bridge:has('won','toll'),ticket:has('paid','boy'),flute:has('opened','flute'),letter:has('met','clerk'),reply:has('paid','father')};
}
