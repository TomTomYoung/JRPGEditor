import { canReceive,goodsName } from './studio-goods.mjs';
import { sceneActorKinds,sceneDirections,sceneMarks,planStage,commitStage } from './studio-stage.mjs';
import { recoverUnits } from './studio-growth.mjs';
import { partyChange } from './studio-party.mjs';
// Story data contains identifiers and plain text only. Editing, play and replay use the same interpreter.
export const storyTests={member:'加入済み',active:'同行中',met:'話した',paid:'依頼を達成',opened:'宝箱を開いた',won:'強敵を倒した',flags:'スイッチがオン',item:'所持品がある',var:'変数が指定以上',level:'レベル以上',gold:'所持金以上',here:'この地図にいる',at:'このマスにいる',done:'イベント実行済み'};
export const storyActions={move:'人物を移動',face:'向きを変更',wait:'待機',caption:'時間指定の台詞',emote:'感情を表示',join:'仲間に加える',leave:'離脱させる',say:'文章を表示',on:'スイッチをオン',off:'スイッチをオフ',give:'品物を渡す',take:'品物を回収',add:'変数を増減',set:'変数を代入',gold:'所持金を増減',rest:'全回復'};
export const storyTriggers={use:'調べた・話した',touch:'マスに乗った',enter:'地図に入った',win:'戦闘に勝った',choice:'選択肢を決定',start:'ゲーム開始',auto:'条件がそろった'};
export const storyPoint=(m,i)=>JSON.stringify([m.metadata.map_id,i]);
export const pointKinds={paid:'npc',met:'npc',opened:'chest',won:'boss'};
export const storyNumber=(s,k)=>s.counters?.find(v=>v[0]===k)?.[1]??0;
export function emptyScenario(){
  return {version:1,cover:true,kicker:'冒険の記録',tagline:'',startText:'冒険を始める',intro:'',sky:'field',guide:true,goals:[],rules:[],ends:[]};
}
export function storyEvents(p){
  return p.maps.flatMap(m=>m.cells.flatMap((c,i)=>{
    const e=c.event;if(!e)return [];
    const name=e.caption||e.npc_id||e.battle_id||e.shop_id||goodsName(p,e.item_id)||e.flag_id||p.maps.find(a=>a.metadata.map_id===e.to_map)?.metadata.name||
      ({sign:'看板',inn:'宿',shop:'店',healer:'治療',chest:'宝箱',door:'関所',npc:'人物',boss:'強敵',warp:'出入口',stairs:'階段'})[e.type]||e.type;
    return [{kind:e.type,key:storyPoint(m,i),name,label:m.metadata.name+' ('+c.x+', '+c.y+')　'+name,m,i}];
  }));
}
export function resolvePoint(p,key){
  try{
    const [id,i]=JSON.parse(key),m=p.maps.find(a=>a.metadata.map_id===id);
    if(m&&Number.isInteger(i)&&m.cells[i]&&storyPoint(m,i)===key)return {m,i,cell:m.cells[i]};
  }catch{}
  return null;
}
export function matchesStory(s,conditions){
  return conditions.every(({kind,key,num,no})=>{
    let ok=false;
    if(Object.hasOwn(pointKinds,kind)||kind==='flags')ok=s[kind].includes(key);
    if(kind==='var')ok=storyNumber(s,key)>=num;
    if(kind==='level'||kind==='gold')ok=s[kind]>=num;
    if(kind==='here')ok=s.map===key;
    if(kind==='at')ok=JSON.stringify([s.map,s.i])===key;
    if(kind==='member')ok=s.party?.includes(key);
    if(kind==='active')ok=s.party?.slice(0,3).includes(key);
    if(kind==='item')ok=s.items.includes(key);
    if(kind==='done')ok=!!s.completed?.includes(key);
    return no?!ok:ok;
  });
}
export function storyEnd(p,s){
  if(!s||s.dialog||s.battle||!s.hp)return;
  return p.scenario?.ends.find(e=>e.when.length&&matchesStory(s,e.when));
}
export function storyGoal(p,s){
  return p.scenario?.goals.find(g=>!matchesStory(s,g.when));
}
export function storyTick(p,s,trigger,at=JSON.stringify([s.map,s.i])){
  const sc=p?.scenario;
  if(!sc||!s.hp||s.battle)return;
  s.completed??=[];s.counters??=[];
  const text=[],trace=[];
  for(const r of sc.rules){
    if(r.once&&s.completed.includes(r.id))continue;
    if(r.trigger!=='auto'&&r.trigger!==trigger)continue;
    if(['use','touch','choice','win'].includes(r.trigger)&&r.at!==at)continue;
    if(r.trigger==='enter'&&s.map!==r.at)continue;
    if(!matchesStory(s,r.when))continue;
    // Check the entire transaction first. A failed exchange cannot leave a partial reward.
    let money=s.gold;
    const items=[...s.items];
    let possible=true;
    for(const a of r.actions){
      if(a.kind==='give'){
        if(!canReceive(p,items,a.key)){possible=false;break}
        items.push(a.key);
      }
      if(a.kind==='take'){
        const i=items.indexOf(a.key);if(i<0){possible=false;break}
        items.splice(i,1);
      }
      if(a.kind==='gold'){
        money+=a.num;if(money<0||money>999999999){possible=false;break}
      }
    }
    if(!possible){if(trigger==='use'&&r.trigger==='use')text.push('必要な品物・所持上限・所持金を確認してください。');continue}
    const plan=planStage(p,s,r.actions);
    if(plan?.error){text.push(r.name+'　'+plan.error);continue}
    s.items=items;s.gold=money;
    for(const a of r.actions){
      if(a.kind==='join'||a.kind==='leave'){
        const line=partyChange(p,s,a.key,a.kind==='join');if(line)text.push(line);
      }
      if(a.kind==='say')text.push(a.key);
      if(a.kind==='on'&&!s.flags.includes(a.key))s.flags.push(a.key);
      if(a.kind==='off')s.flags=s.flags.filter(k=>k!==a.key);
      if(a.kind==='add'||a.kind==='set'){
        const v=(a.kind==='add'?storyNumber(s,a.key):0)+a.num;
        s.counters=s.counters.filter(c=>c[0]!==a.key);
        s.counters.push([a.key,Math.min(999999999,Math.max(-999999999,v))]);
      }
      if(a.kind==='rest'&&s.units)recoverUnits(p,s);
      else if(a.kind==='rest'){s.hp=24+s.level*6;s.mp=6+s.level*2}
    }
    commitStage(s,plan);
    if(!s.completed.includes(r.id))s.completed.push(r.id);
    trace.push(r.name);
  }
  s.storyTrace=trace;
  if(text.length){
    const replace=['enter','start','choice','touch'].includes(trigger)||s.message==='足元に仕掛けはありません。';
    s.message=(!replace&&s.message?s.message+'　':'')+text.join('　');
  }
  return trace.length>0||text.length>0;
}
export function validateScenario(sc){
  if(sc===undefined)return;
  const ok=(v,msg='物語データの形式を確認してください。')=>{if(!v)throw Error(msg)};
  const str=v=>typeof v==='string'&&v.length<=16000;
  const list=(a,max)=>Array.isArray(a)&&a.length<=max;
  const term=(t,types)=>{
    ok(t&&typeof t.kind==='string'&&Object.hasOwn(types,t.kind)&&str(t.key)&&Number.isSafeInteger(t.num)&&Math.abs(t.num)<=999999999);
    if(t.kind==='move')ok(str(t.target));
    if(t.kind==='face')ok(str(t.dir)&&Object.hasOwn(sceneDirections,t.dir));
    if(t.kind==='emote')ok(str(t.icon)&&Object.hasOwn(sceneMarks,t.icon));
    if(['caption','wait','emote'].includes(t.kind))ok(t.num>=1&&t.num<=60000,'表示・待機時間は1〜60000ミリ秒で指定してください。');
    if(t.kind==='move')ok(t.num>=40&&t.num<=5000,'1歩の時間は40〜5000ミリ秒で指定してください。');
    ok(t.no===undefined||typeof t.no==='boolean');
  };
  ok(sc?.version===1&&list(sc.rules,512)&&list(sc.goals,256)&&list(sc.ends,128));
  ok(['harbor','field','forest','cave_dungeon','desert','mountain','swamp','castle_interior'].includes(sc.sky));
  ok([sc.kicker,sc.tagline,sc.startText,sc.intro,sc.sky].every(str)&&typeof sc.cover==='boolean'&&typeof sc.guide==='boolean');
  const ids=new Set();
  for(const v of [...sc.goals,...sc.rules,...sc.ends]){
    ok(v&&str(v.name)&&list(v.when,64));
    for(const t of v.when)term(t,storyTests);
  }
  for(const r of sc.rules){
    ok(str(r.id)&&r.id&&!ids.has(r.id)&&str(r.trigger)&&Object.hasOwn(storyTriggers,r.trigger)&&str(r.at)&&typeof r.once==='boolean'&&list(r.actions,64));
    ids.add(r.id);
    for(const a of r.actions)term(a,storyActions);
  }
  for(const g of sc.goals)ok(str(g.target));
  for(const e of sc.ends)ok(str(e.text)&&str(e.title)&&['plain','train','platform'].includes(e.scene));
}
export function storyIssues(p){
  const sc=p.scenario;if(!sc)return [];
  const issues=[];
  try{validateScenario(sc)}catch(e){return [{tab:'intro',index:0,text:e.message}]}
  const inputs=new Set(),items=new Set(['薬草']),counters=new Set();
  for(const a of p.goods||[]){
    if(a.start||a.sold)items.add(a.id);
    if(a.effect==='flag')inputs.add(a.flag);
  }
  for(const m of p.maps)for(const {event:e} of m.cells){
    if(e?.flag_id&&e.value)inputs.add(e.flag_id);
    if(e?.item_id)items.add(e.item_id);
  }
  for(const n of p.notes){
    if(n.give)items.add(n.give);
    for(const node of n.tree||[])for(const a of node.answers)if(a.flag)inputs.add(a.flag);
  }
  for(const r of sc.rules)for(const a of r.actions){
    if(a.kind==='give')items.add(a.key);
    if(a.kind==='on')inputs.add(a.key);
    if(['add','set'].includes(a.kind))counters.add(a.key);
  }
  for(const tab of ['goals','rules','ends'])sc[tab].forEach((a,index)=>{
    const name=({goals:'目的',rules:'イベント',ends:'結末'})[tab]+(index+1)+' '+a.name;
    const issue=(text,warning=false)=>issues.push({tab,index,text:name+'　'+text,warning});
    if(!a.name.trim())issue('名前を入力してください。');
    if(tab==='rules'){
      if(!a.actions.length)issue('処理が空です。');
      if(a.trigger==='auto'&&!a.once)issue('自動イベントは一度だけ実行できます。');
      if(a.trigger==='enter'&&!p.maps.some(m=>m.metadata.map_id===a.at))issue('発生する地図を選んでください。');
      if(['use','touch','win','choice'].includes(a.trigger)){
        const loc=resolvePoint(p,a.at);
        if(!loc)issue('発生するマスがありません。');
        else if(!loc.cell.passable)issue('通れないマスです。',true);
        else if(a.trigger==='choice'&&(loc.cell.event?.type!=='npc'||!p.notes.some(n=>n.tree?.some(node=>node.answers.length)&&JSON.stringify([n.map,n.i])===a.at)))issue('選択肢のある人物を指定してください。');
        else if(a.trigger==='use'&&['warp','stairs'].includes(loc.cell.event?.type))issue('出入口では移動先の「地図に入った」か「マスに乗った」を指定してください。');
      }
    }else if(!a.when.length)issue('条件を１つ以上指定してください。');
    if(tab==='goals'&&a.target&&!resolvePoint(p,a.target))issue('目的地のマスがありません。');
    if(tab==='ends'&&(!a.title.trim()||!a.text.trim()))issue('見出しと本文を入力してください。');
    for(const t of [...a.when,...a.actions||[]]){
      if(!['level','gold','rest','wait'].includes(t.kind)&&!t.key.trim())issue('対象が未入力です。');
      if(Object.hasOwn(pointKinds,t.kind)||t.kind==='at'){
        const v=resolvePoint(p,t.key);
        if(!v||t.kind!=='at'&&v.cell.event?.type!==pointKinds[t.kind])issue('条件の仕掛けが消えたか、種類が変わっています。');
        else if(t.kind==='paid'&&!p.notes.some(n=>n.need&&JSON.stringify([n.map,n.i])===t.key))issue('依頼品が設定されていません。');
      }
      if(sceneActorKinds.includes(t.kind)){
        const actor=resolvePoint(p,t.key),target=resolvePoint(p,t.target);
        const expected=a.trigger==='enter'?a.at:a.trigger==='start'?p.entry:resolvePoint(p,a.at)?.m.metadata.map_id;
        if(t.key!=='hero'&&!p.members?.some(m=>'ally/'+m.id===t.key)&&actor?.cell.event?.type!=='npc')issue('移動や演出の人物が見つかりません。');
        if(actor&&expected&&actor.m.metadata.map_id!==expected)issue('人物が別の地図にいます。');
        if(t.kind==='move'){
          if(!target?.cell.passable)issue('通行可能な目的地を選んでください。');
          else if((actor&&target.m!==actor.m)||(expected&&target.m.metadata.map_id!==expected))issue('移動先は同じ地図に置いてください。');
        }
      }
      if(['member','active','join','leave'].includes(t.kind)&&!p.members?.some(m=>m.id===t.key))issue('対象の仲間を選んでください。');
      if(t.kind==='done'&&!sc.rules.some(r=>r.id===t.key))issue('参照するイベントがありません。');
      if(t.kind==='here'&&!p.maps.some(m=>m.metadata.map_id===t.key))issue('参照する地図がありません。');
      if(t.kind==='flags'&&!t.no&&!inputs.has(t.key))issue('「'+t.key+'」をオンにする操作がありません。',true);
      if(['item','take'].includes(t.kind)&&!t.no&&!items.has(t.key))issue('「'+t.key+'」の入手元を確認してください。',true);
      if(t.kind==='var'&&!counters.has(t.key))issue('変数「'+t.key+'」の変更がありません。',true);
    }
    const match=t=>JSON.stringify([t.kind,t.key,t.num]);
    if(a.when.some(t=>a.when.some(b=>match(b)===match(t)&&!!b.no!==!!t.no)))issue('成立と不成立の両方を要求しています。');
    if(tab==='ends'&&sc.ends.slice(0,index).some(x=>x.when.every(t=>a.when.some(b=>match(b)===match(t)&&!!b.no===!!t.no))))issue('上の結末が必ず先に選ばれます。優先順を変更してください。');
  });
  return issues;
}
export function storyGate(p){
  const errors=storyIssues(p).filter(a=>!a.warning);
  if(errors.length)throw Error('「物語」から修正してください。'+errors[0].text);
}
export function moveStoryEvent(p,m,i,to){
  const from=m.cells[i],dest=m.cells[to];
  if(!from?.event||!dest?.passable||dest.event)throw Error('同じ地図の仕掛けがない通行可能なマスを選んでください。');
  const old=storyPoint(m,i),next=storyPoint(m,to);
  dest.event=from.event;delete from.event;
  for(const n of p.notes)if(n.map===m.metadata.map_id&&n.i===i)n.i=to;
  for(const a of p.maps)for(const c of a.cells){
    const e=c.event;
    if(e?.to_map===m.metadata.map_id&&e.to_x===from.x&&e.to_y===from.y){e.to_x=dest.x;e.to_y=dest.y}
  }
  const art=m.studioArt?.events;
  if(art?.[i]){art[to]=art[i];delete art[i]}
  for(const a of Object.values(p.story?.points||{}))if(JSON.stringify(a)===old)a[1]=to;
  if(p.scenario){
    for(const row of [...p.scenario.goals,...p.scenario.rules,...p.scenario.ends]){
      for(const a of row.actions||[])if(sceneActorKinds.includes(a.kind)&&a.key===old)a.key=next;
      if(row.target===old)row.target=next;
      if(row.trigger!=='enter'&&row.at===old)row.at=next;
      for(const t of row.when)if((Object.hasOwn(pointKinds,t.kind)||t.kind==='at')&&t.key===old)t.key=next;
    }
  }
  if(p.adventure?.goals)p.adventure.goals=p.adventure.goals.map(g=>{
    for(const kind of ['won','paid','opened'])if(g===JSON.stringify([kind,old]))return JSON.stringify([kind,next]);
    return g;
  });
}

// Upgrade the v4 game without replacing its maps, dialogue, artwork or combat data.
export function postScenario(p){
  const sc=emptyScenario();
  Object.assign(sc,{kicker:'鉄道郵便　　第一便',tagline:'六時の汽車で、娘は町を出る。\n五時五十九分で、父は時計を止めた。',startText:'配達を始める',
    intro:'午前五時五十九分。時計が止まって、もう三時間。駅前のニナが、郵便鞄を見つけて手を振った。'});
  const key=k=>JSON.stringify(p.story.points[k]||[]),test=(kind,k,no=false)=>({kind,key:key(k),num:0,no});
  for(const [name,kind,k] of [['広場のニナに会う','met','nina'],['郵便局長から手紙を預かる','met','clerk'],['時計塔の巨人を倒す','won','titan'],['父オルに手紙を渡す','paid','father'],['ニナに返事を届ける','paid','nina']]){
    sc.goals.push({name,target:key(k),when:[test(kind,k)]});
  }
  for(const [at,name,out,back] of [
    ['post','郵便局','局長が仕分けを止めた。机には、消印のない青い封筒が一通。'],
    ['platform','駅前','峠へは町の東から。駅前の売店では旅の装備を買える。','駅の時計はまだ五時五十九分。ニナが広場で待っている。'],
    ['pass','峠','橋のたもとで、何かが硬いものを噛んでいる。足元には、食いちぎられた切符の山。','川向こうに駅の屋根が見える。北の橋からなら、沼に入らずに戻れる。'],
    ['vault','地下道','歯車の音がしない。振り子の奥で、白衣の治療師が手招きしている。','振り子が小さく揺れ始めた。町へ戻ろう。'],
    ['clock','時計塔','「あと一分。もう一分だけだ」　父の声がする。巨人の体が、またひとまわり大きくなった。']
  ]){
    for(const [i,text] of [out,back].entries())if(text)sc.rules.push({id:at+i,name:name+(back?i?'・復路':'・往路':''),trigger:'enter',at,once:false,
      when:back?[test('paid','father',!i)]:[],actions:[{kind:'say',key:text,num:0}]});
  }
  const head='「行ってらっしゃい。帰りの時刻は、決めなくていい」\n\n';
  const tail='\n\n汽車が動き出す。時計の長針が、ようやく一つ進んだ。';
  sc.ends=[
    {name:'ホームにて',title:'午前六時',scene:'platform',when:[test('paid','nina'),test('paid','boy')],
      text:head+'入場券を改札に差し込む。背中で息を切らしていたオルが、ホームに駆け込んだ。\n「父さん、鞄、重いよ」\n「知ってる。あと一分だけ、持たせてくれ」'+tail},
    {name:'改札の向こう',title:'午前六時',scene:'train',when:[test('paid','nina')],
      text:head+'改札の向こうで、オルが帽子を振っていた。ニナも、青い封筒と同じ色のハンカチを振った。\nふたりの間を、長い汽笛が一度だけ渡った。'+tail}
  ];
  return sc;
}
