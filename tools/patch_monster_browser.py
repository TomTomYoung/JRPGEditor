from pathlib import Path

path = Path('editor.html')
text = path.read_text(encoding='utf-8')
marker = 'monsterRepoAssetList'
if marker in text:
    raise SystemExit('monster repository browser already present')
if 'loadImageSource' not in text:
    raise SystemExit('expected loadImageSource not found')

css_anchor = '''      .file-button { border: 1px solid #3b4b69; border-radius: 7px; padding: 7px 10px; background: #202b42; color: var(--fg); cursor: pointer; }'''
css_add = css_anchor + '''\n      #monsterRepoAssetList { display: grid; grid-template-columns: repeat(auto-fill,minmax(86px,1fr)); gap: 6px; margin-top: 8px; }\n      #monsterRepoAssetList button { padding: 5px; min-width: 0; overflow: hidden; text-align: left; }\n      #monsterRepoAssetList img { display: block; width: 100%; aspect-ratio: 1; object-fit: contain; image-rendering: pixelated; background: #111827; border-radius: 5px; }\n      #monsterRepoAssetList .monster-name { display: block; margin-top: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 10px; color: var(--fg); }\n      #monsterRepoAssetList .monster-meta { display: block; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 9px; color: var(--muted); }\n      #monsterRepoAssetStatus[data-state="error"] { color: #ff9a9a; }\n      #monsterRepoAssetStatus[data-state="ok"] { color: #9fe0ae; }\n      #monsterRepoSearch { flex: 1 1 120px; min-width: 0; }\n      #monsterRepoFamily, #monsterRepoStatus { flex: 1 1 100px; min-width: 0; }'''
if css_anchor not in text:
    raise SystemExit('CSS anchor not found')
text = text.replace(css_anchor, css_add, 1)

html_anchor = '''        <div id="imageAssetList" aria-label="画像素材一覧"></div>'''
html_add = html_anchor + '''\n        <div class="hr"></div>\n        <div class="row"><span class="pill">Monsters</span><button id="monsterRepoReload" type="button">manifest再読込</button></div>\n        <div class="row" style="margin-top:6px">\n          <input id="monsterRepoSearch" type="search" placeholder="名前 / ID / tag検索" aria-label="モンスター素材検索" />\n          <select id="monsterRepoFamily" aria-label="モンスターfamily"><option value="">全family</option></select>\n          <select id="monsterRepoStatus" aria-label="モンスターstatus"><option value="">全status</option><option value="generated">generated</option><option value="approved">approved</option></select>\n        </div>\n        <div id="monsterRepoAssetStatus" class="muted small" style="margin-top:6px">manifest未読込</div>\n        <div id="monsterRepoAssetList" aria-label="リポジトリ内モンスター素材一覧"></div>'''
if html_anchor not in text:
    raise SystemExit('HTML anchor not found')
text = text.replace(html_anchor, html_add, 1)

js = r'''

        // Repository monster asset browser. Keeps local folder assets separate and reads
        // assets/monsters/manifest.json only when served through HTTP(S).
        const MONSTER_MANIFEST_URL = "./assets/monsters/manifest.json";
        const monsterRepoState = { items: [], loaded: false, loading: false };

        function monsterRepoPath(item) {
          const raw = String(item?.approved_path || item?.path || "").replace(/^\.?\//, "");
          return raw ? `./${raw}` : "";
        }

        function setMonsterRepoStatus(message, state = "") {
          const node = document.getElementById("monsterRepoAssetStatus");
          if (!node) return;
          node.textContent = message;
          node.dataset.state = state;
        }

        function rebuildMonsterRepoFamilyOptions() {
          const select = document.getElementById("monsterRepoFamily");
          if (!select) return;
          const current = select.value;
          const families = [...new Set(monsterRepoState.items.map(item => String(item.family || "").trim()).filter(Boolean))].sort();
          select.replaceChildren(new Option("全family", ""), ...families.map(value => new Option(value, value)));
          if (families.includes(current)) select.value = current;
        }

        function filteredMonsterRepoItems() {
          const query = (document.getElementById("monsterRepoSearch")?.value || "").trim().toLowerCase();
          const family = document.getElementById("monsterRepoFamily")?.value || "";
          const status = document.getElementById("monsterRepoStatus")?.value || "";
          return monsterRepoState.items.filter(item => {
            if (family && item.family !== family) return false;
            if (status && item.status !== status) return false;
            if (!query) return true;
            const haystack = [item.id, item.name, item.family, item.status, item.batch, ...(Array.isArray(item.tags) ? item.tags : [])]
              .filter(Boolean).join(" ").toLowerCase();
            return haystack.includes(query);
          });
        }

        async function loadMonsterRepoAsset(item) {
          const url = monsterRepoPath(item);
          if (!url) throw new Error("素材pathがありません");
          setMonsterRepoStatus(`${item.name || item.id} を読込中…`);
          const response = await fetch(url, { cache: "no-store" });
          if (!response.ok) throw new Error(`画像読込失敗: HTTP ${response.status}`);
          const blob = await response.blob();
          const file = new File([blob], `${item.id || "monster"}.png`, { type: blob.type || "image/png" });
          await loadImageSource(file);

          const size = Array.isArray(item.recommended_size) ? item.recommended_size : null;
          if (size && Number.isInteger(size[0]) && Number.isInteger(size[1])) {
            document.getElementById("imageWidth").value = String(Math.max(1, Math.min(512, size[0])));
            document.getElementById("imageHeight").value = String(Math.max(1, Math.min(512, size[1])));
          }
          const colors = String(item.recommended_colors || "");
          const colorSelect = document.getElementById("imageColors");
          if (colorSelect && [...colorSelect.options].some(option => option.value === colors)) colorSelect.value = colors;
          setMonsterRepoStatus(`${item.name || item.id} をimage modeへ読み込みました`, "ok");
        }

        function renderMonsterRepoAssets() {
          const container = document.getElementById("monsterRepoAssetList");
          if (!container) return;
          container.replaceChildren();
          const items = filteredMonsterRepoItems();
          for (const item of items) {
            const button = document.createElement("button");
            button.type = "button";
            button.title = `${item.name || item.id}\n${item.family || ""} / ${item.status || ""}\n${(item.tags || []).join(", ")}`;
            const img = document.createElement("img");
            img.loading = "lazy";
            img.alt = item.name || item.id || "monster";
            img.src = monsterRepoPath(item);
            const name = document.createElement("span");
            name.className = "monster-name";
            name.textContent = item.name || item.id || "(unnamed)";
            const meta = document.createElement("span");
            meta.className = "monster-meta";
            meta.textContent = [item.family, item.status].filter(Boolean).join(" · ");
            button.append(img, name, meta);
            button.addEventListener("click", async () => {
              try { await loadMonsterRepoAsset(item); }
              catch (error) { console.error(error); setMonsterRepoStatus(error.message || String(error), "error"); }
            });
            container.appendChild(button);
          }
          if (monsterRepoState.loaded) setMonsterRepoStatus(`${items.length} / ${monsterRepoState.items.length} 体を表示`, "ok");
        }

        async function loadMonsterRepoManifest() {
          if (monsterRepoState.loading) return;
          monsterRepoState.loading = true;
          setMonsterRepoStatus("manifest読込中…");
          try {
            const response = await fetch(MONSTER_MANIFEST_URL, { cache: "no-store" });
            if (!response.ok) throw new Error(`manifest読込失敗: HTTP ${response.status}`);
            const manifest = await response.json();
            if (!manifest || !Array.isArray(manifest.monsters)) throw new Error("manifest.monsters が配列ではありません");
            monsterRepoState.items = manifest.monsters.filter(item => item && item.id && (item.path || item.approved_path));
            monsterRepoState.loaded = true;
            rebuildMonsterRepoFamilyOptions();
            renderMonsterRepoAssets();
          } catch (error) {
            console.error(error);
            monsterRepoState.loaded = false;
            setMonsterRepoStatus(`${error.message || error}。file:// ではなくHTTPサーバ経由で開いてください。`, "error");
          } finally {
            monsterRepoState.loading = false;
          }
        }

        for (const id of ["monsterRepoSearch", "monsterRepoFamily", "monsterRepoStatus"]) {
          document.getElementById(id)?.addEventListener(id === "monsterRepoSearch" ? "input" : "change", renderMonsterRepoAssets);
        }
        document.getElementById("monsterRepoReload")?.addEventListener("click", loadMonsterRepoManifest);
        loadMonsterRepoManifest();
'''

pos = text.rfind('</script>')
if pos < 0:
    raise SystemExit('closing script tag not found')
text = text[:pos] + js + '\n      ' + text[pos:]
path.write_text(text, encoding='utf-8')
print('patched editor.html with repository monster browser')
