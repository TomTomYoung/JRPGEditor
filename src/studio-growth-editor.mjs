import { growthBook,growthProfile,growthJob,growthValues,foePlan,growthStats,growthCurves,conditions,skillKinds,xpNeeded,validateGrowth } from './studio-growth.mjs';
import { slots } from './studio-combat.mjs';
import { stockedGoods } from './studio-goods.mjs';

export function editGrowth(p,dialog,apply){
  const draft={...p,...structuredClone({members:p.members,enemy:p.enemy,combat:p.combat,growth:p.growth})};
  if(!draft.growth){draft.growth=growthBook(p);draft.growth.mode='shared'}
  const g=draft.growth,book=draft.combat,members=draft.members||[];
  for(const m of members)m.growth??=growthProfile(p,m);
  const enemies=[draft.enemy,...book.foes];
  const before=()=>JSON.stringify([g,members,enemies]),original=before();
  const root=dialog.querySelector('#dialogBody');root.replaceChildren();dialog.className='records growthEditor';
  let view='people',selection={people:0,jobs:0,foes:0},preview=()=>{};
  const add=(parent,tag,text='',cls='')=>{
    const el=document.createElement(tag);el.textContent=text;el.className=cls;parent.append(el);return el;
  };
  function button(parent,id,label,fn,cls=''){
    const el=add(parent,'button',label,cls);el.id=id;
    el.onclick=()=>{error.textContent='';try{fn()}catch(e){error.textContent=e.message}};
    return el;
  }
  function field(parent,label,obj,key,type='text',id=key,optional=false){
    const select=typeof type==='object',wrap=add(parent,'label',label);
    const el=add(wrap,select?'select':'input');el.id='grow_'+id;
    if(select)for(const [k,v] of Object.entries(type))el.add(new Option(v,k));
    else el.type=type;
    el.value=obj[key]??'';
    if(optional)el.placeholder='満タン';
    if(type==='number'){el.min=0;el.max=99999;el.step=1}
    el.oninput=()=>{
      obj[key]=type==='number'?optional&&el.value===''?null:el.valueAsNumber:el.value;
      if(key==='name')listView();
      error.textContent='';preview();
    };
    return el;
  }
  const names=list=>Object.fromEntries(list.map(o=>[o.id,o.name]));
  const head=add(root,'div','','recordTop'),tabs=add(root,'div','','growthTabs');
  add(head,'h2','成長・戦闘方式');
  const mode=field(head,'戦闘方式',g,'mode',{individual:'個別 ・ 1人ずつ行動',shared:'共有 ・ 旧方式'});
  const mayClose=()=>before()===original||confirm('未反映の設定を破棄しますか？');
  button(head,'close','閉じる',()=>{if(mayClose())dialog.close()});
  const labels={people:'人物・成長',jobs:'職業',foes:'敵編成'};
  for(const [id,label] of Object.entries(labels))button(tabs,'growTab_'+id,label,()=>{view=id;render()});
  const body=add(root,'div','','recordBody'),list=add(body,'div','','recordIndex'),form=add(body,'div','','recordForm');
  const foot=add(root,'div','','storyFooter'),error=add(foot,'span','','warn');
  error.id='dialogError';error.setAttribute('role','alert');
  button(foot,'applyGrowth','設定を反映',()=>{
    if(!p.growth&&g.mode==='shared'){
      if(before()===original){dialog.close();return}
      throw Error('個別設定を使うには、戦闘方式を「個別」にしてください。');
    }
    validateGrowth(draft);apply(draft);
  },'main');
  function listView(){
    list.replaceChildren();
    const rows=view==='people'?[g,...members]:view==='jobs'?g.jobs:enemies;
    rows.forEach((a,i)=>{
      const label=(i===0?(view==='people'&&a.name!=='主人公'?'主人公　':view==='foes'?'基本　':''):'')+(a.name||'未入力');
      const b=button(list,'growRow'+i,label,()=>{selection[view]=i;render()},'recordRow');
      b.setAttribute('aria-pressed',i===selection[view]);
    });
    if(view==='jobs')button(list,'addJob','＋ 職業を追加',()=>{
      let n=1;while(g.jobs.some(j=>j.id==='job'+n))n++;
      if(g.jobs.length>=64)throw Error('職業は64件までです。');
      selection.jobs=g.jobs.push(growthJob('job'+n,'新しい職業 '+n))-1;render();
    });
  }
  function skills(row,fromJob=[]){
    add(form,'h3',view==='foes'?'使用スキル':'習得スキル');
    add(form,'small',view==='foes'?'MPの範囲で使用します。習得レベルは敵には適用しません。':'「戦闘」の「スキル」で種類・威力・MP・習得レベルを編集できます。');
    const grid=add(form,'div','','recordFields');
    for(const a of book.spells){
      const inherited=fromJob.includes(a.id);
      const label=add(grid,'label',a.name+'　'+skillKinds[a.kind]+'　'+(view==='foes'?'':'Lv.'+a.level+' ')+a.mp+' MP'+(inherited?'（職業）':''),'check');
      const el=add(label,'input');label.prepend(el);el.type='checkbox';el.id='growSkill_'+a.id;el.checked=row.skills.includes(a.id);
      el.onchange=()=>{row.skills=el.checked?[...row.skills,a.id]:row.skills.filter(v=>v!==a.id)};
    }
    if(fromJob.length)add(form,'small','「職業」のスキルは本人のチェックを外しても習得します。');
  }
  function render(){
    preview=()=>{};form.replaceChildren();form.scrollTop=0;listView();
    for(const el of tabs.children)el.setAttribute('aria-pressed',el.id==='growTab_'+view);
    if(g.mode==='shared'){
      add(form,'h3','現在は共有方式です');
      add(form,'p','HP・MP・経験値は全員で共有し、仲間は特技で支援します。個別方式では1人ずつ対象を選んで行動します。');
      button(form,'enableGrowth','個別方式に切り替える',()=>{mode.value=g.mode='individual';render()},'main');
      add(form,'p','反映するまで作品は変更されません。共有方式に戻しても、反映済みの個別設定は残ります。','muted');
      return;
    }
    const i=selection[view];
    if(view==='foes'){
      const e=enemies[i],t=e.tactics??=foePlan();
      add(form,'h3',e.name+' と出現する敵');
      add(form,'small','この敵を出現表や強敵で指定すると、随伴する敵も加わります。随伴する敵の編成は展開しません。');
      const grid=add(form,'div','','recordFields');
      const options={'':'なし',base:draft.enemy.name,...names(book.foes)};
      for(let n=0;n<3;n++){
        const id='escort'+n,el=field(grid,'随伴 '+(n+1),{[id]:t.escorts[n]||''},id,options);
        el.onchange=()=>{t.escorts=[0,1,2].map(j=>document.getElementById('grow_escort'+j).value).filter(Boolean)};
      }
      field(grid,'撃破時の入手品',t,'drop',{'':'なし',...names(stockedGoods(draft))});
      field(grid,'速さ',t,'speed','number');field(grid,'MP',t,'mp','number');
      skills(t);return;
    }
    if(view==='jobs'){
      const j=g.jobs[i];
      field(form,'職業名',j,'name');add(form,'h3','能力への加算');
      const grid=add(form,'div','','recordFields');
      for(const [k,v] of Object.entries(growthStats))field(grid,v,j,k,'number');
      skills(j);
      if(j.id!=='free')button(form,'removeJob','この職業を削除',()=>{
        if([g.hero,...members.map(a=>a.growth)].some(d=>d.job===j.id))throw Error('使用中の職業です。先に人物の職業を変えてください。');
        if(confirm('「'+j.name+'」を削除しますか？')){g.jobs.splice(i,1);selection.jobs=0;render()}
      },'removeEntry');
      return;
    }
    const m=members[i-1],d=m?m.growth:g.hero;
    if(m)add(form,'h3',m.name+'　'+(m.start?'初期メンバー':'途中加入'));
    else field(form,'主人公の名前',g,'name');
    const grid=add(form,'div','','recordFields profileFields');
    field(grid,'職業',d,'job',names(g.jobs)).onchange=render;
    field(grid,'能力の成長曲線',d,'curve',growthCurves);
    field(grid,'開始レベル（1〜30）',d,'level','number');
    field(grid,'現在の経験値',d,'xp','number');
    field(grid,'必要EXPの係数（× Lv）',d,'step','number');
    field(grid,'初期状態',d,'status',conditions);
    for(const [slot,name] of Object.entries(slots))field(grid,name,d,slot,{'':'なし',...names(book.gear.filter(a=>a.slot===slot))});
    field(grid,'開始HP',d,'startHP','number','startHP',true);
    field(grid,'開始MP',d,'startMP','number','startMP',true);
    const heading=add(form,'h3'),values=add(form,'div','','growthGrid');
    for(const title of ['能力','Lv.1 基礎','成長量','Lv.10','Lv.30'])add(values,'small',title);
    const previewCells=[];
    for(const [k,name] of Object.entries(growthStats)){
      add(values,'b',name);
      for(const prop of ['base','gain']){
        const input=field(values,'',d[prop],k,'number',prop+k);
        input.setAttribute('aria-label',name+(prop==='base'?' 基礎値':' 成長量'));
      }
      for(const level of [10,30])previewCells.push([add(values,'output'),k,level]);
    }
    preview=()=>{
      heading.textContent='開始時の能力　'+(d.level===30?'Lv.MAX':'次まで '+(xpNeeded(d,d.level)-d.xp)+' EXP');
      const stats=growthValues(draft,d,d.level);
      heading.textContent+='　HP '+stats.hp+' ／ MP '+stats.mp;
      for(const [cell,k,level] of previewCells)cell.textContent=growthValues(draft,d,level)[k];
    };
    preview();add(form,'small','予測値には職業と装備を含みます。新しい人物は「仲間」から追加できます。');
    skills(d,g.jobs.find(j=>j.id===d.job).skills);
  }
  mode.onchange=render;
  const cancel=e=>{if(!mayClose())e.preventDefault()};
  dialog.addEventListener('cancel',cancel);
  dialog.addEventListener('close',()=>{dialog.removeEventListener('cancel',cancel);dialog.classList.remove('records','growthEditor')},{once:true});
  render();dialog.showModal();
}
