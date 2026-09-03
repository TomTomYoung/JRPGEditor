from pathlib import Path

path = Path('editor.html')
text = path.read_text(encoding='utf-8')
marker = 'monsterApprovedPngExport'
if marker in text:
    raise SystemExit('monster approval workflow already present')

html_anchor = '''        <div class="row"><button id="imagePngExport">PNG書き出し</button><button id="imageJsonExport">JSON書き出し</button><button id="imageJsonImport">JSON読込</button></div>'''
html_add = html_anchor + '''\n        <div class="row" style="margin-top:6px"><span id="monsterEditTarget" class="muted small">Monster未選択</span><button id="monsterApprovedPngExport" type="button" disabled>approved PNG</button><button id="monsterApprovedManifestExport" type="button" disabled>manifest更新JSON</button></div>'''
if html_anchor not in text:
    raise SystemExit('image export HTML anchor not found')
text = text.replace(html_anchor, html_add, 1)

state_anchor = '''          customPalette: [], customPaletteIndex: -1,\n          assets: [],\n        };'''
state_add = '''          customPalette: [], customPaletteIndex: -1,\n          assets: [],\n          monsterAsset: null,\n        };'''
if state_anchor not in text:
    raise SystemExit('imageState anchor not found')
text = text.replace(state_anchor, state_add, 1)

status_anchor = '''        function imageStatus(message) { $("#imageStatus").textContent = message; }'''
status_add = status_anchor + r'''
        function updateMonsterEditTarget() {
          const target = $("#monsterEditTarget");
          const pngButton = $("#monsterApprovedPngExport");
          const manifestButton = $("#monsterApprovedManifestExport");
          const item = imageState.monsterAsset;
          const valid = !!(item && typeof item.id === "string" && item.id);
          if (target) {
            target.textContent = valid
              ? `編集中: ${item.name || item.id} [${item.id}] / ${item.status || "unknown"}`
              : "Monster未選択";
          }
          if (pngButton) pngButton.disabled = !valid || !imageWork.width;
          if (manifestButton) manifestButton.disabled = !valid;
        }'''
if status_anchor not in text:
    raise SystemExit('imageStatus anchor not found')
text = text.replace(status_anchor, status_add, 1)

render_anchor = '''          if (imageState.selection) {'''
render_add = '''          updateMonsterEditTarget();\n          if (imageState.selection) {'''
if render_anchor not in text:
    raise SystemExit('render image anchor not found')
text = text.replace(render_anchor, render_add, 1)

load_anchor = '''        async function loadImageSource(file) {\n          if (!isSupportedImageFile(file)) { imageStatus("PNG / JPEG / WebP を選択してください。"); return; }\n          const img=await loadImageFromFile(file); imageState.source=img; imageState.sourceName=file.name;'''
load_add = '''        async function loadImageSource(file, options = {}) {\n          if (!isSupportedImageFile(file)) { imageStatus("PNG / JPEG / WebP を選択してください。"); return; }\n          const img=await loadImageFromFile(file); imageState.source=img; imageState.sourceName=file.name;\n          imageState.monsterAsset = options.monsterAsset || null;\n          updateMonsterEditTarget();'''
if load_anchor not in text:
    raise SystemExit('loadImageSource anchor not found')
text = text.replace(load_anchor, load_add, 1)

repo_state_anchor = '''        const monsterRepoState = { items: [], loaded: false, loading: false };'''
repo_state_add = '''        const monsterRepoState = { items: [], manifest: null, loaded: false, loading: false };'''
if repo_state_anchor not in text:
    raise SystemExit('monsterRepoState anchor not found')
text = text.replace(repo_state_anchor, repo_state_add, 1)

repo_load_anchor = '''          await loadImageSource(file);'''
repo_load_add = '''          await loadImageSource(file, { monsterAsset: item });'''
if repo_load_anchor not in text:
    raise SystemExit('repository asset load anchor not found')
text = text.replace(repo_load_anchor, repo_load_add, 1)

manifest_anchor = '''            monsterRepoState.items = manifest.monsters.filter(item => item && item.id && (item.path || item.approved_path));\n            monsterRepoState.loaded = true;'''
manifest_add = '''            monsterRepoState.manifest = manifest;\n            monsterRepoState.items = manifest.monsters.filter(item => item && item.id && (item.path || item.approved_path));\n            monsterRepoState.loaded = true;'''
if manifest_anchor not in text:
    raise SystemExit('manifest assignment anchor not found')
text = text.replace(manifest_anchor, manifest_add, 1)

base64_anchor = '''        function bytesToBase64(bytes){let s="";for(let i=0;i<bytes.length;i+=0x8000)s+=String.fromCharCode(...bytes.subarray(i,i+0x8000));return btoa(s);}\n        function base64ToBytes(s){const b=atob(s),a=new Uint8ClampedArray(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a;}'''
approval_js = base64_anchor + r'''
        function monsterMetadataSnapshot(item) {
          if (!item || typeof item.id !== "string" || !item.id) return null;
          return {
            id: item.id,
            name: typeof item.name === "string" ? item.name : item.id,
            status: typeof item.status === "string" ? item.status : "generated",
            family: typeof item.family === "string" ? item.family : "",
            path: typeof item.path === "string" ? item.path : "",
            approved_path: typeof item.approved_path === "string" ? item.approved_path : "",
            batch: typeof item.batch === "string" ? item.batch : "",
            recommended_size: Array.isArray(item.recommended_size) ? item.recommended_size.slice(0, 2) : null,
            recommended_colors: Number.isFinite(Number(item.recommended_colors)) ? Number(item.recommended_colors) : null,
            tags: Array.isArray(item.tags) ? item.tags.slice() : [],
          };
        }
        function exportApprovedMonsterPng() {
          const item = monsterMetadataSnapshot(imageState.monsterAsset);
          if (!item || !imageWork.width) { imageStatus("Monsters一覧から素材を開き、編集画像を用意してください。"); return; }
          downloadDataURL(`${item.id}.png`, imageWork.toDataURL("image/png"));
          imageStatus(`${item.id}.png をapproved候補として書き出しました。assets/monsters/approved/ へ配置してください。`);
        }
        function buildApprovedMonsterManifest() {
          const item = monsterMetadataSnapshot(imageState.monsterAsset);
          if (!item) throw new Error("Monster素材が選択されていません。");
          const source = monsterRepoState.manifest && Array.isArray(monsterRepoState.manifest.monsters)
            ? monsterRepoState.manifest
            : { version: 1, monsters: monsterRepoState.items };
          const manifest = JSON.parse(JSON.stringify(source));
          if (!Array.isArray(manifest.monsters)) throw new Error("manifest.monsters がありません。");
          const index = manifest.monsters.findIndex(monster => monster && monster.id === item.id);
          if (index < 0) throw new Error(`${item.id} がmanifestにありません。`);
          manifest.monsters[index] = {
            ...manifest.monsters[index],
            status: "approved",
            approved_path: `assets/monsters/approved/${item.id}.png`,
          };
          return manifest;
        }
        function downloadJsonObject(filename, value) {
          const blob = new Blob([JSON.stringify(value, null, 2) + "\n"], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 0);
        }
        function exportApprovedMonsterManifest() {
          try {
            const item = monsterMetadataSnapshot(imageState.monsterAsset);
            if (!item) throw new Error("Monster素材が選択されていません。");
            const manifest = buildApprovedMonsterManifest();
            downloadJsonObject(`manifest.approved.${item.id}.json`, manifest);
            imageStatus(`manifest更新案を書き出しました。${item.id}.png をapproved/へ配置後、内容を確認してmanifest.jsonへ反映してください。`);
          } catch (error) {
            console.error(error);
            imageStatus(error.message || String(error));
          }
        }'''
if base64_anchor not in text:
    raise SystemExit('base64 helper anchor not found')
text = text.replace(base64_anchor, approval_js, 1)

listener_anchor = '''        $("#imageToTool").addEventListener("click",transferImageToTool);'''
listener_add = listener_anchor + '''\n        $("#monsterApprovedPngExport").addEventListener("click",exportApprovedMonsterPng);\n        $("#monsterApprovedManifestExport").addEventListener("click",exportApprovedMonsterManifest);'''
if listener_anchor not in text:
    raise SystemExit('listener anchor not found')
text = text.replace(listener_anchor, listener_add, 1)

json_export_anchor = '''metadata:{sourceName:imageState.sourceName}'''
json_export_add = '''metadata:{sourceName:imageState.sourceName,monsterAsset:monsterMetadataSnapshot(imageState.monsterAsset)}'''
if json_export_anchor not in text:
    raise SystemExit('image JSON metadata export anchor not found')
text = text.replace(json_export_anchor, json_export_add, 1)

json_import_anchor = '''            imageState.source=null;imageState.sourceName=j.metadata&&typeof j.metadata.sourceName==="string"?j.metadata.sourceName:"";\n            $("#imageWidth").value=j.width;$("#imageHeight").value=j.height;'''
json_import_add = '''            imageState.source=null;imageState.sourceName=j.metadata&&typeof j.metadata.sourceName==="string"?j.metadata.sourceName:"";\n            const importedMonster=j.metadata&&j.metadata.monsterAsset&&typeof j.metadata.monsterAsset.id==="string"?j.metadata.monsterAsset:null;\n            imageState.monsterAsset=importedMonster?monsterMetadataSnapshot(importedMonster):null;\n            updateMonsterEditTarget();\n            $("#imageWidth").value=j.width;$("#imageHeight").value=j.height;'''
if json_import_anchor not in text:
    raise SystemExit('image JSON import anchor not found')
text = text.replace(json_import_anchor, json_import_add, 1)

path.write_text(text, encoding='utf-8')
print('patched editor.html with monster approval export workflow')
