import { planStage,eventOrigin,eventAt,placeId,sceneKinds } from './studio-stage.mjs';
import { seekStage } from './studio-director.mjs';
import { memberArt,setupParty,activeParty } from './studio-party.mjs';
import { idOf,spawn,byId,portal,target } from './studio-world.mjs';
import { resolvePoint,storyActions,storyPoint } from './studio-story.mjs';

export function sceneStart(p,r,here){
  let loc=resolvePoint(p,r.at);
  let m=loc?.m||byId(p,r.trigger==='start'?p.entry:r.at)||here;
  if(r.trigger==='enter'){
    for(const other of p.maps){
      const c=other.cells.find(c=>portal(c.event)&&c.event.to_map===idOf(m));
      if(c){loc=target(p,c.event);break}
    }
  }
  const s={map:idOf(m),i:loc?.i??spawn(m),dir:m.gameplay.start_position.facing,won:[],opened:[],steps:0};
  setupParty(p,s);
  return {m,s};
}
export function rehearsal(p,r,here,parent,media,pick,back){
  const {m,s}=sceneStart(p,r,here);
  const element=(tag,host,text='',cls='')=>{
    const e=document.createElement(tag);e.className=cls;e.textContent=text;host.append(e);return e;
  };
  const w=m.size.width,h=m.size.height,u=Math.min(48,Math.max(4,Math.floor(1200/Math.max(w,h))));
  const ui=element('div',parent,'','rehearsal'),bar=element('div',ui,'','storyLine');
  const close=element('button',bar,'← イベントに戻る');close.id='backScript';close.onclick=back;
  element('strong',bar,m.metadata.name+'　'+(pick?'移動先を選択':'演出プレビュー'));
  const box=element('div',ui,'','stageMap');
  const cv=element('canvas',box);cv.id='stageCanvas';cv.width=w*u;cv.height=h*u;
  const g=cv.getContext('2d');g.imageSmoothingEnabled=false;
  const info=element('p',ui,'','stageLine'),tools=element('div',ui,'','stageTools');
  const play=element('button',tools,'再生');play.id='stagePlay';
  const scrub=element('input',tools);scrub.type='range';scrub.id='stageTime';scrub.min=0;scrub.step=1;scrub.value=0;
  scrub.setAttribute('aria-label','演出の再生位置');
  const time=element('output',tools);
  const list=element('div',ui,'','stageList');
  element('small',ui,'初期配置から、このイベントの演出だけを再生します。マスを選んで歩かせる場合は、移動の行を選んでから地図を押します。');
  let plan,ms=0,running=false,start=0,selected=pick,rows=[];
  function build(){
    const staged=structuredClone(s);
    // An actor recruited during this scene must first appear on the join cue.
    const joins=new Set(r.actions.filter(a=>a.kind==='join').map(a=>a.key));
    for(const a of r.actions){
      if(!['face','move','emote'].includes(a.kind)||!a.key.startsWith('ally/'))continue;
      const id=a.key.slice(5);
      if(!joins.has(id)&&!staged.party.includes(id)&&p.members?.some(v=>v.id===id))staged.party.push(id);
    }
    plan=planStage(p,staged,r.actions);
    scrub.max=plan?.time||0;play.disabled=scrub.disabled=!plan?.time;ms=Math.min(ms,plan?.time||0);
    list.replaceChildren();rows=[];
    let n=0;
    r.actions.forEach((a,j)=>{
      if(!sceneKinds.includes(a.kind))return;
      const t=plan?.cues?.find(c=>c.actionIndex===j)?.time??n;
      const button=element('button',list,(t/1000).toFixed(2)+' s　'+storyActions[a.kind]+(a.kind==='move'?'　地点指定':''));
      button.setAttribute('aria-pressed',selected===a);
      button.onclick=()=>{stop();ms=t;selected=a.kind==='move'?a:null;build()};
      rows.push({j,button});n=t;
    });
    cv.style.cursor=selected?'crosshair':'default';draw();
  }
  function stop(){running=false;play.textContent='再生'}
  function draw(){
    const {view,current,progress}=plan?.cues?seekStage(p,plan,ms):{view:s};
    const state={...s,...view};
    const tile=(i,fn,key)=>{
      const c=m.cells[i];if(!c)return;
      let x=c.x,y=c.y;
      if(current?.kind==='move'&&current.key===key){
        const to=m.cells[current.i];x+=(to.x-x)*progress;y+=(to.y-y)*progress;
      }
      g.save();g.translate(x*u,y*u);g.scale(u/24,u/24);fn();g.restore();
    };
    const moving=key=>current?.kind==='move'&&key===current.key&&progress>.3&&progress<.8?1:0;
    g.fillStyle='#16212c';g.fillRect(0,0,cv.width,cv.height);
    for(const [i,c] of m.cells.entries())tile(i,()=>{
      media.base(g,m,i,()=>{g.fillStyle=c.passable?'#778b6b':'#344858';g.fillRect(0,0,24,24)},ms);
      media.ornament(g,m,i,ms);
    });
    for(const [i,c] of m.cells.entries())if(eventAt(m,state,i)){
      const origin=eventOrigin(state,i),key=placeId(state.map,origin);
      const a=state.actors.find(a=>a.map===state.map&&a.source===origin);
      tile(i,()=>{
        if(i===state.i&&eventAt(m,state,i)?.type==='npc')g.translate(-5,0);
        media.actor(g,p,m,origin,state,ms,a?.dir,moving(key));
      },key);
    }
    activeParty(p,state).forEach((a,j)=>{
      const k='ally/'+a.id,t=state.trail[j]||(current?.key===k?{i:state.i,dir:'S'}:null);
      if(t)tile(t.i,()=>media.draw(g,memberArt(a.look,t.dir,moving(k)),-3,-6,30,30),k);
    });
    tile(state.i,()=>{
      if(eventAt(m,state,state.i)?.type==='npc')g.translate(9,5);
      media.heroSprite(g,{...p,heroArt:p.heroArt||memberArt('hero')},m,{...state,steps:moving('hero')},'walk');
    },'hero');
    if(current?.kind==='emote')tile(current.i,()=>{g.fillStyle='#ffecbd';g.fillRect(2,-14,20,16);g.fillStyle='#432539';g.font='bold 14px sans-serif';g.fillText(current.icon,7,-1)});
    if(selected){
      const t=resolvePoint(p,selected.target);
      if(t?.m===m)tile(t.i,()=>{g.lineWidth=2;g.strokeStyle='#ffdc72';g.strokeRect(1,1,22,22)});
    }
    rows.forEach(({j,button})=>button.classList.toggle('now',j===current?.actionIndex));
    time.textContent=(ms/1000).toFixed(2)+' / '+((plan?.time||0)/1000).toFixed(2)+' 秒';scrub.value=ms;
    info.textContent=plan?.error||(current?.kind==='caption'?current.key:selected?'黄色の枠が移動先です。地図を押して変更できます。':current?storyActions[current.kind]:'再生位置を選べます。');
  }
  cv.onclick=e=>{
    if(!selected)return;
    const rect=cv.getBoundingClientRect();
    const x=Math.floor(w*(e.clientX-rect.left)/rect.width),y=Math.floor(h*(e.clientY-rect.top)/rect.height);
    const i=y*w+x;if(!m.cells[i]?.passable){info.textContent='通れないマスです。';return}
    stop();
    const previous=selected.target;
    selected.target=storyPoint(m,i);build();
    if(plan?.error){
      const message=plan.error;selected.target=previous;build();info.textContent=message+' 移動先は変更していません。';
    }
  };
  scrub.oninput=()=>{stop();ms=scrub.valueAsNumber;draw()};
  function frame(now){
    if(!ui.isConnected||!running)return;
    ms=Math.min(plan.time,now-start);draw();if(ms>=plan.time)stop();else requestAnimationFrame(frame);
  }
  play.onclick=()=>{
    if(running){stop();return}
    if(ms>=plan.time)ms=0;
    running=true;start=performance.now()-ms;play.textContent='停止';requestAnimationFrame(frame);
  };
  build();
  for(const delay of [150,550,1400])setTimeout(()=>{if(ui.isConnected&&!running)draw()},delay);
}
