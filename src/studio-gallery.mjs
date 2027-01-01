import {artKey,artKinds,artTime,stageBase,readArtwork,includeMedia,gameArtwork,missingArtwork,skyKey,motionKey,townKey} from './studio-library.mjs';
import {idOf,note} from './studio-world.mjs';
import {monster} from './studio-combat.mjs';
import {paintEncounter} from './studio-battle-view.mjs';

export function makeGallery(data,redraw){
  let lib,ready;
  const cache=new Map();
  if(data.textContent)lib=JSON.parse(data.textContent);
  data.textContent='';
  async function load(){
    if(lib)return lib;
    return ready??=readArtwork(async path=>{
      const r=await fetch('./'+path);
      if(!r.ok)throw Error(path+' の読込に失敗しました。');
      return r.json();
    }).then(value=>{lib=value;redraw();return lib}).catch(err=>{ready=null;throw err});
  }
  async function forGame(project,progress){
    await load();
    const missing=missingArtwork(project,lib);
    if(missing.length)throw Error('参照できない素材 '+missing.slice(0,3).join('、'));
    return includeMedia(gameArtwork(lib,project),async path=>{
      if(lib.media)return lib.media[path];
      const r=await fetch('./'+path);
      if(!r.ok)throw Error(path+' が見つかりません。');
      const bytes=new Uint8Array(await r.arrayBuffer());
      let str='';
      for(let i=0;i<bytes.length;i+=32768)str+=String.fromCharCode(...bytes.subarray(i,i+32768));
      return btoa(str);
    },progress);
  }
  function imageOf(key){
    const path=lib?.entries[key]?.path;
    if(!path)return;
    if(cache.has(path))return cache.get(path);
    const im=new Image();cache.set(path,im);
    im.onload=redraw;
    im.onerror=()=>{cache.delete(path);document.getElementById('notice').textContent='画像の読込に失敗しました。'+path};
    if(lib.media){
      const b=lib.media[path];
      if(!b)return;
      im.src='data:image/'+(b.startsWith('UklG')?'webp':'png')+';base64,'+b;
    }else im.src='./'+path;
    return im;
  }
  function draw(g,key,x=0,y=0,w=24,h=24,time=0){
    if(!lib||!key)return false;
    const k=time?artTime(lib,key,time):key,im=imageOf(k);
    if(!im?.naturalWidth)return false;
    g.imageSmoothingEnabled=k.startsWith('render:')||k.startsWith('extra:');
    g.drawImage(im,...(lib.entries[k].rect||[0,0,im.naturalWidth,im.naturalHeight]),x,y,w,h);
    return true;
  }
  function base(g,m,i,fallback,clock){
    const k=stageBase(m,i);
    if(!draw(g,k,0,0,24,24,clock))fallback();
  }
  function ornament(g,m,i,clock){
    const key=m.studioArt?.props?.[i];
    if(key)draw(g,key,0,0,24,24,clock);
  }
  function actor(g,p,m,i,s,clock,dir,frame=0){
    const e=m.cells[i].event,art=m.studioArt,k=JSON.stringify([idOf(m),i]);
    if(!e)return true;
    if(e.type==='boss'&&s?.won.includes(k))return true;
    let key=art?.events?.[i];
    if(!key&&e.type==='boss')key=monster(p,note(p,m,i)?.foe).art;
    if(!key&&art?.theme){
      if(e.type==='chest')key=artKey('objects',s?.opened.includes(k)?'chest_open':'chest_closed');
      else if(e.type==='npc')key=artKey('villager','villager_down_0');
      else if(['warp','stairs'].includes(e.type)){
        if(['town','castle','cave'].includes(m.cells[i].terrain))return true;
        key=artKey('warp','warp_light_f0');
      }else if(['inn','shop','sign','healer'].includes(e.type))key=townKey(e.type==='sign'?'sign':e.type+'_sign');
    }
    if(!key&&e.type==='npc'&&p.scenario)key=artKey('villager','villager_down_0');
    if(!key)return false;
    if(dir&&e.type==='npc'){
      const oriented=key.replace(/_(up|down|left|right)_[01]$/,'_'+({N:'up',S:'down',E:'right',W:'left'})[dir]+'_'+frame);
      if(lib?.entries[oriented])key=oriented;
    }
    const figure=lib?.sets[key.split(':')[0]]?.kind==='characters';
    if(figure)return draw(g,key,-3,-6,30,30);
    const boss=e.type==='boss';
    return boss?draw(g,key,-5,-10,34,34):draw(g,key,0,0,24,24,clock);
  }
  function heroSprite(g,p,m,s,pose){
    if(!m.studioArt?.theme&&!p.heroArt)return false;
    const dir=({S:'down',N:'up',W:'left',E:'right'})[s.dir];
    let key=p.heroArt;
    if(!key)key=pose==='item'?artKey('hero-item-use','hero_item_use_'+dir):pose==='walk'?artKey('hero','hero_'+dir+'_'+s.steps%2):artKey('hero-idle','hero_idle_'+dir);
    else if(/_(down|up|left|right)_[01]$/.test(key)){
      const facing=key.replace(/_(down|up|left|right)_[01]$/,'_'+dir+'_'+(pose==='walk'?s.steps%2:0));
      if(lib?.entries[facing])key=facing;
    }
    return draw(g,key,-4,-8,32,32);
  }
  function battle(canvas,m,f,cell){
    const chosen=m.studioArt?.backdrop;
    const bg=chosen||skyKey(({dungeon:'cave_dungeon',castle:'castle_interior'})[m.metadata.type]||
      (['forest','desert','swamp','mountain'].includes(cell.terrain)?cell.terrain:'field'));
    if(f.foes&&lib){
      canvas.width=800;canvas.height=400;
      const g=canvas.getContext('2d'),n=f.foes.length,size=Math.min(286,740/n);
      draw(g,bg,0,-110,800,600);
      f.foes.forEach((a,j)=>{
        if(!a.hp)return;
        const key=a.art||'pixel:'+({wing:'glass_bat',beast:'root_jackal',shell:'quarry_beetle',wisp:'brass_wisp'})[a.shape];
        const x=(j+.5)*800/n,y=315+(j%2)*24;
        g.fillStyle='#07101f88';g.beginPath();g.ellipse(x,y-4,size*.38,13,0,0,Math.PI*2);g.fill();
        draw(g,key,x-size/2,y-size,size,size);
        if(n>1){
          g.fillStyle='#0c2436';g.beginPath();g.arc(x,y+22,16,0,Math.PI*2);g.fill();
          g.textAlign='center';g.font='bold 20px sans-serif';g.fillStyle='#ffdf99';g.fillText(String.fromCharCode(65+j),x,y+29);
        }
      });
      canvas.dataset.backdrop=bg;return;
    }
    if(!lib||(!chosen&&!f.art&&!m.studioArt?.theme))return paintEncounter(canvas,f.shape,cell.terrain,m.metadata.type==='dungeon');
    const g=canvas.getContext('2d');
    canvas.width=640;canvas.height=420;
    const key=f.art||'pixel:'+({wing:'glass_bat',beast:'root_jackal',shell:'quarry_beetle',wisp:'brass_wisp'})[f.shape];
    const size=f.boss?300:214;
    if(key.startsWith('render:')||key.startsWith('extra:')){
      draw(g,bg,0,-38,640,480);
      g.fillStyle='#0b1420bb';g.fillRect(0,0,640,420);
      g.fillStyle='#e4c685';g.fillRect(115,5,410,410);
      draw(g,key,117,7,406,406);canvas.dataset.art=key;canvas.dataset.backdrop=bg;return;
    }
    draw(g,bg,0,-38,640,480);
    g.fillStyle='#09152688';g.beginPath();g.ellipse(320,337,size*.4,15,0,0,Math.PI*2);g.fill();
    draw(g,key,320-size/2,345-size,size,size);
    canvas.dataset.art=key;canvas.dataset.backdrop=bg;
  }
  function effect(key,host){
    const t=lib?.entries[key];
    if(!t||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const canvas=document.createElement('canvas');canvas.className='studioEffect';canvas.width=canvas.height=240;
    host.querySelector('.studioEffect')?.remove();host.append(canvas);
    const g=canvas.getContext('2d'),start=performance.now();
    const tick=now=>{
      const dt=now-start,frame=artTime(lib,key,dt,true);
      if(!frame||dt>1400||!canvas.isConnected){canvas.remove();return}
      g.clearRect(0,0,240,240);draw(g,frame,0,0,240,240);requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);return canvas;
  }
  const borders=new Map();
  function frame(element,size){
    if(!size){element.style.borderImage='';element.style.borderWidth='';return}
    if(!lib)return;
    if(!borders.has(size)){
      const im=imageOf(artKey('ui-basic','window_center',size));
      if(!im?.naturalWidth){im?.addEventListener('load',()=>frame(element,size),{once:true});return}
      const canvas=document.createElement('canvas');canvas.width=canvas.height=3*size;
      const g=canvas.getContext('2d');
      ['nw','n','ne','w','center','e','sw','s','se'].forEach((k,i)=>draw(g,artKey('ui-basic','window_'+k,size),i%3*size,Math.floor(i/3)*size,size,size));
      borders.set(size,canvas.toDataURL());
    }
    element.style.borderWidth='10px';
    element.style.borderImage='url("'+borders.get(size)+'") '+size+' fill stretch';
  }
  return {load,imageOf,draw,base,ornament,actor,heroSprite,battle,effect,frame,forGame,get data(){return lib}};
}

// Draw just the visible page of thumbnails, including loops defined by the manifest.
export function browseArt(gallery,ui){
  const lib=gallery.data,root=ui.root,el=id=>root.querySelector('#'+id);
  const all=Object.entries(lib.entries).map(([key,t])=>{
    const [set,id]=key.split(':'),group=lib.sets[set];
    return {key,t,set,id,group,search:[key,t.label,group.name].join(' ').toLowerCase()};
  });
  function options(node,obj){
    node.replaceChildren();
    for(const [id,label] of Object.entries(obj))node.add(new Option(label,id));
  }
  const size=24;
  let page=0,chosen='',tiles=[];
  const kind=el('artKind'),sets=el('artSets'),target=el('artTarget'),bind=el('artBind');
  options(kind,{'':'全種類',...artKinds});
  function targets(){
    const modes={ground:'このマスの地面',props:'このマスに重ねる',terrain:'地図内の同じ地形',events:'このマスの仕掛け',hero:'主人公',foe:'戦闘の敵',backdrop:'この地図の戦闘背景',spell:'魔法の演出',badge:'旅の記録のマーク'};
    if(!ui.event)delete modes.events;
    options(target,modes);
    const preferred={characters:ui.event?'events':'hero',objects:'props',monsters:'foe',effects:'spell',backgrounds:'backdrop',ui:'badge'};
    target.value=preferred[kind.value]||'ground';binding();
  }
  function binding(){
    const list=target.value==='foe'?ui.foes:target.value==='spell'?ui.spells:null;
    bind.hidden=!list;options(bind,list||{});
    if(target.value==='foe'&&ui.foe)bind.value=ui.foe;
    detail();
  }
  function detail(){
    const prior=ui.current(target.value,bind.value);
    el('artRemove').disabled=!prior;
    el('artLabel').textContent=chosen?lib.entries[chosen].label+' ・ '+chosen.split(':')[1]:
      prior?'現在　'+(lib.entries[prior]?.label||prior):'絵を選んでください';
    el('artBrush').hidden=!['ground','props'].includes(target.value);
    el('artBrush').disabled=!chosen;
    el('artApply').disabled=!chosen||(!bind.hidden&&!bind.value);
  }
  function list(){
    const q=el('artFind').value.toLowerCase().trim().split(/\s+/);
    const items=all.filter(v=>(!kind.value||kind.value===v.group.kind)&&(!sets.value||sets.value===v.set)&&q.every(term=>v.search.includes(term)));
    const pages=Math.max(1,Math.ceil(items.length/size));
    page=Math.max(0,Math.min(pages-1,page));
    const grid=el('artGrid');grid.replaceChildren();tiles=[];chosen='';detail();
    el('artPage').textContent=items.length+' 点　'+(page+1)+' / '+pages;
    el('artPrev').disabled=!page;el('artNext').disabled=page===pages-1;
    if(!items.length)grid.textContent='該当なし。検索語か絞り込みを変えてください。';
    for(const v of items.slice(page*size,page*size+size)){
      const b=document.createElement('button'),cv=document.createElement('canvas'),label=document.createElement('span');
      const [,,w,h]=v.t.rect||[0,0,1,1];
      cv.width=96;cv.height=Math.round(96*h/w);
      label.textContent=(v.t.frames?'▶ ':'')+v.t.label;
      b.dataset.asset=v.key;b.title=v.group.name+' / '+v.id;
      b.append(cv,label);grid.append(b);tiles.push([cv,v.key]);
      b.onclick=()=>{
        grid.querySelector('[aria-pressed=true]')?.removeAttribute('aria-pressed');
        chosen=v.key;b.setAttribute('aria-pressed','true');
        el('artDetail').textContent=b.title;detail();
      };
    }
    grid.scrollTop=0;paint();
  }
  function paint(){
    for(const [cv,key] of tiles){
      const g=cv.getContext('2d');g.clearRect(0,0,cv.width,cv.height);
      gallery.draw(g,key,0,0,cv.width,cv.height,performance.now());
    }
  }
  const reset=()=>{page=0;el('artDetail').textContent='';list()};
  kind.onchange=()=>{
    const groups=Object.fromEntries(Object.entries(lib.sets).filter(([,s])=>!kind.value||kind.value===s.kind).map(([id,s])=>[id,s.name]));
    options(sets,{'':'全セット',...groups});el('artFind').value='';targets();reset();
  };
  bind.onchange=detail;target.onchange=binding;sets.onchange=reset;el('artFind').oninput=reset;
  el('artPrev').onclick=()=>{page--;list()};el('artNext').onclick=()=>{page++;list()};
  el('artBrush').onclick=()=>ui.paint(target.value,chosen);
  el('artApply').onclick=()=>ui.set(target.value,bind.value,chosen);
  el('artRemove').onclick=()=>ui.set(target.value,bind.value,'');
  kind.onchange();
  const timer=setInterval(()=>{
    if(!root.isConnected||!root.closest('dialog')?.open){clearInterval(timer);return}
    paint();
  },140);
}
