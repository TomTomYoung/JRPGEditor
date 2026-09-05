import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const html=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");

test("gameplay import is previewed and planned before explicit apply",()=>{
  for(const id of ["gameplayUnifiedImportFile","gameplayUnifiedImportSummary","applyGameplayUnifiedImport"])assert.match(html,new RegExp(`id=["']${id}["']`));
  assert.match(html,/createUnifiedImportPlan/);assert.match(html,/pendingGameplayImportPlan\.applicable/);
  assert.match(html,/applyGameplayImportPlan/);assert.match(html,/state\.map=next\.map/);
});

test("browser apply validates candidate before atomic assignment",()=>{
  const validation=html.indexOf("state.validators.mapValidate(candidate)");
  const assignment=html.indexOf("state.map=next.map");
  assert.ok(validation>0&&assignment>validation);
  assert.match(html,/visual\/editor state preserved/);
});
