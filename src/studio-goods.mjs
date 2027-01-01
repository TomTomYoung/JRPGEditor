import { motionKey,artKey } from './studio-library.mjs';
export const goodsKinds={consumable:'消耗品',tool:'道具',key:'大切な品',material:'素材'};
export const goodsEffects={skill:'スキルを発動（個別方式）',none:'所持・受け渡し',hp:'HPを回復',mp:'MPを回復',damage:'敵にダメージ',flag:'スイッチをオン'};
export const goodsTimes={both:'いつでも',field:'移動中',battle:'戦闘中'};
export const goodsIcons={leaf:'薬草',star:'光',ice:'冷気',fire:'炎',box:'宝箱',quest:'依頼品',seal:'印'};
export function goodsIcon(key){
  return ({box:artKey('objects','chest_closed'),quest:artKey('objects','quest_object_generic'),seal:artKey('ui-status-icons','status_buff'),
    leaf:motionKey('heal'),star:motionKey('lightning'),ice:motionKey('ice'),fire:motionKey('fire')})[key]?.replace(/_f0$/,'_f2');
}
export const newGoods=(id,name)=>({id,name,icon:'quest',description:'',kind:'key',effect:'none',timing:'both',flag:'',amount:0,limit:1,start:0,sold:false,buy:0,sell:0});
const basicHerb={...newGoods('薬草','薬草'),icon:'leaf',description:'手当てに使う薬草。',kind:'consumable',effect:'hp',amount:20,limit:99,start:1,sold:true,buy:5,sell:2};
export function goodsRefs(p){
  const refs=new Set(['薬草']);
  for(const m of p.maps)for(const c of m.cells)if(c.event?.item_id)refs.add(c.event.item_id);
  for(const a of p.notes){if(a.need)refs.add(a.need);if(a.give)refs.add(a.give)}
  for(const k of ['goals','rules','ends'])for(const row of p.scenario?.[k]||[]){
    for(const t of [...row.when,...row.actions||[]])if(['give','take','item'].includes(t.kind)&&t.key)refs.add(t.key);
  }
  return refs;
}
export function collectGoods(p){
  const rows=[...p.goods||[]],ids=new Set(rows.map(a=>a.id));
  for(const id of goodsRefs(p))if(!ids.has(id))rows.push(id==='薬草'?{...basicHerb}:newGoods(id,id));
  return rows;
}
export const goodsById=(p,id)=>p.goods?.find(r=>r.id===id)??(id==='薬草'?basicHerb:undefined);
export const goodsName=(p,id)=>goodsById(p,id)?.name??id;
export const goodsRef=(p,name)=>p.goods?.find(r=>r.name===name)?.id??name;
export function validateGoods(p){
  if(p.goods===undefined)return;
  if(!Array.isArray(p.goods)||p.goods.length>512)throw Error('アイテムは512件まで登録できます。');
  const ids=new Set(),names=new Set();
  for(const a of p.goods){
    if(!a||![a.id,a.name,a.flag,a.description].every(v=>typeof v==='string'&&v.length<=4096)||!a.id.trim()||!a.name.trim()||a.name!==a.name.trim()||ids.has(a.id)||names.has(a.name))
      throw Error('アイテムの名前やIDが未入力か重複しています。');
    ids.add(a.id);names.add(a.name);
    if(!(Object.hasOwn(goodsKinds,a.kind)&&Object.hasOwn(goodsEffects,a.effect)&&Object.hasOwn(goodsTimes,a.timing)&&Object.hasOwn(goodsIcons,a.icon)&&typeof a.sold==='boolean'))throw Error('アイテムの分類と効果を確認してください。');
    if(![a.amount,a.limit,a.start,a.buy,a.sell].every(n=>Number.isInteger(n)&&n>=0&&n<=999999)||a.limit<1||a.limit>999||a.start>a.limit)throw Error(a.name+' の所持上限は1〜999個です。初期数と価格も確認してください。');
    if(a.sold&&a.sell>a.buy)throw Error(a.name+' の売値が買値を超えています。');
    if(a.effect==='flag'&&!a.flag.trim())throw Error(a.name+' のスイッチを指定してください。');
    if(['hp','mp','damage'].includes(a.effect)&&!a.amount)throw Error(a.name+' の効果量を指定してください。');
    if(a.effect==='damage'&&a.timing!=='battle')throw Error('ダメージを与える道具は戦闘中に限定してください。');
    if(['key','material'].includes(a.kind)&&a.effect!=='none')throw Error('使用効果を設定する場合は消耗品か道具を選んでください。');
  }
  if(p.goods.some(a=>a.name!==a.id&&ids.has(a.name)))throw Error('他のアイテムIDと名前が重複しています。');
  if(p.goods.reduce((sum,a)=>sum+a.start,0)>4096)throw Error('初期所持品の合計は4096個までです。');
}
export function initialGoods(p){
  const rows=p.goods||[];
  const items=rows.flatMap(a=>Array(a.start).fill(a.id));
  if(!rows.some(a=>a.id==='薬草'))items.unshift('薬草');
  return items;
}
export function healingHerb(p,s){
  const herb=goodsById(p,'薬草');
  return herb.effect==='hp'&&s.items.includes(herb.id)&&(herb.timing==='both'||herb.timing===(s.battle?'battle':'field'));
}
export const goodsCount=(items,id)=>items.reduce((n,k)=>n+Number(k===id),0);
export function canReceive(p,items,id){
  const a=goodsById(p,id);
  return !a||goodsCount(items,id)<a.limit;
}
export const stockedGoods=p=>p.goods?.some(a=>a.id==='薬草')?p.goods:[basicHerb,...p.goods||[]];
export function tradeGoods(p,s,id,buy){
  const a=goodsById(p,id);
  if(!a||!s.hp||s.battle||s.dialog)return false;
  if(buy){
    if(!a.sold||s.gold<a.buy||!canReceive(p,s.items,id)){s.message='在庫・所持金・所持上限を確認してください。';return false}
    s.gold-=a.buy;s.items.push(id);s.message=a.name+'を'+a.buy+' Gで買った。';
  }else{
    const j=s.items.indexOf(id);
    if(!a.sell||j<0||a.kind==='key'||s.gold+a.sell>999999999){s.message='この品は売れません。';return false}
    s.items.splice(j,1);s.gold+=a.sell;s.message=a.name+'を'+a.sell+' Gで売った。';
  }
  return true;
}
export function blockedGoods(s,a,hp,mp){
  if(!a||!s.items.includes(a.id))return '所持していません';
  if(a.effect==='none')return '使用効果なし';
  if(a.effect==='skill'&&!s.units)return '個別方式のみ';
  if(a.timing==='field'&&s.battle)return '移動中のみ';
  if(a.timing==='battle'&&!s.battle)return '戦闘中のみ';
  if(a.effect==='hp'&&s.hp>=hp)return 'HPは満タンです';
  if(a.effect==='mp'&&s.mp>=mp)return 'MPは満タンです';
  if(a.effect==='flag'&&s.flags.includes(a.flag))return 'すでにオンです';
  return '';
}
export function useGoods(p,s,id,hp,mp){
  const a=goodsById(p,id),blocked=blockedGoods(s,a,hp,mp);
  if(blocked){s.message=blocked+'。';return}
  if(a.kind==='consumable')s.items.splice(s.items.indexOf(id),1);
  if(a.effect==='damage')return a;
  if(a.effect==='flag'){s.flags.push(a.flag);s.message=a.name+'を使った。';return}
  const n=Math.min(a.amount,(a.effect==='hp'?hp:mp)-s[a.effect]);
  s[a.effect]+=n;s.message=a.name+'で'+a.effect.toUpperCase()+'が '+n+' 回復。';
}
export function goodsSummary(p,items){
  const counts=new Map();
  for(const id of items)counts.set(id,(counts.get(id)||0)+1);
  return [...counts].map(([k,n])=>goodsName(p,k)+(n>1?' ×'+n:'')).join(' ・ ');
}
