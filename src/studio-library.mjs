// Studio stores stable asset keys. Never treat a value from a project as a URL.
export const artKey=(set,name,size=32)=>set+'-generated-r001-'+size+':'+name;
export const landscapeKey=name=>artKey('overworld-integrated',name);
export const townKey=name=>artKey('town',name);
export const artKinds={tilesets:'地形・建物',characters:'人物',objects:'小物・灯り',monsters:'モンスター',backgrounds:'戦闘背景',effects:'効果',ui:'画面・状態'};
export const artVariants={pixel:'ドット',large:'拡大 640',render:'高精細 640',extra:'別案・未割当'};
const artNames='苔もち 火の粉蛾 茨の実 岩かじり 錆びた従者 骨がらす 泥とかげ 水晶小鬼 灯りなめくじ 嵐ぶよ 根っこ狼 採石甲虫 灰の僧 墓場だけ 雨葦の蛇 真鍮の精 宵の盗賊 角もぐら 沼がに 硝子こうもり 根の魔女 墓守犬 窯の巨兵 霜の胞子 鉄がえる 風の歌姫 面盗人 地下の番人 塩竜 鏡もち 炎の騎士 茨の竜 月角獣 雷神像 虚ろ蟷螂 墓地の巫女 溶岩いのしし 水晶の翼 沼の巨人 日食の巨神'.split(' ');
export function skyKey(name){
  return artKey(['field','forest','cave_dungeon'].includes(name)?'battle-background-basic':'battle-background-remaining',name,640);
}
export function motionKey(name){
  const group=['physical_hit','fire','heal'].includes(name)?'basic':['ice','lightning','poison'].includes(name)?'elements':
    ['buff','debuff'].includes(name)?'status':'fullbody';
  return artKey('battle-effect-'+group,name+'_f0',group==='fullbody'?160:64);
}
function artCaption(t){
  const labels={field:'草原',forest:'森林',desert:'砂漠',mountain:'山',swamp:'沼',cave_dungeon:'洞窟',castle_interior:'城内',
    physical_hit:'打撃',fire:'炎',heal:'回復',ice:'氷',lightning:'雷',poison:'毒',buff:'強化',debuff:'弱化',warp_fullbody:'全身ワープ',level_up:'レベルアップ',
    status_poison:'毒',status_sleep:'眠り',status_silence:'沈黙',status_curse:'呪い',status_buff:'強化',status_debuff:'弱化',
    cursor_right:'カーソル',menu_arrow_up:'上矢印',menu_arrow_down:'下矢印',selection_marker:'選択枠',chest_closed:'宝箱・閉',chest_open:'宝箱・開',
    warp_marker:'転移マーク',quest_object_generic:'依頼の品'};
  const match=t.name.match(/^(.+)_f(\d+)$/);
  if(match&&labels[match[1]])return labels[match[1]]+' '+(Number(match[2])+1);
  return labels[t.name]||t.note?.split(' / ')[0]||t.name;
}
export async function readArtwork(json){
  const catalog=await json('assets/catalog.json'),sets={},entries={},roster=[];
  const [large,rendered]=await Promise.all(['large','rendered'].map(v=>json('assets/monsters/'+v+'/manifest.json')));
  const pending=catalog.collections.slice(),loaded=new Map();
  await Promise.all(Array.from({length:6},async()=>{
    while(pending.length){
      const c=pending.shift();
      loaded.set(c.id,await json(c.manifest));
    }
  }));
  for(const c of catalog.collections){
    const m=loaded.get(c.id);
    if(m.monsters){
      const labels=new Map(m.monsters.map((v,i)=>[v.id,artNames[i]||v.name]));
      for(const [variant,rows] of Object.entries({pixel:m.monsters,large:large.monsters,render:rendered.entries,extra:rendered.extras})){
        sets[variant]={kind:'monsters',name:'魔物 / '+artVariants[variant]};
        for(const v of rows){
          const id=v.id||v.path.split('/').pop().split('.')[0],path=v.approved_path||v.path;
          const name=labels.get(id)||({ember_imp_variant:'残り火の鬼',plague_moth_shaman:'蛾の祈祷師'})[id]||id;
          entries[variant+':'+id]={path,label:name,rect:null};
          if(variant==='pixel')roster.push({id,name});
        }
      }
      continue;
    }
    const dir=c.manifest.slice(0,c.manifest.lastIndexOf('/')+1),path=dir+m.atlas.image;
    const kind=dir.split('/')[dir.includes('/battle/')?2:1];
    sets[c.id]={kind,name:c.name};
    const keys=new Map();
    for(const t of m.tiles){
      const r=t.rect,k=c.id+':'+t.name;
      if(entries[k]||!r||r.x<0||r.y<0||r.x+r.w>m.atlas.width||r.y+r.h>m.atlas.height)throw Error('素材の範囲または名前が不正です '+k);
      keys.set(t.id,k);
      entries[k]={path,rect:[r.x,r.y,r.w,r.h],label:artCaption(t)};
    }
    for(const anim of m.animations||[]){
      const frames=anim.frames.map(id=>keys.get(id));
      if(frames.some(k=>!k))throw Error('動画のコマが見つかりません '+anim.id);
      Object.assign(entries[frames[0]],{frames,ms:anim.durations_ms,loop:anim.loop});
    }
  }
  return {entries,sets,roster,count:catalog.collections.length};
}
export function registerRoster(world,library){
  const known=new Set(world.combat.foes.map(e=>e.id));
  const add=library.roster.filter(m=>!known.has('art_'+m.id));
  if(add.length+known.size>128)throw Error('敵の空き枠が足りません。既存の敵に絵だけ割り当てることもできます。');
  for(const {id,name} of add){
    const rank=Math.floor(library.roster.findIndex(m=>m.id===id)/4);
    world.combat.foes.push({id:'art_'+id,name,shape:'beast',art:'pixel:'+id,hp:8+rank*5,attack:4+rank,
      defense:1+Math.floor(rank/2),exp:4+rank*2,gold:3+rank,resist:0});
  }
  return add.length;
}
// Static atlas sheets are small. Exclude unused 640px portraits from game exports.
export function gameArtwork(lib,project){
  const requested=new Set(),entries={};
  function scan(x){
    if(typeof x==='string')requested.add(x);
    else if(x&&typeof x==='object')Object.values(x).forEach(scan);
  }
  scan(project);
  for(const [key,t] of Object.entries(lib.entries)){
    if(!/^(large|render|extra):/.test(key)||requested.has(key))entries[key]=t;
  }
  return {...lib,entries,media:undefined};
}
export async function includeMedia(lib,read,progress){
  const media={},pending=Array.from(new Set(Object.values(lib.entries).map(t=>t.path)));
  const total=pending.length;let done=0;
  await Promise.all(Array.from({length:6},async()=>{
    while(pending.length){
      const path=pending.shift();
      media[path]=await read(path);
      if(!media[path])throw Error('画像が見つかりません '+path);
      progress?.(++done,total);
    }
  }));
  return {...lib,media};
}
export function checkLooks(p){
  function key(v){
    if(v!=null&&(typeof v!=='string'||!/^([a-zA-Z0-9_-]+:[a-zA-Z0-9_-]+)?$/.test(v)))throw Error('素材のIDを確認してください。');
  }
  for(const f of [p.enemy,...p.combat.foes,...p.combat.spells])key(f.art);
  key(p.heroArt);key(p.badge);
  if(p.frameSize!=null&&![16,32].includes(p.frameSize))throw Error('会話枠の寸法を確認してください。');
  for(const n of p.notes)if(n.exchange&&!(n.give&&n.need))throw Error('交換には渡す品と依頼品が必要です。');
  for(const m of p.maps){
    const a=m.studioArt;
    if(!a)continue;
    key(a.backdrop);
    for(const layer of ['ground','props','events','terrain']){
      for(const [i,value] of Object.entries(a[layer]||{})){
        if(layer==='terrain'?!/^[a-z]+$/.test(i):!/^\d+$/.test(i)||Number(i)>=m.cells.length)throw Error('素材の配置先を確認してください。');
        key(value);
      }
    }
  }
}
export function missingArtwork(p,lib){
  const missed=new Set();
  function check(v){if(v&&!Object.hasOwn(lib.entries,v))missed.add(v)}
  for(const f of [p.enemy,...p.combat.foes,...p.combat.spells])check(f.art);
  check(p.heroArt);check(p.badge);
  for(const m of p.maps){
    check(m.studioArt?.backdrop);
    for(const layer of ['ground','props','events','terrain'])Object.values(m.studioArt?.[layer]||{}).forEach(check);
  }
  return Array.from(missed);
}
export function artTime(lib,key,time,once=false){
  const item=lib.entries[key];
  if(!item?.frames)return key;
  const duration=item.ms.reduce((a,b)=>a+b,0);
  if(once&&time>=duration)return null;
  let t=time%duration;
  for(let i=0;i<item.frames.length;i++){t-=item.ms[i];if(t<0)return item.frames[i]}
  return key;
}
export function stageBase(m,i){
  const c=m.cells[i],t=c.terrain,a=m.studioArt;
  if(a?.ground?.[i]||a?.terrain?.[t])return a.ground?.[i]||a.terrain[t];
  if(!a?.theme)return '';
  const {x,y}=c,{width:w,height:h}=m.size,kind=m.metadata.type;
  const near=(x,y)=>x>=0&&y>=0&&x<w&&y<h?m.cells[y*w+x].terrain:'';
  const mask=[near(x,y-1),near(x+1,y),near(x,y+1),near(x-1,y)].reduce((n,k,b)=>k===t?n|(1<<b):n,0);
  const edge=String(mask).padStart(2,'0'),n=((x*13+y*61+x*y*7)^i*23)>>>0;
  if(t==='floor'){
    if(kind==='dungeon')return artKey('dungeon-floor-variation',['dungeon_floor','dungeon_floor_variant','dungeon_floor_worn'][n%3]);
    if(kind==='castle')return artKey('castle',n%4?'stone_floor':'stone_floor_variant');
    if(kind==='interior')return artKey('interior','wood_floor');
    return kind==='town'?townKey('stone_road_'+edge):landscapeKey('road_'+edge);
  }
  if(t==='wall'){
    if(kind==='castle'||kind==='dungeon')return artKey(kind,'wall_mask_'+edge);
    if(kind==='interior')return artKey('interior',(x===0||x===w-1||y===0||y===h-1)?'wall_wood_'+(y===0?'n':y===h-1?'s':'')+(x===0?'w':x===w-1?'e':''):'wall_fill');
    return townKey('house_wall_center');
  }
  if(t==='water')return landscapeKey('water_'+edge+'_f0');
  if(t==='grass')return artKey('grass-variation','grass_'+'abcd'[n%4]);
  if(t==='forest')return artKey('forest-variation',n%5?'forest':'forest_sparse');
  if(t==='mountain')return artKey('mountain-variation',['mountain','mountain_twin','mountain_ridge'][n%3]);
  if(t==='swamp')return 'overworld:swamp';
  if(t==='bridge')return landscapeKey(mask&5?'bridge_vertical':'bridge_horizontal_connected');
  return {castle:landscapeKey('castle_entrance'),town:landscapeKey('town_entrance'),cave:landscapeKey('cave_entrance'),desert:landscapeKey('desert_connected'),barrier:landscapeKey('barrier')}[t]||'';
}
