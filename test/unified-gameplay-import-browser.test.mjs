import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const html=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");

test("gameplay import is previewed and planned before explicit apply",()=>{
  for(const id of ["gameplayUnifiedImportFile","gameplayUnifiedImportSummary","applyGameplayUnifiedImport"])assert.match(html,new RegExp(`id=["']${id}["']`));
  assert.match(html,/bindUnifiedEditorIO/);
  assert.match(html,/applyGameplayImportPlan/);
});

test("browser validates the prepared gameplay candidate before replacing the editor map",()=>{
  const validation=html.indexOf("state.validators.mapValidate(candidate)");
  const assignment=html.indexOf("state.map = next.map");
  assert.ok(validation>0&&assignment>validation);
  assert.match(html,/io\.forExport\(adaptGameplayEditorState\(state\)\)/);
});
