import { goodsKinds,goodsEffects,goodsTimes,goodsIcons,goodsIcon,newGoods,goodsRefs,collectGoods,validateGoods } from './studio-goods.mjs';
import { individual,validateGrowth,growthProfile } from './studio-growth.mjs';
import { validateMembers,memberRoles,memberArt } from './studio-party.mjs';
export function editRecords(p,kind,dialog,media,apply){
  const people=kind==='members',title=people?'仲間':'アイテム',records=structuredClone(people?p.members||[]:collectGoods(p));
  const old=JSON.stringify(records);
  let index=0;
  const el=(parent,tag,cls='',text='')=>{
    const v=document.createElement(tag);v.className=cls;v.textContent=text;parent.append(v);return v;
  };
  const box=(parent,cls)=>el(parent,'div',cls);
  function button(parent,id,text,fn,style=''){
    const b=el(parent,'button',style,text);b.id=id;
    b.onclick=()=>{try{fn()}catch(e){error.textContent=e.message}};return b;
  }
  function input(parent,label,key,type='text'){
    const rec=records[index],line=el(parent,'label',type==='checkbox'?'check':'',label);
    const list=typeof type==='object',field=el(line,list?'select':type==='area'?'textarea':'input');
    field.id='entry_'+key;
    if(list)for(const [k,v] of Object.entries(type))field.add(new Option(v,k));
    else if(type!=='area')field.type=type;
    if(type==='checkbox'){field.checked=rec[key];line.prepend(field)}else field.value=rec[key];
    if(type==='number'){field.step=1;field.min=0;field.max=people?999:999999}
    field.oninput=()=>{
      rec[key]=type==='checkbox'?field.checked:type==='number'?field.valueAsNumber:field.value;
      error.textContent='';preview();
      if(key==='name'||key==='look'||key==='start'||key==='icon'||key==='kind')listView();
      if(!people&&key==='kind'&&['key','material'].includes(rec.kind)){rec.effect='none';rec.sold=false;rec.sell=0;render()}
      if(!people&&key==='effect'){
        if(rec.effect==='skill')rec.skillId??=p.combat.spells[0]?.id??'';
        if(rec.effect==='damage')rec.timing='battle';
        if(rec.effect!=='none'&&['key','material'].includes(rec.kind))rec.kind='consumable';
        if(rec.effect!=='none'&&!rec.amount)rec.amount=10;
        render();
      }
    };
    return field;
  }
  function add(clone=false){
    let n=1,id;
    do{id=(people?'actor':'goods')+n++}while(records.some(r=>r.id===id));
    const rec=clone?structuredClone(records[index]):!people?newGoods(id,'新しい品 '+(n-1)):{name:'新しい仲間',start:true,look:'soldier',attack:1,defense:1,skill:'strike',command:'連携',strength:8};
    if(clone){
      rec.name+=' のコピー';
      if(rec.growth)rec.growth.weapon=rec.growth.armor='';
    }
    if(people&&p.growth)rec.growth??=growthProfile(p,rec);
    records.push({...rec,id});index=records.length-1;render();root.querySelector('#entry_name').select();
  }
  function shift(delta){
    const n=index+delta;
    [records[n],records[index]]=[records[index],records[n]];index=n;render();
  }
  function avatar(parent,entry,size){
    const c=el(parent,'canvas');c.width=c.height=size;
    const key=people?memberArt(entry.look):goodsIcon(entry.icon);
    const draw=()=>media.draw(c.getContext('2d'),key,0,0,size,size);
    if(!draw())media.imageOf(key)?.addEventListener('load',draw,{once:true});
  }
  function listView(){
    list.replaceChildren();
    let joined=0;
    records.forEach((r,j)=>{
      const a=button(list,'recordRow'+j,'',()=>{index=j;render()},'recordRow');
      a.setAttribute('aria-pressed',j===index);avatar(a,r,40);
      const text=box(a,'');el(text,'strong','',r.name||'未入力');
      el(text,'small','',!people?goodsKinds[r.kind]:r.start?++joined<=3?'同行 '+joined:'控え':'途中加入');
    });
  }
  function preview(){
    const r=records[index];card.replaceChildren();if(!r)return;
    avatar(card,r,92);
    const text=box(card,'');
    if(!people){
      el(text,'small','',goodsKinds[r.kind]+'　／　'+r.id);el(text,'h3','',r.name||'未入力');
      el(text,'p','',goodsEffects[r.effect]+(r.effect==='none'?'':r.effect==='flag'?' ・ '+r.flag:'　'+r.amount));
      el(text,'small','',r.description);return;
    }
    el(text,'small','',memberRoles[r.look]+'　／　'+r.id);
    el(text,'h3','',r.name||'未入力');
    if(individual(p)){
      const d=r.growth??growthProfile(p,r);
      el(text,'p','',p.growth.jobs.find(j=>j.id===d.job).name+'　Lv.'+d.level);
      el(text,'small','','能力・装備・スキルは「成長・戦闘方式」で編集します。');return;
    }
    el(text,'p','', '攻撃 +'+r.attack+'　守備 +'+r.defense);
    el(text,'small','',r.strength?r.command+'　'+(r.skill==='mend'?'HP 回復 ':'ダメージ ')+r.strength+' ・ 戦闘ごとに1回':'特技なし');
  }
  function render(){
    listView();form.replaceChildren();error.textContent='';
    const r=records[index];
    if(!r){
      el(form,'h3','','最初の'+title+'を登録');
      el(form,'p','muted',!people?'宝箱や店に置く品を作ります。':'初期メンバーを選ぶか、物語のイベントで加入・離脱させます。');
      button(form,'firstEntry','＋ '+title+'を追加',()=>add(),'main');return;
    }
    card=box(form,'recordCard');preview();
    const tools=box(form,'recordTools');
    button(tools,'rowUp','↑ 上へ',()=>shift(-1)).disabled=!index;
    button(tools,'rowDown','↓ 下へ',()=>shift(1)).disabled=index===records.length-1;
    button(tools,'rowCopy','複製',()=>add(true));
    button(tools,'rowRemove','削除',()=>{
      const used=[...p.scenario?.rules||[],...p.scenario?.goals||[],...p.scenario?.ends||[]].find(a=>
        [...a.when,...a.actions||[]].some(t=>(['member','active','join','leave'].includes(t.kind)&&t.key===r.id)||(['move','face','emote'].includes(t.kind)&&t.key==='ally/'+r.id)));
      if(!people&&goodsRefs(p).has(r.id))throw Error(r.id==='薬草'?'標準の回復アイテムは削除できません。':'地図・会話・物語で使用中です。先に参照を外してください。');
      if(people&&used)throw Error('「'+used.name+'」で使用中です。参照先を変更してください。');
      if(!confirm('「'+r.name+'」を削除しますか？'))return;
      records.splice(index,1);index=Math.max(0,index-1);render();
    },'removeEntry');
    const grid=box(form,'recordFields');
    if(!people){
      input(grid,'名前','name');input(grid,'分類','kind',goodsKinds);
      input(grid,'アイコン','icon',goodsIcons);input(grid,'使用効果','effect',p.growth?goodsEffects:Object.fromEntries(Object.entries(goodsEffects).filter(([k])=>k!=='skill')));
      if(r.effect!=='none'){
        if(r.effect==='skill')input(grid,'発動スキル（MP不要）','skillId',Object.fromEntries(p.combat.spells.map(a=>[a.id,a.name])));
        else if(r.effect==='flag')input(grid,'スイッチ名','flag');
        else input(grid,'効果量','amount','number');
        input(grid,'使用場面','timing',goodsTimes).disabled=r.effect==='damage';
      }
      input(grid,'初期所持数','start','number');input(grid,'所持上限（1〜999）','limit','number');
      input(grid,'店での買値 G','buy','number');input(grid,'店での売値 G（0で売却不可）','sell','number').disabled=r.kind==='key';
      input(grid,'全ての道具屋で販売','sold','checkbox');
      input(form,'説明文','description','area');
      el(form,'small','','消耗品は使用すると1つ減ります。道具は繰り返し使用でき、大切な品は売却できません。');
      return;
    }
    input(grid,'名前','name');input(grid,'歩行グラフィック','look',memberRoles);
    if(individual(p)){
      input(grid,'開始時から加入','start','checkbox');
      el(form,'p','muted','上から3人が同行し、残りは控えになります。途中加入は「物語・イベント」で指定します。');
      return;
    }
    input(grid,'攻撃への加算','attack','number');input(grid,'守備への加算','defense','number');
    input(grid,'特技名','command');input(grid,'特技の種類','skill',{strike:'固定ダメージ',mend:'HP 回復'});
    input(grid,'効果量（0で特技なし）','strength','number');input(grid,'開始時から加入','start','checkbox');
    el(form,'p','muted','上から3人が同行し、残りは控えになります。HP・MP・経験値は共有します。途中加入は「物語・イベント」の処理で指定します。');
  }
  const root=dialog.querySelector('#dialogBody');root.replaceChildren();dialog.className='records';
  const top=box(root,'recordTop');el(top,'h2','',title+'の管理');
  const mayClose=()=>JSON.stringify(records)===old||confirm('未反映の変更を破棄しますか？');
  button(top,'close','閉じる',()=>{if(mayClose())dialog.close()});
  const body=box(root,'recordBody'),left=box(body,'recordIndex');
  button(left,'recordAdd','＋ '+title+'を追加',()=>add(),'full');
  const list=box(left,'recordRows'),form=box(body,'recordForm'),bottom=box(root,'storyFooter');
  let card;
  const error=el(bottom,'span','warn');error.id='dialogError';error.setAttribute('role','alert');
  button(bottom,'applyRecords',title+'を反映',()=>{
    const next={...p,[kind]:records};
    validateMembers(next);validateGoods(next);validateGrowth(next);
    apply(records);
  },'main');
  const cancel=e=>{if(!mayClose())e.preventDefault()};
  dialog.addEventListener('cancel',cancel);
  dialog.addEventListener('close',()=>{dialog.removeEventListener('cancel',cancel);dialog.classList.remove('records')},{once:true});
  render();dialog.showModal();
}
