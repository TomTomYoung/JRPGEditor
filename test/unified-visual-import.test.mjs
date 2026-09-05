import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { applyVisualImportPlan, buildVisualImportCandidate } from "../src/unified-visual-import.mjs";
import { createUnifiedImportPlan } from "../src/unified-import-plan.mjs";

const fixture=name=>JSON.parse(fs.readFileSync(new URL(`fixtures/${name}`,import.meta.url),"utf8"));
const options={target:"visual",currentSize:{width:2,height:1}};

test("decodes legacy visual baked cells through an injected boundary",async()=>{
  const calls=[],plan=createUnifiedImportPlan(fixture("legacy-visual.json"),options);
  const candidate=await buildVisualImportCandidate(plan,{decodePng:async data=>{calls.push(data);return{decoded:data.length}}});
  assert.equal(candidate.cellResolution,8);assert.equal(candidate.cells.length,2);assert.equal(calls.length,1);
});

test("preserves layer order and non-raster metadata",async()=>{
  const map=fixture("legacy-gameplay.json");
  const {migrateGameplayMap}=await import("../src/unified-map.mjs");const unified=migrateGameplayMap(map);
  unified.visual.cells[0].layers=[{id:"text",type:"text",visible:false,opacity:.5,blend_mode:"multiply",affine:[1,0,0,1,2,3],filters:[],content:{text:"A",font:"12px mono",color:"#fff"}}];
  const plan=createUnifiedImportPlan(unified,options),candidate=await buildVisualImportCandidate(plan,{decodePng:async()=>({})});
  assert.deepEqual(candidate.cells[0].layers[0].text,{text:"A",font:"12px mono",color:"#fff"});assert.equal(candidate.cells[0].layers[0].blendMode,"multiply");
});

test("decode failure is atomic and gameplay state remains unchanged",async()=>{
  const current={gameplay:{sentinel:true},visual:{before:true}},before=structuredClone(current),plan=createUnifiedImportPlan(fixture("legacy-visual.json"),options);
  await assert.rejects(()=>applyVisualImportPlan(current,plan,{decodePng:async()=>{throw new Error("decode failed")}}),/decode failed/);
  assert.deepEqual(current,before);
  const next=await applyVisualImportPlan(current,plan,{decodePng:async data=>data});assert.deepEqual(next.gameplay,current.gameplay);assert.notDeepEqual(next.visual,current.visual);
});

test("rejects gameplay-only and size-mismatched plans",async()=>{
  const gameplay=createUnifiedImportPlan(fixture("legacy-gameplay.json"),options);
  await assert.rejects(()=>buildVisualImportCandidate(gameplay,{decodePng:async()=>({})}),/not applicable/);
  const mismatch=createUnifiedImportPlan(fixture("legacy-visual.json"),{target:"visual",currentSize:{width:1,height:1}});
  await assert.rejects(()=>buildVisualImportCandidate(mismatch,{decodePng:async()=>({})}),/not applicable/);
});
