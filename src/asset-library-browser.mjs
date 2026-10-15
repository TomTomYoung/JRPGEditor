import {REVIEW_FORMAT, REVIEW_LABELS, COLLECTION_PAGE_SIZE, collectionPage, filterAssets, reviewKey, reviewState, validateReviews, mergeReviews, editorLink} from './asset-library-model.mjs';
import {APP_ROOT, readCatalog, loadCollection, readImage, tileCanvas, fingerprint, saveJSON, saveURL, saveCanvas} from './asset-library-io.mjs';
import {resolveAnimationFrame} from './tileset-animation.mjs';
import {createLatestRequestCoordinator} from './latest-request.mjs';
const $=id=>document.getElementById(id);
const storageKey=`dq1editor:asset-reviews:v1:${new URL(APP_ROOT).pathname}`;
let catalog=null,bundle=null,selected=null,selectionCanvas=null,selectionFingerprint=null,selectionSerial=0;
let collectionPageIndex=0;
const collectionRequests=createLatestRequestCoordinator();
let reviewData={format:REVIEW_FORMAT,version:1,records:[]},storageLocked=false,reviewDirty=false;
let fingerprints=new Map(),tiles=new Map(),visibleItems=[],galleryDrawables=[],maskDrawables=[];
let elapsed=0,lastTick=0,raf=0,lastPaint=0,frameOverride=null;
function el(tag,text,className){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;}
function notice(text){$('notice').textContent=text;}
function error(text){$('loadError').hidden=!text;$('loadError').textContent=text;}
async function guarded(fn){try{await fn();}catch(e){if(e.name!=='AbortError')error(e.message);}}
function allowDiscard(){return !reviewDirty||confirm('まだ保存していない個人メモがあります。入力を破棄して移動しますか？');}
function readStorage(){
  try{const raw=localStorage.getItem(storageKey);if(raw)reviewData=validateReviews(JSON.parse(raw));$('storageStatus').textContent='このブラウザー内に保存します。';}
  catch(e){storageLocked=true;$('storageStatus').textContent='保存領域を読めません。既存データの上書きを止めました。メモの書き出し・初期化を確認してください。';}
}
function persist(){
  if(storageLocked){$('storageStatus').textContent='上書き保護中です。今回のメモはこのタブのみです。JSONを書き出してください。';return false;}
  try{localStorage.setItem(storageKey,JSON.stringify(reviewData));$('storageStatus').textContent='個人メモをこのブラウザー内に保存しました。';return true;}
  catch{$('storageStatus').textContent='保存領域に書き込めません。今回のメモはこのタブのみです。JSONを書き出してください。';return false;}
}
function recordFor(item){return reviewData.records.find(r=>reviewKey(r.collection,r.id)===reviewKey(bundle.collection.id,item.id));}
function selectCollectionButton(){
  for(const b of $('collections').children)b.setAttribute('aria-pressed',String(b.dataset.collection===bundle?.collection.id));
  $('currentCollection').textContent=bundle?`表示中: ${bundle.collection.name}`:'';
  $('showCurrentCollection').disabled=!bundle;
}
function collectionFilters(){return {query:$('collectionSearch').value,kind:$('collectionType').value};}
function renderCollections(){
  if(!catalog)return;
  const view=collectionPage(catalog.collections,{...collectionFilters(),page:collectionPageIndex});collectionPageIndex=view.page;
  $('collections').replaceChildren(...view.items.map(c=>{const b=el('button',c.name);b.type='button';b.dataset.collection=c.id;b.append(el('small',c.kind==='tileset'?'MAP CHIPS / ATLAS':'MONSTER SPRITES'));b.onclick=()=>guarded(()=>requestCollection(c));return b;}));
  $('collectionCount').textContent=`${view.total?view.start+1:0}–${view.end} / ${view.total}件（全${catalog.collections.length}件） · ${view.page+1}/${view.pageCount}ページ`;
  $('collectionPrevious').disabled=view.page===0;$('collectionNext').disabled=view.page+1>=view.pageCount;
  $('collectionEmpty').hidden=view.total>0;$('collections').scrollTop=0;selectCollectionButton();
}
function revealCollection(id){
  $('collectionSearch').value='';$('collectionType').value='';
  const index=catalog.collections.findIndex(c=>c.id===id);collectionPageIndex=Math.max(0,Math.floor(index/COLLECTION_PAGE_SIZE));renderCollections();
  // Reveal the selected button inside the list without scrolling the whole page.
  const list=$('collections'),button=[...list.children].find(b=>b.dataset.collection===id);
  if(button)list.scrollTop+=Math.max(0,button.getBoundingClientRect().bottom-list.getBoundingClientRect().bottom);
}
function fillSelect(node,options,value){node.replaceChildren(...options.map(([v,n])=>new Option(n,v)));node.value=value;}
function setStats(values){$('stats').replaceChildren(...values.map(([number,label])=>{const s=el('div',undefined,'stat');s.append(el('strong',String(number)),el('span',label));return s;}));}
function disableSelection(){
  selected=null;selectionCanvas=null;selectionFingerprint=null;selectionSerial++;reviewDirty=false;
  for(const id of ['savePNG','saveProject','saveJob','copyId'])$(id).disabled=true;
  $('reviewForm').disabled=true;$('editTile').hidden=true;$('selectedTitle').textContent='素材を選択してください';$('selectedMeta').textContent='';$('metadata').textContent='';$('assetTags').replaceChildren();$('animationSection').hidden=true;
  for(const id of ['selectedCanvas','repeatCanvas'])$(id).getContext('2d').clearRect(0,0,$(id).width,$(id).height);
}
function requestCollection(collection){
  if(!allowDiscard())return Promise.resolve(false);
  const request=collectionRequests.begin();
  return switchCollection(collection,request);
}
async function switchCollection(collection,request){
  notice(`${collection.name} を読み込んでいます…`);error('');$('gallery').classList.add('loading');$('reviewForm').disabled=true;
  try{
    const next=await loadCollection(collection,request.signal);if(!request.isCurrent())return;
    const nextTiles=new Map(),nextFingerprints=new Map();
    let hashWarning='';
    if(collection.kind==='tileset'){
      for(const item of next.items)nextTiles.set(String(item.id),tileCanvas(next,item));
      // Fingerprints are of decoded pixels, not atlas positions or compression bytes.
      try{await Promise.all(next.items.map(async item=>nextFingerprints.set(String(item.id),await fingerprint(nextTiles.get(String(item.id))))));}
      catch(e){hashWarning=e.message;}
    }
    if(!request.isCurrent())return;
    stopAnimation();elapsed=0;frameOverride=null;disableSelection();bundle=next;tiles=nextTiles;fingerprints=nextFingerprints;
    $('collectionTitle').textContent=collection.name;$('collectionKind').textContent=collection.kind==='tileset'?'TILESET / MAP CHIPS':'MONSTERS / CURRENT IMAGES';
    $('collectionInfo').textContent=collection.kind==='tileset'?`${next.manifest.name} · 元データ: ${collection.manifest}`:`元データ: ${collection.manifest} · 採用済みは approved_path を表示します`;
    $('sourceStatus').textContent=collection.kind==='tileset'?`${next.production?.batch||collection.id} / ${next.production?.status||'状態未登録'}`:'状態は元のmanifestを参照';
    const m=next.manifest;
    setStats(collection.kind==='tileset'?[[next.items.length,'全チップ・全フレーム'],[`${m.tile_size.width}×${m.tile_size.height}`,'原寸 / px'],[m.autotiles.reduce((n,r)=>n+Object.keys(r.members).length,0),'接続形状'],[m.animations.length,'アニメーション定義']]:[[next.items.length,'モンスター'],[next.items.filter(i=>i.status==='approved').length,'正式採用済み'],[new Set(next.items.map(i=>i.group)).size,'系統'],[next.items.filter(i=>i.status!=='approved').length,'採用前の素材']]);
    fillSelect($('group'),[['','すべて'],...[...new Set(next.items.map(t=>t.group))].filter(Boolean).sort().map(g=>[g,g])],'');
    $('mode').value=collection.kind==='tileset'?'representatives':'all';$('mode').disabled=collection.kind!=='tileset';
    $('search').value='';$('reviewFilter').value='';$('favoritesOnly').checked=false;
    $('repeatSection').hidden=collection.kind!=='tileset';$('saveAtlas').disabled=!next.atlasURL;$('saveManifest').disabled=false;
    $('mapSection').hidden=!next.sample&&!next.sampleError;
    $('sampleCanvas').hidden=!next.sample;$('sampleWarning').textContent=next.sampleError?`配置サンプルを読めません: ${next.sampleError}`:'この配置は閲覧専用です。通行判定・イベントは付与しません。';
    if(next.sample){$('sampleCanvas').width=next.sample.width*m.tile_size.width;$('sampleCanvas').height=next.sample.height*m.tile_size.height;}
    const rules=m.autotiles||[];fillSelect($('autotileRule'),rules.map(r=>[r.id,r.id]),rules[0]?.id||'');$('autotileSection').hidden=!rules.length;
    selectCollectionButton();renderGallery();renderMasks();drawAll();
    const url=new URL(location.href);url.searchParams.set('collection',collection.id);history.replaceState(null,'',url);
    document.body.dataset.collection=collection.id;document.body.dataset.ready='true';
    notice(hashWarning||`${next.items.length}件を読み込みました。閲覧と個人メモは、元の素材やゲームデータを変更しません。`);
    if(next.items.length)await selectItem(next.items[0],true);
    startAnimation();
  }catch(e){if(request.isCurrent()&&e.name!=='AbortError'){error(`${collection.name} の読み込みに失敗しました。${bundle?'直前のコレクションを表示しています。':''}\n${e.message}`);notice('読み込み未完了です。再読み込みで再試行できます。');}}
  finally{if(request.isCurrent()){$('gallery').classList.remove('loading');$('reviewForm').disabled=!selectionFingerprint;}}
}
function filters(){return{query:$('search').value,group:$('group').value,mode:$('mode').value,review:$('reviewFilter').value,favorites:$('favoritesOnly').checked,records:reviewData.records,fingerprints,collectionId:bundle.collection.id};}
function makeCard(item,caption=null){
  const button=el('button',undefined,'asset');button.type='button';button.dataset.id=String(item.id);button.setAttribute('aria-pressed',String(selected?.id===item.id));button.setAttribute('aria-label',`${caption||item.label} / ID ${item.id}`);
  const thumb=el('span',undefined,'thumb checker');button.append(thumb);
  if(bundle.collection.kind==='tileset'){const c=el('canvas');c.width=item.rect.w;c.height=item.rect.h;thumb.append(c);galleryDrawables.push({canvas:c,item});}
  else{const img=el('img');img.src=item.image;img.alt=item.name;img.loading='lazy';img.onerror=()=>{thumb.replaceChildren(el('span','画像を読めません','error-thumb'));};thumb.append(img);}
  button.append(el('span',caption||item.label,'label'),el('code',`#${item.id} · ${item.name}`));
  const r=recordFor(item),view=reviewState(r,fingerprints.get(String(item.id)));
  if(r?.favorite)button.append(el('span','★','star'));
  if(r)button.append(el('span',view.label,'review-badge'));
  button.onclick=()=>guarded(()=>selectItem(item));return button;
}
function renderGallery(){
  if(!bundle)return;galleryDrawables=[];visibleItems=filterAssets(bundle.items,filters());
  $('gallery').replaceChildren(...visibleItems.map(item=>makeCard(item)));$('resultCount').textContent=`${visibleItems.length} / ${bundle.items.length} 件`;$('empty').hidden=!!visibleItems.length;drawAll();
}
function renderMasks(){
  maskDrawables=[];const rule=bundle?.manifest.autotiles?.find(r=>r.id===$('autotileRule').value);$('autotileGallery').replaceChildren();if(!rule)return;
  for(let mask=0;mask<16;mask++){
    const item=bundle.items.find(t=>t.id===rule.members[String(mask)]),button=el('button',undefined,'asset');
    button.disabled=!item;if(!item){button.textContent=`${mask}: 未定義`;$('autotileGallery').append(button);continue;}
    const c=el('canvas');c.width=item.rect.w;c.height=item.rect.h;const thumb=el('span',undefined,'thumb');thumb.append(c);button.append(thumb,el('span',`mask ${mask}`,'label'),el('code',[[1,'北'],[2,'東'],[4,'南'],[8,'西']].filter(([bit])=>mask&bit).map(([,name])=>name).join(' ')||'接続なし'));
    button.onclick=()=>guarded(()=>selectItem(item));maskDrawables.push({canvas:c,item});$('autotileGallery').append(button);
  }
  drawAll();
}
function selectedAnimation(){return bundle?.manifest.animations?.find(a=>a.id===$('animationChoice').value)||null;}
function currentId(item){return $('animate').checked&&item.animation?resolveAnimationFrame(item.animation,elapsed):item.id;}
function drawTile(canvas,item){const source=tiles.get(String(currentId(item)));if(!source)return;const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(source,0,0,canvas.width,canvas.height);}
function drawDetails(){
  const c=$('selectedCanvas'),ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);if(!selected||!selectionCanvas)return;
  let source=selectionCanvas;const anim=selectedAnimation();
  if(anim){const frame=frameOverride!==null?Math.min(frameOverride,anim.frames.length-1):$('animate').checked?anim.frames.indexOf(resolveAnimationFrame(anim,elapsed)):Math.max(0,anim.frames.indexOf(selected.id));
    $('frame').value=frame;$('frameInfo').textContent=`${frame+1} / ${anim.frames.length} · ID ${anim.frames[frame]} · ${anim.durations_ms[frame]}ms（PNG保存は選択ID ${selected.id}）`;source=tiles.get(String(anim.frames[frame]))||source;
  }
  const scale=Math.min(c.width/source.width,c.height/source.height),w=source.width*scale,h=source.height*scale;
  ctx.imageSmoothingEnabled=false;ctx.drawImage(source,(c.width-w)/2,(c.height-h)/2,w,h);
  const repeat=$('repeatCanvas'),rc=repeat.getContext('2d');rc.clearRect(0,0,repeat.width,repeat.height);rc.imageSmoothingEnabled=false;
  if(bundle.collection.kind==='tileset'){const scale=Math.min(64/source.width,64/source.height),w=source.width*scale,h=source.height*scale,ox=(192-3*w)/2,oy=(192-3*h)/2;for(let y=0;y<3;y++)for(let x=0;x<3;x++)rc.drawImage(source,ox+x*w,oy+y*h,w,h);}
}
function drawAll(){
  if(!bundle)return;
  for(const x of [...galleryDrawables,...maskDrawables])drawTile(x.canvas,x.item);
  if(bundle.sample){const c=$('sampleCanvas'),ctx=c.getContext('2d'),tw=bundle.manifest.tile_size.width,th=bundle.manifest.tile_size.height;ctx.imageSmoothingEnabled=false;
    ctx.clearRect(0,0,c.width,c.height);
    for(const cell of bundle.sample.cells){const item=bundle.items.find(t=>t.id===cell.tile_id);ctx.drawImage(tiles.get(String(currentId(item))),cell.x*tw,cell.y*th,tw,th);}}
  drawDetails();
}
function stopAnimation(){cancelAnimationFrame(raf);raf=0;lastTick=0;}
function tick(now){
  if(!$('animate').checked||document.hidden){stopAnimation();return;}
  if(lastTick)elapsed+=(now-lastTick)*Number($('speed').value);lastTick=now;
  if(now-lastPaint>=80){drawAll();lastPaint=now;}raf=requestAnimationFrame(tick);
}
function startAnimation(){stopAnimation();if($('animate').checked&&!document.hidden)raf=requestAnimationFrame(tick);drawAll();}
async function selectItem(item,skipConfirm=false){
  if(!skipConfirm&&!allowDiscard())return;reviewDirty=false;const serial=++selectionSerial,current=bundle;
  selected=item;selectionCanvas=null;selectionFingerprint=null;frameOverride=null;$('reviewForm').disabled=true;
  $('selectedTitle').textContent=item.label;$('selectedMeta').textContent=`ID ${item.id} · ${item.name} · 元の状態: ${item.status}`;$('metadata').textContent=JSON.stringify(item.metadata,null,2);
  $('assetTags').replaceChildren(...item.tags.map(t=>el('span',t)));
  for(const id of ['savePNG','saveProject','saveJob','copyId'])$(id).disabled=true;
  $('editTile').hidden=current.collection.kind!=='tileset';if(current.collection.kind==='tileset')$('editTile').href=editorLink(current.collection.id,item.id,APP_ROOT);
  $('editHint').textContent=current.collection.kind==='tileset'?'既存のチップ編集画面へ、選択IDと素材を別タブで渡します。編集結果のGitHub保存は自動ではありません。':'原寸画像を保存し、上部の画像編集画面で読み込めます。large/640・rendered/640の別系統とは混同しません。';
  const anims=(current.manifest.animations||[]).filter(a=>a.frames.includes(item.id));fillSelect($('animationChoice'),anims.map(a=>[a.id,a.id]),anims[0]?.id||'');$('animationSection').hidden=!anims.length;if(anims.length){$('frame').max=anims[0].frames.length-1;$('frame').value=Math.max(0,anims[0].frames.indexOf(item.id));}
  drawDetails();
  for(const b of $('gallery').querySelectorAll('button.asset'))b.setAttribute('aria-pressed',String(b.dataset.id===String(item.id)));
  try{
    let canvas=tiles.get(String(item.id));
    if(!canvas){const image=await readImage(item.image);if(serial!==selectionSerial||bundle!==current)return;canvas=el('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;canvas.getContext('2d').drawImage(image,0,0);}
    if(serial!==selectionSerial||bundle!==current)return;selectionCanvas=canvas;drawDetails();
    $('savePNG').disabled=false;$('saveProject').disabled=!item.project;$('saveJob').disabled=!item.job;$('copyId').disabled=false;
    let fp=fingerprints.get(String(item.id));if(!fp)fp=await fingerprint(canvas);
    if(serial!==selectionSerial||bundle!==current)return;selectionFingerprint=fp;fingerprints.set(String(item.id),fp);
    const r=recordFor(item),view=reviewState(r,fp);$('reviewState').textContent=view.state==='stale'?'素材の画像が更新されています。過去メモは残っています。内容を再確認して保存してください。':view.label;
    $('favorite').checked=r?.favorite||false;$('reviewStatus').value=view.state==='stale'?'unreviewed':r?.status||'unreviewed';$('reviewNote').value=r?.note||'';$('reviewForm').disabled=false;
    // Resolve previously unverified monster reviews after the actual image has loaded.
    if(current.collection.kind==='monsters')renderGallery();
  }catch(e){if(serial===selectionSerial){$('reviewState').textContent=e.message;error(`選択素材の確認に失敗: ${e.message}`);}}
}
$('saveReview').onclick=()=>guarded(async()=>{
  if(!selected||!selectionFingerprint)throw new Error('画像の照合完了を待ってください');
  const record={collection:bundle.collection.id,id:selected.id,status:$('reviewStatus').value,favorite:$('favorite').checked,note:$('reviewNote').value,fingerprint:selectionFingerprint,updatedAt:new Date().toISOString()};
  reviewData=mergeReviews(reviewData,{format:REVIEW_FORMAT,version:1,records:[record]});const saved=persist();reviewDirty=false;$('reviewState').textContent=`${REVIEW_LABELS[record.status]} / ${saved?'ブラウザー内に保存済み':'このタブのみ・JSON書き出し推奨'}`;renderGallery();
});
for(const id of ['reviewStatus','favorite','reviewNote'])$(id).addEventListener('input',()=>{reviewDirty=true;});
window.addEventListener('beforeunload',e=>{if(reviewDirty){e.preventDefault();e.returnValue='';}});
$('exportReviews').onclick=()=>guarded(async()=>{if(!allowDiscard())return;saveJSON(reviewData,'dq1editor-asset-reviews.json');notice('個人メモJSONを書き出しました。素材の正式採用情報は変更していません。');});
$('importReviews').onchange=e=>guarded(async()=>{
  const file=e.target.files?.[0];e.target.value='';if(!file)return;if(!allowDiscard())return;if(file.size>2*1024*1024)throw new Error('レビューファイルは2MB以内にしてください');
  const incoming=validateReviews(JSON.parse(await file.text())),next=mergeReviews(reviewData,incoming);
  if(!confirm(`${incoming.records.length}件の個人メモを取り込みます。同じ素材の個人メモは読み込む内容で置き換えます。正式採用情報は変更しません。続けますか？`))return;
  reviewData=next;persist();reviewDirty=false;renderGallery();if(selected)await selectItem(selected,true);
});
$('resetReviews').onclick=()=>guarded(async()=>{
  if(!confirm('このブラウザーの素材管理メモだけを初期化します。書き出していないメモは失われます。正式素材には触れません。続けますか？'))return;
  localStorage.removeItem(storageKey);storageLocked=false;reviewData={format:REVIEW_FORMAT,version:1,records:[]};reviewDirty=false;persist();renderGallery();if(selected)await selectItem(selected,true);
});
$('copyId').onclick=()=>guarded(async()=>{const text=String(selected.id);try{await navigator.clipboard.writeText(text);notice(`ID ${text} をコピーしました。`);}catch{notice(`コピーできませんでした。素材IDは ${text} です。`);}});
$('savePNG').onclick=()=>guarded(()=>saveCanvas(selectionCanvas,`${bundle.collection.id}-${selected.id}.png`));
$('saveProject').onclick=()=>guarded(()=>saveURL(selected.project,`${selected.name}.paint.json`));
$('saveJob').onclick=()=>guarded(()=>saveURL(selected.job,`${selected.name}.job.json`));
$('saveAtlas').onclick=()=>guarded(()=>saveURL(bundle.atlasURL,bundle.manifest.atlas.image.split('/').at(-1)));
$('saveManifest').onclick=()=>guarded(async()=>saveJSON(bundle.manifest,`${bundle.collection.id}.manifest.json`));
$('exportList').onclick=()=>guarded(async()=>{if(!bundle)return;saveJSON({format:'dq1editor-asset-selection',version:1,collection:bundle.collection.id,manifest:bundle.collection.manifest,items:visibleItems.map(i=>({id:i.id,name:i.name,group:i.group,tags:i.tags}))},`${bundle.collection.id}-selection.json`);});
for(const id of ['search','group','mode','reviewFilter','favoritesOnly'])$(id).addEventListener(id==='search'?'input':'change',renderGallery);
$('thumbSize').onchange=()=>document.documentElement.style.setProperty('--tile',`${$('thumbSize').value}px`);
$('autotileRule').onchange=renderMasks;
$('animate').onchange=()=>{frameOverride=null;startAnimation();};
$('speed').onchange=()=>{lastTick=0;};
$('frame').oninput=()=>{$('animate').checked=false;stopAnimation();frameOverride=Number($('frame').value);drawAll();};
$('animationChoice').onchange=()=>{const a=selectedAnimation();if(a){frameOverride=0;$('frame').max=a.frames.length-1;drawDetails();}};
$('background').onchange=()=>document.querySelectorAll('.inspector .preview').forEach(p=>{p.className=`preview ${$('background').value}`;});
document.addEventListener('visibilitychange',startAnimation);
async function boot(){
  if(!allowDiscard())return;const next=await readCatalog();catalog=next;
  const requested=new URL(location.href).searchParams.get('collection');const found=catalog.collections.find(c=>c.id===(requested||bundle?.collection.id))||catalog.collections[0];revealCollection(found.id);await requestCollection(found);
}
$('collectionSearch').oninput=$('collectionType').onchange=()=>{collectionPageIndex=0;renderCollections();};
$('collectionPrevious').onclick=()=>{collectionPageIndex--;renderCollections();};
$('collectionNext').onclick=()=>{collectionPageIndex++;renderCollections();};
$('showCurrentCollection').onclick=()=>{if(bundle)revealCollection(bundle.collection.id);};
$('reload').onclick=()=>guarded(boot);readStorage();guarded(boot);
