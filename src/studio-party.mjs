import { joinUnit,syncUnits,unitOf,replaceFallen } from './studio-growth.mjs';
import { artKey } from './studio-library.mjs';

export const memberRoles={soldier:'衛兵',mage:'魔術師',priest:'神官',merchant:'商人','villager-female':'町娘',villager:'村人',elder:'長老',child:'子ども',hero:'旅人'};
export const memberArt=(look,dir='S',frame=0)=>artKey(look,look.replaceAll('-','_')+'_'+({S:'down',N:'up',E:'right',W:'left'})[dir]+'_'+frame);
export const partyMembers=(p,s)=>(s.party||[]).map(id=>p.members?.find(a=>a.id===id)).filter(Boolean);
export const activeParty=(p,s)=>partyMembers(p,s).slice(0,3);
export function validateMembers(p){
  const ids=new Set();
  if(p.members===undefined)return;
  if(!Array.isArray(p.members)||p.members.length>64)throw Error('仲間は64人まで登録できます。');
  for(const m of p.members){
    if(!m||typeof m.id!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(m.id)||ids.has(m.id))throw Error('仲間のIDを確認してください。');
    ids.add(m.id);
    if(typeof m.name!=='string'||!m.name.trim()||m.name.length>48||typeof m.start!=='boolean'||!Object.hasOwn(memberRoles,m.look)||
      ![m.attack,m.defense,m.strength].every(v=>Number.isInteger(v)&&v>=0&&v<=999)||
      !['strike','mend'].includes(m.skill)||typeof m.command!=='string'||!m.command.trim()||m.command.length>48)
      throw Error('仲間の名前・姿・特技名と数値（0〜999）を確認してください。');
  }
}
export function setupParty(p,s){
  s.party=(p.members||[]).filter(a=>a.start).map(a=>a.id);
  s.trail=[];s.actors=[];
}
export function partyStep(s,dir){
  if(s.party?.length)s.trail=[{i:s.i,dir},...s.trail].slice(0,3);
}
export function partyChange(p,s,id,join){
  const a=p.members?.find(a=>a.id===id);
  if(!a||s.party.includes(id)===join)return '';
  if(join)s.party.push(id);
  else {s.trail.splice(s.party.indexOf(id),1);s.party=s.party.filter(k=>k!==id)}
  if(s.units){
    if(join)joinUnit(p,s,id);
    else{
      const u=unitOf(s,id);u.weapon=u.armor='';
    }
    replaceFallen(s);
  }
  return a.name+(join?s.party.length>3?'が控えに加わった。':'が仲間になった。':'が離脱した。');
}
export function swapParty(p,s,i,j){
  if(s.dialog||s.battle||!s.hp||!Number.isInteger(i)||!Number.isInteger(j)||!s.party[i]||!s.party[j]||i===j)return false;
  [s.party[i],s.party[j]]=[s.party[j],s.party[i]];
  if(s.units){
    syncUnits(s);
    if(!s.hp){
      [s.party[i],s.party[j]]=[s.party[j],s.party[i]];syncUnits(s);
      s.message='行動できる人物を1人以上残してください。';return false;
    }
  }
  s.message='隊列を変更しました。同行　'+activeParty(p,s).map(m=>m.name).join('、');
  return true;
}
export function validParty(p,s){
  return Array.isArray(s.party)&&s.party.length===new Set(s.party).size&&partyMembers(p,s).length===s.party.length&&
    Array.isArray(s.trail)&&s.trail.length<=3&&s.trail.every(t=>t&&Number.isInteger(t.i)&&t.i>=0&&t.i<p.maps.find(m=>m.metadata.map_id===s.map)?.cells.length&&['N','E','W','S'].includes(t.dir));
}
