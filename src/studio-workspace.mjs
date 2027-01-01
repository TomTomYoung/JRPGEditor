import { checkMap,idOf,byId,readProject,writeProject } from './studio-world.mjs';
import { storyIssues } from './studio-story.mjs';
import { offlineTools } from './studio-offline.mjs';

// A tool owns one domain. Never substitute its stale copy of the other domain.
export function applyWorkspaceMap(project,current,domain,source,add=false){
  const p=structuredClone(project), draft=checkMap(structuredClone(source));
  const before=byId(p,idOf(current));
  if(!before)throw Error('編集中の地図が見つかりません。');
  let dest=before;
  if(add){
    if(byId(p,idOf(draft)))throw Error('同じ地図IDがあります。地図詳細で別のIDを指定してください。');
    p.maps.push(draft);dest=draft;
  }else{
    if(before.size.width!==draft.size.width||before.size.height!==draft.size.height)
      throw Error('地図の大きさが違います。元の地図を残すには、別の地図IDを付けて「別の地図として追加」を使います。');
    if(domain==='image'){
      // The layer editor serializes even empty transparent cells into PNGs.
      for(let i=0;i<draft.visual.cells.length;i++){
        const cell=draft.visual.cells[i],old=before.visual.cells[i];
        if(!cell.layers.length&&!old.layers.length&&!old.baked){
          // Keep optional fields absent for untouched cells in earlier Studio projects.
          draft.visual.cells[i]=old;
        }
      }
      dest.visual=draft.visual;
    }else if(domain==='map'){
      if(idOf(before)!==idOf(draft))throw Error('別の地図IDです。「別の地図として追加」を使うか、元のIDに戻してください。');
      for(let i=0;i<before.cells.length;i++){
        const a=before.cells[i].event,b=draft.cells[i].event;
        if(a?.type!==b?.type){
          p.notes=p.notes.filter(n=>n.map!==idOf(before)||n.i!==i);
          if(before.studioArt?.events)delete before.studioArt.events[i];
        }
      }
      dest.metadata=draft.metadata;dest.gameplay=draft.gameplay;dest.cells=draft.cells;
      if(draft.studioTiles){
        if(Object.keys(draft.studioTiles.cells).length)dest.studioTiles=draft.studioTiles;
        else delete dest.studioTiles;
      }
    }else throw Error('編集する種類が不正です。');
  }
  readProject(p);writeProject(p);
  const known=new Set(storyIssues(project).map(x=>x.text));
  const problem=storyIssues(p).find(x=>!known.has(x.text));
  if(problem)throw Error('物語の参照先を確認してください。'+problem.text);
  return {project:p,map:dest};
}

const studioSpaces={map:'map.html',image:'editor.html',tiles:'tileset.html',assets:'assets.html',
  preview:'unified-preview.html',regions:'minimum-maps.html',guide:'start.html'};
export function setupWorkspace({payload,media,current,selection,backdrop,canSwitch,apply,refresh}){
  const el=id=>document.getElementById(id), buttons=[...el('workspaceNav').querySelectorAll('button')];
  const root=el('workspace'),frames=el('workFrames'),actions=el('workActions'),info=el('toolMessage');
  const sessions=new Map();
  let active=null,busy=false,homeScroll=0,offline;
  function status(s,bad=false){info.textContent=s;info.classList.toggle('problem',bad)}
  function command(id,name,fn,primary=false){
    const b=document.createElement('button');
    b.id=id;b.textContent=name;b.classList.toggle('main',primary);
    b.onclick=()=>task(fn);actions.append(b);
  }
  async function task(fn){
    if(busy)return;
    busy=true;actions.inert=true;frames.inert=true;
    try{await fn()}catch(e){status(e.message||String(e),true)}
    finally{busy=false;actions.inert=false;frames.inert=false}
  }
  function activate(s){
    if(!active&&s)homeScroll=scrollY;
    active=s;
    document.body.classList.toggle('inTools',!!s);
    root.hidden=!s;
    for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.space===(s?.type||'home'));
    for(const t of sessions.values())t.frame.hidden=t!==s;
    if(!s){refresh();window.scrollTo(0,homeScroll);return}
    el('toolName').textContent=s.frame.title;
    actions.replaceChildren();status('');
    if(['map','image','preview'].includes(s.type)){
      command('workLoad','作品から再読込',()=>loadCurrent(s));
      if(s.type!=='image')command('workAdd','別の地図として追加',()=>send(s,true));
      if(s.type!=='preview')command('workApply','作品に反映',()=>send(s,false),true);
    }
    if(s.type==='tiles'){
      const picker=document.createElement('select');
      picker.id='tileDocs';picker.setAttribute('aria-label','作業中の部品セット');
      picker.add(new Option('部品の作成・読込',''));
      for(const doc of sessions.values())if(doc.type==='tiles'&&doc.query){
        const params=new URLSearchParams(doc.query);
        picker.add(new Option(params.get('asset')+' / #'+params.get('tile'),doc.query));
      }
      picker.value=s.query;
      picker.onchange=()=>task(()=>openTool('tiles',picker.value,true));
      if(picker.options.length>1)actions.append(picker);
      status('定義と部品画像をまとめて地図詳細へ送れます。');
      command('useParts','地図詳細で使う',()=>useTiles(s),true);
    }
    if(s.type==='guide')status('下の案内から各ツールに移れます。');
    if(s.type==='assets')status('素材を選び、部品の編集やPNG保存ができます。');
    if(s.type==='regions')status('最小構成と地形・状態を切り替えて確認できます。');
  }
  function tell(s){
    if(!s.base)return;
    const conflict=s.base!==JSON.stringify(current());
    status(conflict?'作品側で地図が変わりました。下書きを保存してから再読込してください。':
      '「'+current().metadata.name+'」'+(s.type==='preview'?'を確認中':s.type==='image'?
      'の画像レイヤーを編集中。地形や仕掛けは保持されます。':'の下書きです。編集後に「作品に反映」を押してください。'),conflict);
  }
  async function loadCurrent(s){
    status('地図を読み込んでいます…');
    const original=structuredClone(current());
    await s.api.load(original,selection(),s.type==='image'?backdrop(original):null);
    s.base=JSON.stringify(original);s.source=original;s.retile=false;
    tell(s);
  }
  async function send(s,add){
    if(!add&&s.base!==JSON.stringify(current()))throw Error('作品側が更新されています。下書きを保存してから再読込してください。');
    const data=structuredClone(await s.api.read());
    if(s.type==='map'){
      const replace=add||s.retile||s.source.gameplay.tileset!==data.gameplay.tileset;
      const tiles=(!replace&&current().studioTiles)?structuredClone(current().studioTiles):{cells:{},images:{},animations:{}};
      const changed=[];
      data.cells.forEach((cell,i)=>{
        if(replace||s.source.cells[i]?.tile_id!==cell.tile_id){
          changed.push([i,cell.tile_id]);delete tiles.cells[i];
        }
      });
      const {images,animations}=s.api.tileImages(changed.map(pair=>pair[1]));
      Object.assign(tiles.images,images);
      for(const [i,id] of changed)if(images[id]){
        tiles.cells[i]=id;
        if(animations[id])tiles.animations[id]=animations[id];else delete tiles.animations[id];
      }
      const bases=new Set(Object.values(tiles.cells)),used=new Set(bases);
      for(const [id,a] of Object.entries(tiles.animations)){
        if(!bases.has(Number(id)))delete tiles.animations[id];
        else for(const frame of a.frames)used.add(frame);
      }
      for(const id of Object.keys(tiles.images))if(!used.has(Number(id)))delete tiles.images[id];
      data.studioTiles=tiles;
    }
    if(!add&&s.base!==JSON.stringify(current()))throw Error('地図が変わりました。再読込してください。');
    apply(s.type,data,add);
    if(s.type!=='preview'){s.base=JSON.stringify(current());s.source=structuredClone(current());s.retile=false}
    activate(null);
  }
  async function useTiles(s){
    const {definition,png}=await s.api.tiles();
    const m=await openTool('map');
    if(!m.source)throw Error('地図を再読込してください。');
    await m.api.installTiles(definition,png);
    m.retile=true;status('部品を読み込みました。地図に塗って「作品に反映」を押してください。');
  }
  function connect(s){
    const w=s.frame.contentWindow,d=w.document;
    const css=d.createElement('style');
    css.textContent='.dq-nav,.introStudio{display:none!important}.dq-help .dq-intro{padding:5px 12px}.dq-intro>p{margin:0}.dq-start .introStudio+h2{display:none}';
    d.head.append(css);
    if(payload)for(const a of d.querySelectorAll('a[href^="doc/"]'))a.hidden=true;
    if(s.type==='guide'){
      d.getElementById('sendGuide').hidden=false;
      d.getElementById('playGuide').textContent='「作品編集」で仲間や物語を設定し、「試し歩き」で確認します。「ゲーム出力」で遊べるHTMLを作れます。';
      d.getElementById('recordGuide').textContent='地図詳細に書いた識別名だけでは、会話文や戦闘の中身は決まりません。「作品編集」に戻り、対象のマスとイベントの設定を確認します。';
      d.getElementById('draftGuide').textContent='タブを移っても下書きは残ります。地図詳細と画像・レイヤーの変更は「作品に反映」で保存対象になります。作品が変わったら、下書きの保存後に「作品から再読込」を押してください。ブラウザーを閉じる前に作品と作業中のファイルを保存してください。';
      const sub=d.querySelector('.introStudio+h2+p');
      if(sub)sub.textContent='地図・画像は作品から読み込まれます。編集後は「作品に反映」を押してください。部品や元画像のファイルは各ツールで保存します。';
    }
    d.addEventListener('click',e=>{
      const a=e.target.closest('a[href]');
      if(!a||a.hasAttribute('download')||a.getAttribute('href').startsWith('#'))return;
      const url=new URL(a.href),name=url.pathname.split('/').pop();
      const type=Object.keys(studioSpaces).find(k=>studioSpaces[k]===name);
      if(!type)return;
      e.preventDefault();
      task(async()=>{
        const t=await openTool(type,url.search);
        if(url.hash){
          const target=t.frame.contentDocument.getElementById(decodeURIComponent(url.hash.slice(1)));
          if(target){
            for(let n=target;n;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;
            if(target.matches('button[data-mode]'))target.click();
            target.scrollIntoView({block:'center'});target.focus({preventScroll:true});
          }
        }
      });
    });
    w.studioPreview=text=>task(async()=>{
      const t=await openTool('preview');
      await t.api.load(JSON.parse(text));t.base=null;
      status('下書きの統合データを表示しています。作品への反映は編集タブで行います。');
    });
    s.api=w.studioTool;
    if(['image','map','preview','tiles'].includes(s.type)&&!s.api)throw Error('編集機能を読み込めませんでした。タブを選び直してください。');
  }
  async function openTool(type,query='',exact=false){
    if(!active&&!canSwitch())return;
    if(type==='home'){activate(null);return}
    const key=type+query;
    let s=sessions.get(key);
    if(!exact&&!query&&type==='tiles')s=[...sessions.values()].reverse().find(t=>t.type==='tiles'&&t.last)||s;
    if(type==='tiles')for(const v of sessions.values())if(v.type==='tiles')v.last=v===s;
    if(s){activate(s);tell(s);return s}
    const frame=document.createElement('iframe');
    frame.title=buttons.find(b=>b.dataset.space===type).textContent.trim();
    frame.dataset.workspace=type;
    s={type,frame,query,last:true};sessions.set(key,s);
    activate(s);status('読み込み中…');
    try{
      const ready=new Promise((yes,no)=>{
        frame.onload=()=>yes();frame.onerror=()=>no(Error('ツールを開けません。'));
      });
      if(payload){
        offline??=offlineTools(JSON.parse(payload),media);
        offline(frame,studioSpaces[type],query);
      }else frame.src='./'+studioSpaces[type]+query;
      frames.append(frame);
      await ready;connect(s);
    }catch(e){frame.remove();sessions.delete(key);throw e}
    if(['image','map','preview'].includes(type))await loadCurrent(s);else activate(s);
    return s;
  }
  for(const b of buttons)b.onclick=()=>task(()=>openTool(b.dataset.space));
  el('workBack').onclick=()=>task(()=>openTool('home'));
}
