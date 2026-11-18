import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { loadReferencedGameplayTileset } from "../src/gameplay-tileset-loader.mjs";

const manifest=JSON.parse(fs.readFileSync(new URL("../assets/tilesets/overworld-road-generated-r001/generated-16/manifest.json",import.meta.url)));
const reference="./assets/tilesets/overworld-road-generated-r001/generated-16/manifest.json";
const baseUrl="https://example.test/DQ1Editor/index.html";
const atlas={width:manifest.atlas.width,height:manifest.atlas.height};
test("manifest and relative atlas are loaded beneath the app path without rewriting the reference",async()=>{
  const requests=[];
  const result=await loadReferencedGameplayTileset({reference,baseUrl,fetchImpl:async url=>{
    requests.push(url);return {ok:true,text:async()=>JSON.stringify(manifest),blob:async()=>({png:true})};
  },decodeAtlas:async()=>atlas});
  assert.deepEqual(requests,[
    "https://example.test/DQ1Editor/assets/tilesets/overworld-road-generated-r001/generated-16/manifest.json",
    "https://example.test/DQ1Editor/assets/tilesets/overworld-road-generated-r001/generated-16/atlas.png"]);
  assert.equal(result.reference,reference);assert.deepEqual(result.manifest,manifest);assert.equal(result.atlas,atlas);
});
test("a legacy image reference is preserved and needs one image request",async()=>{
  const requests=[];
  const result=await loadReferencedGameplayTileset({reference:"tiles/field.png",baseUrl,fetchImpl:async url=>{
    requests.push(url);return {ok:true,blob:async()=>({png:true})};
  },decodeAtlas:async()=>atlas});
  assert.deepEqual(requests,["https://example.test/DQ1Editor/tiles/field.png"]);
  assert.equal(result.reference,"tiles/field.png");assert.equal(result.manifest,null);
});
test("failed requests and invalid manifests do not reach image decoding",async()=>{
  let decoded=0;
  const decodeAtlas=async()=>{decoded++;return atlas;};
  await assert.rejects(loadReferencedGameplayTileset({reference,baseUrl,decodeAtlas,fetchImpl:async()=>({ok:false,status:404})}),/HTTP 404/);
  await assert.rejects(loadReferencedGameplayTileset({reference,baseUrl,decodeAtlas,fetchImpl:async()=>({ok:true,text:async()=>"{}"})}));
  assert.equal(decoded,0);
});
test("atlas dimension failure disposes the prepared image",async()=>{
  let disposed=0;
  await assert.rejects(loadReferencedGameplayTileset({reference,baseUrl,
    fetchImpl:async()=>({ok:true,text:async()=>JSON.stringify(manifest),blob:async()=>({})}),
    decodeAtlas:async()=>({width:1,height:1,dispose:()=>disposed++})}),/大きさが定義と違います/);
  assert.equal(disposed,1);
});
test("old temporary URLs and local file paths require explicit file selection",async()=>{
  let fetched=0;
  for(const reference of ["","blob:https://example.test/old","file:///tmp/atlas.png","data:application/json,{}"]){
    await assert.rejects(loadReferencedGameplayTileset({reference,baseUrl,fetchImpl:async()=>{fetched++;},decodeAtlas:async()=>atlas}));
  }
  assert.equal(fetched,0);
});

test("network failures explain retry and local file selection in Japanese",async()=>{
  await assert.rejects(loadReferencedGameplayTileset({reference,baseUrl,
    fetchImpl:async()=>{throw new TypeError("Failed to fetch");},decodeAtlas:async()=>atlas}),
    /通信できませんでした.*再試行.*PCの部品ファイル/);
});
