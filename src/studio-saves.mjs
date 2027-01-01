import { validUnits } from './studio-growth.mjs';
import { validActors } from './studio-stage.mjs';
import { validParty } from './studio-party.mjs';
import { byId,openCell } from './studio-world.mjs';
import { hasPass,maxHP } from './studio-play.mjs';
import { maxMP } from './studio-combat.mjs';

// Each exported game revision has its own set of save slots. Only save at rest,
// so no pending dialogue handler or battle animation has to be serialised.
export function gameSlots(p,serial,path){
  let id=0;
  for(let i=0;i<serial.length;i++)id=(Math.imul(id,31)+serial.charCodeAt(i))>>>0;
  const prefix='dq1editor:player:1:'+path+':'+serial.length+':'+id+':';
  function valid(s){
    if(!s||!validActors(p,s)||!validParty(p,s)||s.battle||s.dialog||!Number.isInteger(s.i)||!Number.isInteger(s.level)||s.level<1||s.level>30)return false;
    if(!['flags','items','met','won','opened','paid','owned'].every(a=>Array.isArray(s[a])&&s[a].every(v=>typeof v==='string')))return false;
    if(!['steps','gold','xp','seed','hp','mp'].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0))return false;
    if(p.scenario&&(!Array.isArray(s.completed)||!Array.isArray(s.counters)||!s.counters.every(v=>Array.isArray(v)&&typeof v[0]==='string'&&Number.isInteger(v[1]))))return false;
    return s.hp>0&&validUnits(p,s)&&(s.units||s.hp<=maxHP(s.level)&&s.mp<=maxMP(s.level))&&openCell(byId(p,s.map)?.cells[s.i],hasPass(s));
  }
  return {
    list(){
      return [1,2,3].map(i=>{
        try{
          const record=JSON.parse(localStorage.getItem(prefix+i));
          const state=record?.state;
          if(state&&!p.members&&state.party===undefined)Object.assign(state,{party:[],trail:[],actors:[]});
          if(valid(record?.state)&&Number.isSafeInteger(record.time))return record;
        }catch{}
        return null;
      });
    },
    save(index,s){
      if(!valid(s))throw Error('移動・会話・戦闘が終わってから記録してください。');
      try{localStorage.setItem(prefix+index,JSON.stringify({state:s,time:Date.now()}))}
      catch{throw Error('このブラウザーでは記録できません。空き容量と保存設定を確認してください。')}
    }
  };
}
