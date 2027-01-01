import { setActor,stageSnapshot } from './studio-stage.mjs';

// Use the same precomputed path in the editor, the animated game and instant replay.
export function seekStage(p,plan,ms){
  const view=stageSnapshot(plan.initial);
  let current=null,progress=0;
  for(const c of plan.cues){
    if(ms<c.time)break;
    if(ms<c.time+c.duration){
      current=c;progress=(ms-c.time)/c.duration;
      if(c.kind==='move')setActor(p,view,c.key,c.from,c.dir);
      break;
    }
    if(c.kind==='move'||c.kind==='face')setActor(p,view,c.key,c.i,c.dir);
    if(c.party){view.party=c.party.slice();view.trail=structuredClone(c.trail)}
  }
  return {view,current,progress};
}
export function playSequence(p,plans,{root,frame,finish}){
  const total=plans.reduce((sum,v)=>sum+v.time,0);
  const get=id=>root.querySelector('#'+id);
  const pause=get('scenePause'),speed=get('sceneSpeed');
  let time=0,last=null,stopped=false,paused=false,fast=1;
  const draw=now=>{
    if(stopped)return;
    if(document.querySelector('dialog[open]')||document.hidden){last=null;requestAnimationFrame(draw);return}
    if(!paused&&last!==null)time+=Math.max(0,now-last)*fast;
    last=now;
    if(time>=total){stop();return}
    let local=time,index=0;
    while(index+1<plans.length&&local>=plans[index].time)local-=plans[index++].time;
    const state=seekStage(p,plans[index],local);
    get('sceneProgress').value=time/total;
    get('sceneClock').textContent=(time/1000).toFixed(1)+' / '+(total/1000).toFixed(1)+' 秒';
    frame(state);requestAnimationFrame(draw);
  };
  function stop(){
    if(stopped)return;
    stopped=true;pause.onclick=speed.onclick=get('sceneSkip').onclick=null;finish();
  }
  pause.textContent='一時停止';speed.textContent='1×';
  pause.onclick=()=>{paused=!paused;pause.textContent=paused?'再生':'一時停止';last=null};
  speed.onclick=()=>{fast=fast===1?2:1;speed.textContent=fast+'×'};
  get('sceneSkip').onclick=stop;
  requestAnimationFrame(draw);
}
