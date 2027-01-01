import { leaderId,teamUnits,unitOf,unitName,unitStats,unitSkills,profileFor,xpNeeded,wearUnit,skillKinds } from './studio-growth.mjs';
import { battleActor,actorName,conditionText,turnTargets,turnAmount,abilityFor } from './studio-turns.mjs';
import { memberArt,swapParty } from './studio-party.mjs';
import { slots } from './studio-combat.mjs';
import { goodsById,goodsName,goodsCount } from './studio-goods.mjs';
import { motionKey } from './studio-library.mjs';

// Commands are bound to this render's actor. The engine checks the actor and
// target again, even when a button came from a nested equipment or item view.
export function unitPanel(p,s,{gallery,modal,close,execute,change}){
  const by=id=>document.getElementById(id);
  const el=(parent,tag,text='',cls='')=>{
    const v=document.createElement(tag);v.className=cls;v.textContent=text;parent.append(v);return v;
  };
  const button=(parent,label,fn,id,css='full')=>{
    const b=el(parent,'button',label,css);if(id)b.id=id;b.onclick=fn;return b;
  };
  const b=s.battle,front=teamUnits(s),all=teamUnits(s,true),u=b&&s.hp?battleActor(s):all.find(a=>a.hp);
  const name=t=>actorName(p,t),status=t=>conditionText(t);
  const details=t=>name(t)+'　Lv.'+t.level+'　HP '+t.hp+' / '+unitStats(p,t).hp+'　'+status(t);
  const row=(parent,t,fn)=>{
    const card=button(parent,'',fn,null,'unitCard');
    card.dataset.unit=t.id;
    if(t===u&&b)card.classList.add('actingUnit');
    if(!t.hp)card.classList.add('fallenUnit');
    const cv=el(card,'canvas');cv.width=cv.height=40;
    const key=t.id===leaderId?p.heroArt||memberArt('hero'):memberArt(p.members.find(m=>m.id===t.id).look);
    const draw=()=>gallery.draw(cv.getContext('2d'),key,0,0,40,40);
    if(!draw())gallery.imageOf(key)?.addEventListener('load',draw,{once:true});
    const max=unitStats(p,t),body=el(card,'span');
    el(body,'strong',name(t)+'　Lv.'+t.level+'　'+status(t));
    const stats=el(body,'span','','unitBars');
    for(const k of ['hp','mp']){
      const block=el(stats,'span',k.toUpperCase()+' '+t[k]+' / '+max[k]),bar=el(block,'progress');
      bar.max=max[k]||1;bar.value=t[k];bar.setAttribute('aria-label',name(t)+' '+k.toUpperCase());
    }
    return card;
  };
  function popup(title){
    modal(title,'<div id="unitPicker"></div>');return by('unitPicker');
  }
  function decide(cmd,fx){
    if(by('dialog').open)close();
    execute(cmd,fx);
  }
  function choose(t,cmd,back){
    const ability=abilityFor(p,s,t,cmd);
    if(!ability)return;
    const targets=turnTargets(p,s,t,cmd);
    const fx=ability.art||motionKey(({mend:'heal',mana:'heal',revive:'heal',cure:'heal',strike:'fire'})[ability.kind]||'physical_hit');
    const go=v=>decide({...cmd,actor:t.id,target:v.id},fx);
    if(targets.length===1&&(targets[0].foe||ability.kind==='flag')){go(targets[0]);return}
    const dest=popup(name(t)+' ・ '+ability.name+'の対象');
    for(const v of targets){
      const n=turnAmount(p,t,v,ability);
      const text=({mend:'HP +'+n,mana:'MP +'+n,cure:'状態回復',revive:'蘇生 HP +'+n,sleep:n+' 手',poison:n+' 手'})[ability.kind]??n+' ダメージ';
      const label=v.foe?name(v)+'　HP '+v.hp:details(v);
      button(dest,label+'　'+text,()=>go(v),'target_'+v.id);
    }
    if(back)button(dest,'← 選び直す',back);
  }
  function moves(parent,t){
    for(const a of unitSkills(p,t)){
      if(!b&&!['mend','cure','revive'].includes(a.kind))continue;
      const cmd={type:'skill',id:a.id},low=a.mp>t.mp,empty=!turnTargets(p,s,t,cmd).length;
      const why=low?' ・ MP不足':empty?' ・ 対象なし':'';
      const btn=button(parent,a.name+'　'+a.mp+' MP',()=>choose(t,cmd,b?null:()=>detail(t)),'skill_'+a.id,'full spell');
      el(btn,'small',skillKinds[a.kind]+(a.kind==='cure'?'':' '+(['sleep','poison'].includes(a.kind)?Math.min(a.power,9)+' 手':a.power))+why);
      btn.disabled=empty;
    }
  }
  function detail(t){
    const parent=popup(name(t)+'　Lv.'+t.level),d=profileFor(p,t.id),stats=unitStats(p,t);
    el(parent,'strong',p.growth.jobs.find(j=>j.id===d.job).name+'　'+(t.level===30?'Lv.MAX':'経験値 '+t.xp+' / '+xpNeeded(d,t.level))+'　'+status(t));
    el(parent,'p','HP '+t.hp+' / '+stats.hp+'　MP '+t.mp+' / '+stats.mp);
    el(parent,'p','攻撃 '+stats.attack+'　守備 '+stats.defense+'　速さ '+stats.speed);
    for(const [slot,title] of Object.entries(slots)){
      const label=el(parent,'label',title),sel=el(label,'select');
      sel.id='unit_'+slot;sel.add(new Option('なし',''));
      for(const g of p.combat.gear.filter(a=>a.slot===slot&&s.owned.includes(a.id))){
        const owner=all.find(a=>a!==t&&a[slot]===g.id);
        const opt=new Option(g.name+' +'+g.power+(owner?'（'+name(owner)+'が装備中）':''),g.id);
        opt.disabled=!!owner;sel.add(opt);
      }
      sel.value=t[slot];sel.disabled=!!b||!!s.dialog||!s.hp;
      sel.onchange=()=>{change(()=>wearUnit(p,s,t.id,sel.value,slot));detail(t)};
    }
    const known=unitSkills(p,t);
    el(parent,'h4','習得スキル');
    el(parent,'p',known.map(a=>a.name+'（'+a.mp+' MP）').join('、')||'未習得');
    if(!b&&!s.dialog&&t.hp)moves(parent,t);
  }
  function bag(){
    const parent=popup('持ち物　'+name(u)+' が使用');
    for(const id of new Set(s.items)){
      const a=goodsById(p,id),cmd={type:'item',id},can=turnTargets(p,s,u,cmd).length>0;
      const label=goodsName(p,id)+' ×'+goodsCount(s.items,id);
      const btn=button(parent,label,()=>choose(u,cmd,bag));
      const reason=!a||a.effect==='none'?'所持品':a.timing==='battle'&&!b?'戦闘中のみ':a.timing==='field'&&b?'移動中のみ':!can?'対象なし':'';
      const skill=p.combat.spells.find(v=>v.id===a?.skillId);
      const effect=a?.effect==='skill'?skillKinds[skill.kind]:({hp:'HP +',mp:'MP +',damage:'ダメージ '})[a?.effect];
      el(btn,'small',[effect?effect+(skill?'':a.amount):'',a?.description,reason].filter(Boolean).join(' ・ '));
      btn.disabled=!can;
    }
    if(!s.items.length)el(parent,'p','持ち物はありません。');
  }
  function formation(){
    const parent=popup('隊列 ・ 控えと交代');
    el(parent,'p',b?'現在の手番を使います。交代した仲間は次のラウンドから行動します。':'人物を選ぶと装備やスキルを確認できます。');
    for(const [i,t] of all.entries()){
      if(i===4)el(parent,'h4','控え');
      if(!b)row(parent,t,()=>detail(t));
      if(i>0&&i<4&&all.length>4){
        button(parent,name(t)+' と交代する控えを選ぶ',()=>{
          const list=popup(name(t)+' と交代');
          for(const v of all.slice(4)){
            const go=()=>{if(b)decide({type:'swap',actor:u.id,out:t.id,target:v.id});
              else{close();change(()=>swapParty(p,s,i-1,s.party.indexOf(v.id)))}};
            button(list,details(v),go,'reserve_'+v.id).disabled=!!b&&!v.hp;
          }
          button(list,'← 隊列に戻る',formation);
        },'swap_'+t.id);
      }
      if(!b&&i>1)button(parent,name(t)+' を先頭へ',()=>{close();change(()=>swapParty(p,s,i-1,0))},'advance'+(i-1));
    }
  }
  const panel=by('unitPanel');
  if(b&&s.hp){
    const foes=by('foeTitle');foes.replaceChildren();
    const strip=el(foes,'div','','enemyStrip');
    const attack={type:'attack',actor:u.id};
    for(const t of b.foes){
      const n=turnAmount(p,u,t,abilityFor(p,s,u,attack));
      const card=button(strip,name(t),()=>decide({...attack,target:t.id},motionKey('physical_hit')),'hit_'+t.id,'enemyCard');
      card.disabled=!t.hp;
      el(card,'small',t.hp?'HP '+t.hp+' / '+t.max+'　'+status(t):'撃破');
      const bar=el(card,'progress');bar.value=t.hp;bar.max=t.max;
      if(t.hp)el(card,'small','攻撃で '+n+' ダメージ');
      card.title='攻撃 '+t.attack+'　守備 '+t.defense+'　速さ '+t.speed+'　MP '+t.mp+'　魔法耐性 '+t.resist+'%';
    }
    const scene=by('battleScene');
    scene.style.cursor='pointer';
    scene.onclick=e=>{
      const rect=scene.getBoundingClientRect(),w=Math.min(rect.width,2*rect.height);
      const x=(e.clientX-rect.left-(rect.width-w)/2)/w,y=(e.clientY-rect.top-rect.height/2)/(w/2)+.5;
      if(x<0||x>=1||y<.12||y>.94)return;
      const t=b.foes[Math.floor(x*b.foes.length)];
      if(t.hp)by('hit_'+t.id)?.click();
    };
    const order=b.order.map(id=>[...front,...b.foes].find(t=>t.id===id)).filter(t=>t?.hp);
    by('foeInfo').textContent='第 '+b.round+' ラウンド　'+order.map(name).join(' → ');
    el(panel,'h3',name(u)+' の手番　MP '+u.mp+' / '+unitStats(p,u).mp,'turnTitle');
    const controls=el(panel,'div','','combatCommands');
    button(controls,b.foes.filter(t=>t.hp).length===1?'攻撃':'攻撃 ・ 敵を選ぶ',()=>choose(u,attack),'attackUnit','main full');
    moves(controls,u);
    button(controls,'持ち物 '+s.items.length,bag,'unitBag');
    if(all.length>4)button(controls,'交代',formation,'changeUnit');
    if(!b.boss)button(controls,'逃げる',()=>decide({type:'escape'}),'runUnit');
    el(panel,'small','敵の名前か姿を押しても攻撃できます。','turnHint');
    const log=el(panel,'details');el(log,'summary','戦闘履歴');
    for(const line of b.log.slice().reverse())el(log,'small',line);
  }else el(panel,'div','前衛 '+front.length+' 人　／　控え '+(all.length-front.length)+' 人　　 '+s.gold+' G','squadTitle');
  for(const t of front)row(panel,t,()=>detail(t));
  if(!b&&!s.dialog&&s.hp){
    const tools=el(panel,'div','','partyTools');
    button(tools,'持ち物 '+s.items.length,bag,'unitBag');
    if(s.party.length)button(tools,'隊列・控え',formation,'unitFormation');
  }
}
