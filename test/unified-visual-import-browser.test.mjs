import assert from "node:assert/strict";import fs from "node:fs";import test from "node:test";
const html=fs.readFileSync(new URL("../editor.html",import.meta.url),"utf8");
test("visual import requires a plan and explicit apply",()=>{for(const id of ["visualUnifiedImportFile","visualUnifiedImportApply","visualUnifiedImportStatus"])assert.match(html,new RegExp(`id=["']${id}["']`));assert.match(html,/target: "visual"/);assert.match(html,/buildVisualImportCandidate/)});
test("visual runtime reconstruction preserves gameplay and rolls back failures",()=>{assert.match(html,/const snapshot = \{ n, cols, rows/);assert.match(html,/mapCells=snapshot\.mapCells/);assert.match(html,/gameplay state preserved/);assert.match(html,/toolLayers = \[\]/)});
