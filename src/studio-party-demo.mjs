import { project,newMap,putEvent,setGround,indexAt } from './studio-world.mjs';
import { growthBook,growthProfile,foePlan } from './studio-growth.mjs';
import { collectGoods,newGoods } from './studio-goods.mjs';
import { memberArt } from './studio-party.mjs';
import { emptyScenario,storyPoint } from './studio-story.mjs';
import { skyKey,townKey } from './studio-library.mjs';

// A normal editable project. No special battle or progression code.
export function partyDemo(){
  const m=newMap('brook','蛍川の渡し','overworld',15,9),p=project(m);
  p.title='蛍川の夜明け';m.gameplay.start_position={x:2,y:4,facing:'E'};
  m.studioArt={theme:true,events:{},props:{},backdrop:skyKey('forest')};
  const at=(x,y)=>indexAt(m,x,y);
  for(const c of m.cells){
    const {x,y}=c,river=x===6||x===7;
    const woods=x===0||x===14||y===0||y===8||((x+y)%4!==0&&(y===1||y===7))||x>=10&&y<3||x<4&&y>5;
    setGround(c,river?(y===4?'bridge':'water'):woods?'forest':y===4?'floor':'grass');
    if(woods)c.passable=false;
  }
  for(const [x,y] of [[2,3],[3,5],[5,2],[8,6],[9,3],[13,5],[12,6]])m.studioArt.props[at(x,y)]=townKey('flower');
  const first=at(5,4),second=at(12,4),camp=at(9,5);
  putEvent(p,m,first,{type:'boss',battle_id:'橋の番獣'},{foe:'warden'});
  putEvent(p,m,second,{type:'boss',battle_id:'霧の巨人'},{foe:'titan'});
  putEvent(p,m,camp,{type:'healer',price:0});m.studioArt.events[camp]=memberArt('priest');
  putEvent(p,m,at(10,2),{type:'chest',item_id:'薬草',gold:12},{gear:'axe'});
  const spell=(id,name,kind,power,mp,level=1)=>({id,name,kind,power,mp,level});
  p.combat.spells.push(spell('mist','眠り霧','sleep',1,3),spell('thorn','毒の棘','poison',3,2),
    spell('spring','清流','cure',1,1),spell('dawn','夜明けの鐘','revive',17,4),spell('ray','朝日','strike',24,4,2));
  const enemy=(id,name,art,hp,attack,defense,exp,speed,skills=[],escorts=[],drop='')=>({
    id,name,art:'pixel:'+art,shape:'beast',hp,attack,defense,exp,gold:exp,resist:0,
    tactics:{...foePlan(),speed,skills,escorts,mp:6,drop}
  });
  p.combat.foes=[enemy('warden','橋の番獣','root_jackal',33,11,3,9,9,[],['moth','wisp'],'bell'),
    enemy('moth','火の粉蛾','ember_moth',15,6,1,4,12,['thorn']),enemy('wisp','真鍮の精','brass_wisp',16,6,2,4,8,['mist']),
    enemy('titan','霧の巨人','eclipse_titan',85,17,5,25,11,['spark'],['moth','moth','wisp'])];
  p.growth=growthBook(p);p.growth.name='アサ';
  Object.assign(p.growth.hero,{skills:['spark','ray'],weapon:'sword'});
  p.growth.hero.base.speed=16;
  p.growth.jobs[2].skills=['spark','bolt'];
  p.members=[
    ['kei','ケイ','soldier','guard',8,14,[],13],
    ['sui','スイ','mage','mage',12,18,['mist','thorn'],9],
    ['yura','ユラ','priest','free',11,10,['dew','spring','dawn'],11],
    ['nagi','ナギ','villager-female','free',14,8,['thorn','ray'],12]
  ].map(([id,name,look,job,speed,step,skills,attack],i)=>{
    const a={id,name,look,start:true,attack:1,defense:1,skill:'strike',strength:8,command:'連携'};
    const d=a.growth=growthProfile(p,a);
    Object.assign(d,{job,step,skills,curve:['late','early','linear','early'][i]});
    Object.assign(d.base,{speed,attack,hp:[38,23,27,32][i],mp:[0,12,19,10][i]});
    if(!i)d.armor='jacket';
    return a;
  });
  p.goods=collectGoods(p);
  p.goods.push({...newGoods('bell','小さな鈴'),kind:'consumable',effect:'skill',skillId:'dawn',icon:'star',start:1,limit:5,description:'戦闘不能の仲間をHP17で蘇生する。'});
  const won=i=>({kind:'won',key:storyPoint(m,i),num:0});
  p.scenario={...emptyScenario(),cover:false,sky:'forest',intro:'東の橋を渡り、霧の巨人を倒そう。人物を押すと装備と経験値を確認できます。控えのナギは戦闘中も交代できます。',
    goals:[{name:'橋を守る3体を倒す',target:storyPoint(m,first),when:[won(first)]},
      {name:'川向こうの巨人を倒す',target:storyPoint(m,second),when:[won(second)]}],
    ends:[{name:'蛍川の朝',title:'一番の渡し舟',scene:'plain',when:[won(first),won(second)],text:'巨人が消えると、川面に小さな光が戻った。\n「おーい、そっちはもう渡れるかい」\n\nアサが手を振る。霧の向こうで、舟の櫂が水をかいた。'}]};
  p.adventure={goals:[JSON.stringify(['ending',0,'蛍川の朝'])],style:'survive',runs:100,services:true,finish:null};
  return p;
}
