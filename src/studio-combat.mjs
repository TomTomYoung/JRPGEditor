import { leaderId,wearUnit,skillKinds } from './studio-growth.mjs';
import { activeParty } from './studio-party.mjs';
// Stable keys keep encounter tables and treasure valid after renaming a record.
export const species = {beast:'獣',wing:'飛獣',shell:'甲殻獣',wisp:'精霊'};
export const slots = {weapon:'武器',armor:'防具'};
export const arts = {strike:'攻撃',mend:'回復'};
export const maxMP = level => 6+level*2;
export const basicId='base';

export function battleBook(){
  return {
    foes:[
      {id:'wing',name:'薄羽コウモリ',shape:'wing',hp:10,attack:4,defense:1,exp:4,gold:3,resist:0},
      {id:'moss',name:'苔の甲虫',shape:'shell',hp:17,attack:6,defense:5,exp:9,gold:6,resist:0},
      {id:'light',name:'沼あかり',shape:'wisp',hp:21,attack:8,defense:1,exp:10,gold:7,resist:60},
      {id:'warden',name:'岩の番獣',shape:'beast',hp:18,attack:6,defense:2,exp:8,gold:6,resist:25}
    ],
    gear:[
      {id:'sword',name:'船乗りの剣',slot:'weapon',power:3,price:8},
      {id:'jacket',name:'革の胴着',slot:'armor',power:2,price:7},
      {id:'axe',name:'波切りの斧',slot:'weapon',power:7,price:38},
      {id:'coat',name:'鱗の外套',slot:'armor',power:4,price:32}
    ],
    spells:[
      {id:'spark',name:'火花',kind:'strike',power:14,mp:3,level:1},
      {id:'dew',name:'朝露',kind:'mend',power:12,mp:3,level:1},
      {id:'bolt',name:'雷鳴',kind:'strike',power:30,mp:6,level:3}
    ],
    weapon:'',armor:''
  };
}
export function bestiary(p){return [{...p.enemy,id:basicId,shape:p.enemy.shape??'beast',resist:p.enemy.resist??0},...p.combat.foes]}
export function monster(p,id){
  return p.combat.foes.find(e=>e.id===id)??{shape:'beast',resist:0,...p.enemy,id:basicId};
}
export const equipment=(p,id)=>p.combat.gear.find(g=>g.id===id);
export function power(p,level,loadout=p.combat){
  const team=activeParty(p,loadout.party?loadout:{party:p.members?.filter(m=>m.start).map(m=>m.id)});
  return {attack:7+level*2+team.reduce((n,m)=>n+m.attack,0)+(equipment(p,loadout.weapon)?.power??0),defense:level+team.reduce((n,m)=>n+m.defense,0)+(equipment(p,loadout.armor)?.power??0)};
}
export function blows(p,level,e=p.enemy,loadout=p.combat){
  const stats=power(p,level,loadout);
  const hit=Math.max(1,stats.attack-e.defense),hurt=Math.max(1,e.attack-stats.defense);
  return {hit,hurt,loss:Math.max(0,Math.ceil(e.hp/hit)-1)*hurt};
}
export const spellHit=(spell,foe)=>Math.floor(spell.power*(100-(foe.resist??0))/100);
export function learn(p,s){return p.combat.spells.filter(a=>a.level<=s.level&&Object.hasOwn(arts,a.kind))}
export function roll(s){
  s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0;
  return s.seed/4294967296;
}
export function encounterEntries(m,c){
  const key=c.encounter_zone||'default',tables=m.gameplay.encounter_tables||{};
  return Object.hasOwn(tables,key)?tables[key].entries:[{monster_id:basicId,weight:1}];
}
export function drawFoe(p,m,c,s){
  const table=encounterEntries(m,c);
  let n=table.length===1?0:roll(s)*table.reduce((sum,a)=>sum+a.weight,0);
  for(const a of table){
    n-=a.weight;
    if(n<0)return monster(p,a.monster_id);
  }
  return monster(p,basicId);
}
export function equip(p,s,id,slot){
  if(s.units)return wearUnit(p,s,leaderId,id,slot);
  if(s.battle||s.dialog||s.hp<=0||!Object.hasOwn(slots,slot))return;
  const g=equipment(p,id);
  if(id&&(!s.owned.includes(id)||g?.slot!==slot))return;
  s[slot]=id;s.message=slots[slot]+'を'+(g?g.name+'に変更しました。':'外しました。');
}
export function buy(p,s,id){
  const g=equipment(p,id),m=p.maps.find(m=>m.metadata.map_id===s.map);
  if(!g||s.hp<=0||s.dialog||s.battle||m?.cells[s.i].event?.type!=='shop')return;
  if(s.owned.includes(id)){s.message='すでに持っています。';return}
  if(s.gold<g.price){s.message='あと '+(g.price-s.gold)+' G 必要です。';return}
  s.gold-=g.price;s.owned.push(g.id);equip(p,s,id,g.slot);
  s.message=g.name+'を購入し、装備しました。';
}
function requireBattle(valid,reason){if(!valid)throw Error(reason)}
export function validateTables(m){
  const tables=m.gameplay.encounter_tables??{};
  requireBattle(typeof tables==='object'&&!Array.isArray(tables),'敵の出現表が不正です。');
  for(const [name,t] of Object.entries(tables)){
    requireBattle(name.trim()&&Array.isArray(t?.entries)&&t.entries.length&&t.entries.every(a=>
      typeof a?.monster_id==='string'&&Number.isSafeInteger(a.weight)&&a.weight>0),'出現表の敵と重みを確認してください。');
  }
}
export function validateBattle(p){
  const b=p.combat;
  const valid=(x,min=0,max=99999)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
  const has=(obj,k)=>typeof k==='string'&&Object.hasOwn(obj,k);
  for(const list of [b?.gear,b?.foes,b?.spells]){
    requireBattle(Array.isArray(list)&&list.length<=128,'戦闘データは種類ごとに128件までです。');
    const ids=new Set([basicId]);
    for(const entry of list){
      requireBattle(typeof entry?.id==='string'&&/^[a-z][a-z0-9_-]{0,47}$/.test(entry.id)&&!ids.has(entry.id),'同じIDまたは不正なIDがあります。');
      ids.add(entry.id);
      requireBattle(typeof entry.name==='string'&&entry.name.trim(),'名前を入力してください。');
    }
  }
  for(const e of bestiary(p)){
    requireBattle(has(species,e.shape)&&valid(e.hp,1)&&valid(e.resist,0,100)&&['attack','defense','exp','gold'].every(k=>valid(e[k])),'敵の能力値を確認してください。');
  }
  for(const g of b.gear)requireBattle(has(slots,g.slot)&&valid(g.power)&&valid(g.price),'装備の設定が不正です。');
  for(const a of b.spells)requireBattle(has(p.growth?skillKinds:arts,a.kind)&&valid(a.power,1)&&valid(a.level,1,30)&&valid(a.mp,1,66),'魔法の設定が不正です。');
  for(const slot of Object.keys(slots))requireBattle(b[slot]===''||equipment(p,b[slot])?.slot===slot,'初期装備を選び直してください。');
  for(const m of p.maps)validateTables(m);
  for(const n of p.notes){
    if(n.foe)requireBattle(monster(p,n.foe).id===n.foe,'強敵の参照先がありません。');
    if(n.gear)requireBattle(equipment(p,n.gear),'宝箱の装備がありません。');
  }
}
