/** Open a catalogue selection in a NEW, empty Tileset Editor using its existing file inputs. */
import { loadManifestFile } from './tileset-browser.mjs';
import {readCatalog, loadCollection} from './asset-library-io.mjs';
const params=new URL(location.href).searchParams;
if(params.has('asset')){
  const banner=document.createElement('p');banner.id='libraryImportStatus';banner.setAttribute('role','status');banner.style.cssText='padding:12px 18px;margin:0;background:#24372f;color:#e5eadb';
  banner.textContent='素材管理からの選択を読み込んでいます…';document.querySelector('header').after(banner);
  const main=document.querySelector('main');main.inert=true;
  (async()=>{
    try{
      const requested=params.get('asset'),raw=params.get('tile');
      if(!raw||!/^\d+$/.test(raw)||!Number.isSafeInteger(Number(raw)))throw new Error('チップIDが不正です');
      const catalog=await readCatalog(),collection=catalog.collections.find(c=>c.id===requested&&c.kind==='tileset');
      if(!collection)throw new Error('カタログに登録されたタイルセットを指定してください');
      const bundle=await loadCollection(collection),tileId=Number(raw);
      if(!bundle.items.some(i=>i.id===tileId))throw new Error(`チップID ${tileId} は存在しません`);
      // Reject replacement of ANY existing document, even if its dirty flag is false.
      // The management screen always uses target=_blank; this is a one-shot startup adapter.
      if(document.querySelector('#tileLibrary .tile')||document.getElementById('dirtyState').classList.contains('dirty'))throw new Error('既存の原稿は置き換えません。空の編集画面を新しいタブで開いてください');
      const response=await fetch(bundle.atlasURL,{cache:'no-cache',credentials:'same-origin'});
      if(!response.ok)throw new Error(`アトラスの取得に失敗しました: HTTP ${response.status}`);
      const blob=await response.blob();
      const checkImage=await createImageBitmap(blob);
      const valid=checkImage.width===bundle.manifest.atlas.width&&checkImage.height===bundle.manifest.atlas.height;checkImage.close();
      if(!valid)throw new Error('アトラスの寸法が一致しません');
      const mf=new File([JSON.stringify(bundle.manifest)],'manifest.json',{type:'application/json'}),af=new File([blob],'atlas.png',{type:'image/png'});
      // Both files and the stable ID have been checked before applying either UI input.
      await loadManifestFile(mf, collection.manifest);
      if(document.getElementById('message').classList.contains('error'))throw new Error(document.getElementById('message').textContent);
      await document.getElementById('atlasFile').onchange({target:{files:[af]}});
      if(document.getElementById('message').classList.contains('error'))throw new Error(document.getElementById('message').textContent);
      const button=[...document.querySelectorAll('#tileLibrary button.tile')].find(b=>b.querySelector('small')?.textContent.startsWith(`#${tileId} `));
      if(!button)throw new Error('読み込み後のチップ選択に失敗しました');main.inert=false;button.click();
      banner.textContent=`素材管理 → ${collection.name} / ID ${tileId} を読み込みました。編集結果はPNG・Manifest・ZIPで書き出してください。GitHubには自動保存されません。`;
      document.body.dataset.libraryLoaded=collection.id;document.body.dataset.libraryTile=String(tileId);
    }catch(error){banner.setAttribute('role','alert');banner.textContent=`素材の読み込みに失敗しました: ${error.message}`;}
    finally{main.inert=false;}
  })();
}
