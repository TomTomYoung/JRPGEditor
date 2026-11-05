import assert from "node:assert/strict";import fs from "node:fs";import test from "node:test";
const html=fs.readFileSync(new URL("../editor.html",import.meta.url),"utf8");
test("visual import requires a plan and explicit apply",()=>{for(const id of ["visualUnifiedImportFile","visualUnifiedImportApply","visualUnifiedImportStatus"])assert.match(html,new RegExp(`id=["']${id}["']`));assert.match(html,/target: "visual"/);assert.match(html,/buildVisualImportCandidate/)});
test("unified import shares the atomic visual commit and keeps the tools and selection",()=>{
  assert.match(html,/keepToolsAndSelection: true/);
  assert.match(html,/commitVisualDocument\(\{ n: resolution/);
  assert.match(html,/remapVisualLayerIds\(definitions, toolLayers\.map/);
});
