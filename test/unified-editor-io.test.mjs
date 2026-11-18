import assert from "node:assert/strict";
import test from "node:test";
import { bindUnifiedEditorIO, combineUnifiedSnapshot } from "../src/unified-editor-io.mjs";
import { migrateGameplayMap } from "../src/unified-map.mjs";

function fixture(name) {
  return migrateGameplayMap({ map_id: name, width: 1, height: 1, cells: [{ x: 0, y: 0, tile_id: 9 }] });
}
function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}
test("cancelled replacement keeps the applied source and permits an explicit retry", async()=>{
  const fileInput={},applyButton={},status={},exportScope={};let accept=true;
  const io=bindUnifiedEditorIO({target:"gameplay",fileInput,applyButton,status,exportScope,
    getSize:()=>({width:1,height:1}),prepareApply:async()=>()=>accept});
  const first=fixture("first");first.visual.background="#123456";
  fileInput.files=[{name:"first.json",text:async()=>JSON.stringify(first)}];
  await fileInput.onchange();await applyButton.onclick();
  const next=fixture("next");next.visual.background="#abcdef";
  fileInput.files=[{name:"next.json",text:async()=>JSON.stringify(next)}];
  await fileInput.onchange();accept=false;await applyButton.onclick();
  assert.match(status.textContent,/取り消しました/);
  assert.match(exportScope.textContent,/first.json/);
  assert.equal(applyButton.disabled,false);
  assert.deepEqual(io.forExport(fixture("edited")).visual,first.visual);
  accept=true;await applyButton.onclick();
  assert.match(status.textContent,/適用完了/);
  assert.deepEqual(io.forExport(fixture("edited")).visual,next.visual);
});
test("a replaced file or a reset during decoding cannot commit or change export context", async () => {
  const fileInput = {}, applyButton = {}, status = {}, exportScope = {};
  const decode = deferred(), committed = [];
  const io = bindUnifiedEditorIO({ target:"visual", fileInput, applyButton, status, exportScope,
    getSize: () => ({width:1,height:1}), prepareApply: async plan => {
      await decode.promise;
      return () => committed.push(plan.map.metadata.map_id);
    } });
  function select(name, text) {
    fileInput.files = [{ name, text: async () => text }];
    return fileInput.onchange();
  }
  const slow = deferred(), first = select("old", slow.promise);
  await select("new", JSON.stringify(fixture("new")));
  slow.resolve("invalid"); await first;
  assert.match(status.textContent,/new/);
  const apply = applyButton.onclick();
  io.reset();
  decode.resolve(); await apply;
  assert.deepEqual(committed, []);
  assert.equal(io.forExport(fixture("standalone")).metadata.map_id, "standalone");
  await select("next", JSON.stringify(fixture("next")));
  await applyButton.onclick();
  assert.deepEqual(committed, ["next"]);
  assert.equal(io.forExport(fixture("standalone")).metadata.map_id, "next");
  await select("invalid", "{}");
  assert.equal(applyButton.disabled,true);
  assert.equal(io.forExport(fixture("standalone")).metadata.map_id,"next");
});

test("editing over an applied document preserves the other domain and rejects size changes", () => {
  const base = fixture("base"), edited = fixture("edited");
  base.metadata.extension = "retained";
  base.gameplay.extension = {enabled:true};
  base.visual.background = "#567890";
  const result = combineUnifiedSnapshot(edited,base,"gameplay");
  assert.equal(result.metadata.map_id,"edited");
  assert.equal(result.metadata.extension,"retained");
  assert.deepEqual(result.gameplay.extension,{enabled:true});
  assert.deepEqual(result.visual,base.visual);
  assert.throws(() => combineUnifiedSnapshot({...edited,size:{width:2,height:1}},base,"visual"), /寸法/);
});

test("prepared resize keeps applied images and invalidates an in-flight file read only on commit", async () => {
  let size = {width: 1, height: 1};
  const fileInput = {}, applyButton = {}, status = {}, exportScope = {};
  const io = bindUnifiedEditorIO({ target:"gameplay", fileInput, applyButton, status, exportScope,
    getSize: () => size, prepareApply: async () => () => {} });
  const base = fixture("base");
  base.visual.background = "#123456";
  base.visual.cells[0].layers = [{id:"text-1",type:"text",text:{string:"字"}}];
  fileInput.files = [{name:"original.json",text:async () => JSON.stringify(base)}];
  await fileInput.onchange(); await applyButton.onclick();
  const slow = deferred();
  fileInput.files = [{name:"late.json",text:() => slow.promise}];
  const reading = fileInput.onchange();
  const commit = io.prepareResize(2, 1, 7);
  assert.deepEqual(io.forExport(fixture("before")).visual, base.visual);
  commit(); size = {width:2,height:1};
  slow.resolve(JSON.stringify(fixture("late"))); await reading;
  assert.equal(applyButton.disabled, true);
  const edited = migrateGameplayMap({width:2,height:1,cells:[{x:0,y:0,tile_id:9},{x:1,y:0,tile_id:7}]});
  const result = io.forExport(edited);
  assert.deepEqual(result.visual.cells[0], base.visual.cells[0]);
  assert.deepEqual(result.visual.cells[1], {x:1,y:0,baked:null,layers:[]});
  assert.equal(result.visual.background, "#123456");
  assert.match(exportScope.textContent, /original.json/);
});

test("invalid or stale resize preparation cannot replace the retained document", async () => {
  const fileInput = {}, applyButton = {}, status = {}, exportScope = {};
  const io = bindUnifiedEditorIO({ target:"gameplay", fileInput, applyButton, status, exportScope,
    getSize: () => ({width:1,height:1}), prepareApply: async () => () => {} });
  const source = fixture("source"); source.visual.background = "#abcdef";
  fileInput.files = [{name:"source.json",text:async () => JSON.stringify(source)}];
  await fileInput.onchange(); await applyButton.onclick();
  assert.throws(() => io.prepareResize(0, 1), /1〜256/);
  assert.deepEqual(io.forExport(fixture("edited")).visual, source.visual);
  const commit = io.prepareResize(2, 1);
  io.reset();
  assert.throws(commit, /読込状態/);
  assert.deepEqual(io.forExport(fixture("fresh")), fixture("fresh"));
});
