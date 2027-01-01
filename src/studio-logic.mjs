import { storyTick } from './studio-story.mjs';
// Choice edges are traversed only on a player action, even in a cyclic graph.
export function checkTree(nodes){
  if(!Array.isArray(nodes)||nodes.length>64)throw Error('会話は64場面までです。');
  for(const [i,n] of nodes.entries()){
    if(!n||typeof n.say!=='string'||!n.say.trim()||!Array.isArray(n.answers)||n.answers.length>6)
      throw Error('場面 '+(i+1)+' の台詞と選択肢を確認してください。');
    for(const a of n.answers){
      if(!a||typeof a.label!=='string'||!a.label.trim()||typeof a.need!=='string'||typeof a.flag!=='string'||
         !Number.isInteger(a.to)||a.to < -1||a.to>=nodes.length)throw Error('場面 '+(i+1)+' の選択肢または移動先が不正です。');
    }
  }
  return nodes;
}
export function unseenNodes(nodes){
  const seen=new Set(nodes.length?[0]:[]);
  for(const i of seen)for(const a of nodes[i].answers)if(a.to!==-1)seen.add(a.to);
  return nodes.map((_,i)=>i).filter(i=>!seen.has(i));
}
export function answers(s){
  return s.dialog?.[s.node]?.answers.filter(a=>!a.need||s.flags.includes(a.need))||[];
}
export function speak(s,tree){
  if(!tree?.length)return;
  s.dialog=structuredClone(tree);s.node=0;
  s.message+='　'+tree[0].say;
}
export function choose(s,index,p){
  if(!s.dialog)return;
  const picked=answers(s)[index];
  answerNode(s,index);
  if(picked)storyTick(p,s,'choice',s.speaker);
}
function answerNode(s,index){
  if(!s.dialog)return;
  const a=answers(s)[index];
  if(!a&&index!==-1)return;
  if(a?.flag&&!s.flags.includes(a.flag))s.flags.push(a.flag);
  if(!a||a.to===-1){
    s.dialog=null;s.node=0;s.message='話を終えました。';return;
  }
  s.node=a.to;s.message=s.dialog[s.node].say;
}
