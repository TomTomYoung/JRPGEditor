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
