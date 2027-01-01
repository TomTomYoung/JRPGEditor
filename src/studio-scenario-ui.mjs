import { collectGoods } from './studio-goods.mjs';
import { rehearsal,sceneStart } from './studio-rehearsal.mjs';
import { sceneActorKinds,sceneKinds,sceneDirections,sceneMarks } from './studio-stage.mjs';
import { storyEvents,storyPoint,resolvePoint,storyTests,storyActions,storyTriggers,pointKinds,emptyScenario,storyIssues,validateScenario } from './studio-story.mjs';
import { idOf,indexAt } from './studio-world.mjs';
import { harborSky } from './studio-harbor.mjs';
import { skyKey } from './studio-library.mjs';

export function editScenario(p,m,i,dialog,here,apply,media){
  const root=dialog.querySelector('#dialogBody'),sc=structuredClone(p.scenario||emptyScenario());
  const tabs={intro:'表紙・開始',goals:'目的',rules:'イベント',ends:'結末',audit:'検査'};
  const sky={harbor:'夕暮れの港',field:'草原',forest:'森林',cave_dungeon:'洞窟',desert:'砂漠',mountain:'山',swamp:'沼',castle_interior:'城内'};
  const at=storyPoint(m,i),events=storyEvents(p),maps=p.maps.map(v=>[idOf(v),v.metadata.name+' ・ '+idOf(v)]);
  const data={title:p.title},snapshot=()=>JSON.stringify([data,sc]),initial=snapshot();
  const issues=()=>storyIssues({...p,scenario:sc});
  let stagePick=false;
  let tab=here?'rules':'intro',index=0;
  function el(parent,tag,cls='',text=''){
    const v=document.createElement(tag);v.className=cls;v.textContent=text;parent.append(v);return v;
  }
  const div=(parent,cls)=>el(parent,'div',cls);
  function button(parent,label,fn,id='',cls=''){
    const b=el(parent,'button',cls,label);if(id)b.id=id;b.type='button';
    b.onclick=()=>{try{fn()}catch(e){error.textContent=e.message}};return b;
  }
  function field(parent,label,obj,key,type='text',id='',after=null){
    const block=el(parent,'label',type==='checkbox'?'check':'',label);
    const sel=typeof type==='object',v=el(block,sel?'select':type==='area'?'textarea':'input');
    if(id)v.id=id;
    if(sel){
      const list=Array.isArray(type)?type:Object.entries(type);
      if(!list.some(([value])=>value===obj[key]))v.add(new Option(obj[key]?'未接続 ・ '+obj[key]:'選択してください',obj[key]));
      for(const [value,name] of list)v.add(new Option(name,value));
    }else if(type!=='area'){
      v.type=type;
      if(type==='number'){v.step=1;v.min=-999999999;v.max=999999999}
    }
    if(type==='checkbox'){block.prepend(v);v.checked=!!obj[key]}
    else v.value=obj[key];
    const update=()=>{
      obj[key]=type==='number'?v.valueAsNumber:type==='checkbox'?v.checked:v.value;
      error.textContent='';
      if(after)after(v);
    };
    if(sel||type==='checkbox')v.onchange=update;else v.oninput=update;
    return v;
  }
  function go(k,j=0){stagePick=false;tab=k;index=j;render()}
  const make=(kind,key='',num=0)=>({kind,key,num});
  function newRow(){
    if(tab==='rules'){
      let n=1;while(sc.rules.some(r=>r.id==='r'+n))n++;
      return {id:'r'+n,name:'イベント '+n,trigger:'use',at,once:true,when:[],actions:[make('say','こんにちは。')]};
    }
    const last=sc.rules.at(-1),when=[last?make('done',last.id):make('at',at)];
    if(tab==='goals')return {name:'目的 '+(sc.goals.length+1),target:last&&resolvePoint(p,last.at)?last.at:at,when};
    return {name:'結末 '+(sc.ends.length+1),title:'旅の終わり',text:'ここに結末の文章を入力してください。',scene:'plain',when};
  }
  function point(parent,label,obj,key,kind='',optional=false){
    const options=events.filter(e=>!kind||e.kind===kind).map(e=>[e.key,e.label]);
    const position=resolvePoint(p,obj[key]);
    if(!kind){
      for(const loc of [resolvePoint(p,at),position])if(loc){
        const k=storyPoint(loc.m,loc.i);
        if(!options.some(([v])=>v===k))options.unshift([k,loc.m.metadata.name+' ('+loc.cell.x+', '+loc.cell.y+')']);
      }
    }
    if(optional)options.unshift(['','目的地を指定しない']);
    field(parent,label,obj,key,options,'',render);
    if(kind||!position)return;
    const block=el(parent,'details','storyCoords');
    el(block,'summary','','地図と座標で指定');
    const row=div(block,'storyXYZ'),v={id:idOf(position.m),x:position.cell.x,y:position.cell.y};
    field(row,'地図',v,'id',maps);field(row,'X',v,'x','number');field(row,'Y',v,'y','number');
    button(row,'指定',()=>{
      const dest=p.maps.find(q=>idOf(q)===v.id),j=indexAt(dest,v.x,v.y);
      if(j<0)throw Error('地図の範囲内の座標を指定してください。');
      obj[key]=storyPoint(dest,j);render();
    });
  }
  function shift(row,list,j,delta,top){
    const k=j+delta;
    const b=button(row,delta===1?'↓':'↑',()=>{
      [list[k],list[j]]=[list[j],list[k]];
      if(top)index=k;render();
    },'','small');
    b.disabled=k<0||k>=list.length;b.title=delta===1?'下に移動':'上に移動';b.setAttribute('aria-label',b.title);
  }
  function controls(parent,list,j,top=false){
    const row=div(parent,'storyButtons');
    if(top){
      button(row,'複製',()=>{
        const copy=structuredClone(list[j]);copy.name+=' のコピー';
        if(tab==='rules')copy.id=newRow().id;
        list.splice(j+1,0,copy);index++;render();
      },'copyStoryRow','small');
    }
    shift(row,list,j,-1,top);shift(row,list,j,1,top);
    button(row,top?'削除':'×',()=>{
      if(top&&!confirm('「'+list[j].name+'」を削除しますか？'))return;
      list.splice(j,1);if(top)index=Math.max(0,Math.min(index,list.length-1));render();
    },'','small').setAttribute('aria-label',top?'項目を削除':'この行を削除');
  }
  function setSceneTerm(t){
    const {m:place,s}=sceneStart(p,sc.rules[index],m);
    if(sceneActorKinds.includes(t.kind))t.key='hero';
    if(t.kind==='move'){t.target=storyPoint(place,s.i);t.num=220}
    if(t.kind==='face')t.dir='S';
    if(t.kind==='wait')t.num=500;
    if(t.kind==='caption'){t.key='……';t.num=1800}
    if(t.kind==='emote'){t.icon='!';t.num=700}
  }
  function terms(parent,list,action=false){
    const header=div(parent,'storyLine');
    el(header,'h3','',action?'実行内容':'条件をすべて満たす');
    button(header,action?'＋ 処理':'＋ 条件',()=>{
      list.push(make(action?'say':'flags'));render();
      root.querySelectorAll(action?'.storyAction':'.storyTest')[list.length-1]?.scrollIntoView({block:'nearest'});
    },action?'addStoryAction':'addStoryTest','small');
    if(action){
      const toolbar=div(parent,'cueTools');
      for(const [kind,label] of [['move','移動'],['caption','台詞'],['wait','待機'],['emote','感情'],['face','向き']]){
        button(toolbar,'＋ '+label,()=>{
          const term=make(kind);setSceneTerm(term);list.push(term);render();
          root.querySelectorAll('.storyAction')[list.length-1]?.scrollIntoView({block:'nearest'});
        },'cue_'+kind,'small');
      }
    }
    if(!list.length)el(parent,'small','',action?'処理を追加してください。':tab==='rules'?'条件なしで発生します。':'条件を追加してください。');
    list.forEach((t,j)=>{
      const block=div(parent,'storyTerm '+(action?'storyAction':'storyTest')),row=div(block,'storyLine');
      field(row,(j+1)+'　',t,'kind',action?storyActions:storyTests,'',()=>{
        t.key='';t.num=0;
        for(const name of ['target','icon','dir'])delete t[name];
        if(sceneKinds.includes(t.kind))setSceneTerm(t);
        if(['member','active','join','leave'].includes(t.kind))t.key=p.members?.[0]?.id||'';
        if(t.kind==='here')t.key=idOf(m);
        if(t.kind==='at')t.key=at;
        if(pointKinds[t.kind])t.key=events.find(e=>e.key===at&&e.kind===pointKinds[t.kind])?.key||events.find(e=>e.kind===pointKinds[t.kind])?.key||'';
        if(t.kind==='done')t.key=sc.rules[0]?.id||'';
        render();
      });
      if(!action)field(row,'反転',t,'no','checkbox').title='この条件が成立しないときに有効にします';
      controls(row,list,j);
      if(sceneKinds.includes(t.kind)){
        const {m:place}=sceneStart(p,sc.rules[index],m);
        if(sceneActorKinds.includes(t.kind)){
          const actors=[['hero','主人公'],...(p.members||[]).map(a=>['ally/'+a.id,'同行者 ・ '+a.name]),
            ...events.filter(e=>e.kind==='npc'&&e.m===place).map(e=>[e.key,e.label])];
          field(block,'人物',t,'key',actors);
        }
        if(t.kind==='move'){
          const dest=resolvePoint(p,t.target);
          const pos=dest?'('+dest.cell.x+', '+dest.cell.y+')':'未設定';
          button(block,'地図で移動先を選ぶ　'+pos,()=>{stagePick=t;render()},'pickMove'+j,'full');
        }
        if(t.kind==='face')field(block,'向き',t,'dir',sceneDirections);
        if(t.kind==='emote')field(block,'記号',t,'icon',sceneMarks);
        if(t.kind==='caption')field(block,'表示する台詞',t,'key','area');
        if(t.kind!=='face')field(block,t.kind==='move'?'1歩の時間（ミリ秒）':'時間（ミリ秒）',t,'num','number');
      }
      else if(t.kind==='at'||pointKinds[t.kind])point(block,'対象',t,'key',pointKinds[t.kind]);
      else if(t.kind==='here')field(block,'地図',t,'key',maps);
      else if(t.kind==='done')field(block,'イベント',t,'key',sc.rules.map(r=>[r.id,r.name]));
      else if(['member','active','join','leave'].includes(t.kind)){
        field(block,'仲間',t,'key',(p.members||[]).map(m=>[m.id,m.name]));
        if(!p.members?.length)el(block,'small','warn','「仲間」でメンバーを登録してください。');
      }
      else if(['give','item','take'].includes(t.kind)&&p.goods?.length){
        const choices=collectGoods(p).map(a=>[a.id,a.name]);
        if(t.key&&!choices.some(([id])=>id===t.key))choices.push([t.key,t.key]);
        field(block,'アイテム',t,'key',choices);
      }
      else if(t.kind==='say')field(block,'文章',t,'key','area');
      else if(t.kind!=='rest'){
        const line=div(block,'storyArgs');
        const number=['gold','level','var','set','add'].includes(t.kind);
        if(!['gold','level'].includes(t.kind)){
          const category=['set','add','var'].includes(t.kind)?'変数':['give','item','take'].includes(t.kind)?'品物':'スイッチ';
          field(line,category+'名',t,'key').setAttribute('list','keys'+category);
        }
        if(number)field(line,action&&['gold','add'].includes(t.kind)?'増減量（負数可）':'数値',t,'num','number');
      }
    });
  }
  function intro(parent){
    const left=div(parent,'storyIntro'),right=div(parent,'storyPreview');
    const canvas=el(right,'canvas');canvas.width=640;canvas.height=480;
    const card=div(right,'storyPaper'),k=el(card,'small'),title=el(card,'h2'),text=el(card,'p'),start=el(card,'strong');
    const drawPreview=()=>{
      k.textContent=sc.kicker;title.textContent=data.title;text.textContent=sc.tagline;start.textContent=(sc.startText||'冒険を始める')+'　▶';
    };
    const drawBackground=()=>{
      if(sc.sky==='harbor'){harborSky(canvas);return}
      const key=skyKey(sc.sky),img=media.imageOf(key);
      const draw=()=>key===skyKey(sc.sky)&&media.draw(canvas.getContext('2d'),key,0,0,640,480);
      if(!draw())img?.addEventListener('load',draw,{once:true});
    };
    field(left,'作品名',data,'title','text','storyTitle',drawPreview);
    const line=div(left,'storyArgs');
    field(line,'表紙の小見出し',sc,'kicker','text','',drawPreview);
    field(line,'背景',sc,'sky',sky,'storySky',drawBackground);
    field(left,'表紙の紹介文',sc,'tagline','area','storyBlurb',drawPreview);
    field(left,'開始ボタン',sc,'startText','text','',drawPreview);
    field(left,'開始直後のメッセージ',sc,'intro','area','storyIntro');
    field(left,'ゲーム出力時に表紙を表示',sc,'cover','checkbox');
    field(left,'次の目的と移動ボタンを表示',sc,'guide','checkbox');
    drawPreview();drawBackground();
  }
  function editor(parent){
    const list=sc[tab],left=div(parent,'storyIndex'),right=div(parent,'storyEdit');
    button(left,'＋ '+tabs[tab]+'を追加',()=>{list.push(newRow());go(tab,list.length-1)},'addStoryRow','full');
    const titles=list.map((r,j)=>{
      const b=button(left,(j+1)+'　'+r.name,()=>go(tab,j),'','full');
      b.setAttribute('aria-pressed',j===index);return b;
    });
    el(right,'small','',tab==='goals'?'上から順に調べ、未達成の目的を1件表示します。':tab==='ends'?'最初に成立した結末を表示します。条件が多い結末を上に置きます。':'上から順に判定します。先に変更したスイッチや変数は次のイベントにも反映されます。');
    const r=list[index];if(!r)return;
    const name=div(right,'storyLine');
    field(name,tab==='goals'?'プレイヤーに表示する目的':'名前',r,'name','text','storyName',()=>{titles[index].textContent=(index+1)+'　'+r.name});
    controls(name,list,index,true);
    if(tab==='goals')point(right,'行き先',r,'target','',true);
    if(tab==='ends'){
      const pair=div(right,'storyArgs');
      field(pair,'見出し',r,'title','text','endTitle');
      field(pair,'演出',r,'scene',{plain:'文章のみ',train:'列車の出発',platform:'駅で見送る'});
      field(right,'本文',r,'text','area','endText');
    }
    if(tab==='rules'){
      if(r.actions.some(a=>sceneKinds.includes(a.kind))){
        button(right,'▶ 演出を確認',()=>{stagePick=true;render()},'runScene','full storyOpen');
      }
      const line=div(right,'storyLine');
      field(line,'発生タイミング',r,'trigger',storyTriggers,'storyTrigger',()=>{
        r.at=r.trigger==='enter'?idOf(m):['start','auto'].includes(r.trigger)?'':resolvePoint(p,r.at)?r.at:at;
        if(r.trigger==='auto')r.once=true;render();
      });
      field(line,'一度だけ',r,'once','checkbox').disabled=r.trigger==='auto';
      if(r.trigger==='enter')field(right,'入る地図',r,'at',maps);
      else if(!['auto','start'].includes(r.trigger))point(right,'発生場所',r,'at',r.trigger==='choice'?'npc':'');
    }
    terms(right,r.when);
    if(tab==='rules')terms(right,r.actions,true);
  }
  function suggestions(parent){
    const names={スイッチ:new Set(),変数:new Set(),品物:new Set(['薬草'])};
    for(const n of p.notes){
      names.品物.add(n.give);names.品物.add(n.need);
      for(const node of n.tree||[])for(const a of node.answers)names.スイッチ.add(a.flag);
    }
    for(const e of events){const v=e.m.cells[e.i].event;names.品物.add(v.item_id);names.スイッチ.add(v.flag_id)}
    for(const r of sc.rules)for(const a of r.actions){
      if(['add','set'].includes(a.kind))names.変数.add(a.key);
      if(['give','take'].includes(a.kind))names.品物.add(a.key);
      if(['on','off'].includes(a.kind))names.スイッチ.add(a.key);
    }
    for(const [kind,values] of Object.entries(names)){
      const dl=el(parent,'datalist');dl.id='keys'+kind;
      for(const value of values)if(value)el(dl,'option').value=value;
    }
  }
  function render(){
    const keep=space.querySelector('.storyEdit')?.scrollTop||0,prev=space.dataset.row;
    const list=issues();
    space.replaceChildren();nav.replaceChildren();error.textContent='';
    for(const [k,label] of Object.entries(tabs)){
      const n=k==='audit'?list.length:k==='intro'?0:sc[k]?.length;
      const b=button(nav,label+(n?'　'+n:''),()=>go(k),'storyTab_'+k);
      b.setAttribute('aria-pressed',tab===k);
    }
    space.className=tab==='audit'?'storyCheck':tab==='intro'?'storyGrid storyFront':'storyGrid';
    if(tab==='rules'&&stagePick){
      space.className='storyCheck';
      rehearsal(p,sc.rules[index],m,space,media,stagePick===true?null:stagePick,()=>{
        const pick=stagePick;stagePick=false;render();
        const j=sc.rules[index].actions.indexOf(pick);
        if(j>=0)root.querySelectorAll('.storyAction')[j]?.scrollIntoView({block:'nearest'});
      });
    }
    else if(tab==='intro')intro(space);
    else if(tab==='audit'){
      el(space,'h3','',list.length?'気になる項目を押すと編集に戻ります。':'参照先・条件・結末の優先順に問題は見つかりません。');
      for(const item of list)button(space,(item.warning?'注意　':'要修正　')+item.text,()=>go(item.tab,item.index),'','full');
      if(sc.ends.length&&!list.some(item=>!item.warning)){
        el(space,'h4','','結末ごとに攻略手順を探す');
        el(space,'small','','現在の編集を反映し、ゲーム開始から指定した結末までを検証します。探索には上限があります。');
        sc.ends.forEach((end,ending)=>button(space,'▶　'+end.name+' の到達を検証',()=>save({ending}),'testEnd'+ending,'full storyRoute'));
      }
      el(space,'p','muted','要修正の項目があるとゲームを出力できません。作品データへの保存はできます。経路や戦闘の確認には「攻略検証」と試し歩きを使ってください。');
    }else editor(space);
    suggestions(space);space.scrollTop=0;
    space.dataset.row=tab+index;
    if(space.querySelector('.storyEdit')&&prev===tab+index)space.querySelector('.storyEdit').scrollTop=keep;
  }
  function save(test){
    if(!data.title.trim())throw Error('作品名を入力してください。');
    validateScenario(sc);
    if(test&&issues().some(x=>!x.warning)){go('audit');return}
    apply(sc,data.title.trim(),test);
  }
  const mayClose=()=>initial===snapshot()||confirm('物語の未反映の変更を破棄しますか？');
  root.replaceChildren();dialog.className='scenario';
  const top=div(root,'storyLine');el(top,'h2','','物語・イベント');
  button(top,'閉じる',()=>{if(mayClose())dialog.close()},'close','small');
  const nav=div(root,'storyTabs'),space=div(root,'storyGrid'),footer=div(root,'storyFooter');
  const error=el(footer,'span','warn');error.id='dialogError';error.setAttribute('role','alert');
  button(footer,'反映して試す',()=>save(true),'storyTry');
  button(footer,'物語を反映',()=>save(false),'storyApply','main');
  const cancel=e=>{if(!mayClose())e.preventDefault()};
  dialog.addEventListener('cancel',cancel);
  dialog.addEventListener('close',()=>{dialog.removeEventListener('cancel',cancel);dialog.classList.remove('scenario')},{once:true});
  if(here){
    index=sc.rules.findIndex(r=>r.at===at);
    if(index<0){index=sc.rules.length;sc.rules.push(newRow())}
  }
  render();dialog.showModal();
}
