import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const files = ["index.html", "map.html", "editor.html", "unified-preview.html", "tileset.html"];
const requiredIds = {
  "index.html": ["map", "play", "save", "project", "workspaceNav"],
  "map.html": ["exportUnifiedJsonBtn", "previewUnifiedBtn", "gameplayUnifiedImportFile", "applyGameplayUnifiedImport", "gameplayUnifiedImportSummary", "tilesetManifestInput", "tilesetAtlasInput", "manifestTileList", "toolAutotile", "autotileBrush"],
  "editor.html": [
    "imageToCell", "imageToTool", "imageCopy", "imagePaste",
    "imageSelectionCancel", "imageFlipH", "imageFlipV",
    "imageRotateCW", "imageRotateCCW",
    "imageReplaceFrom", "imageReplaceTo", "imageReplaceColor",
    "imageMakeTransparent",
    "imageQuantization", "imageCustomColor", "imagePaletteAdd",
    "imagePaletteEdit", "imagePaletteRemove", "imagePaletteExtract",
    "imageCustomPalette",
    "imageAssetDirectory", "imageAssetClear", "imageAssetList",
    "visualUnifiedJsonExport", "visualUnifiedPreview",
    "visualUnifiedImportFile", "visualUnifiedImportApply", "visualUnifiedImportStatus",
  ],
  "unified-preview.html": [
    "gameplayFile", "gameplayJson", "visualFile", "visualJson",
    "unifiedFile", "unifiedJson", "mergeLegacy", "analyzeImport", "renderUnified",
    "previewStatus", "importAnalysis", "previewTitle", "previewMeta", "previewGrid",
    "importTarget", "importCurrentWidth", "importCurrentHeight", "buildImportPlan", "importPlan",
  ],
  "tileset.html": [
    "tileLibrary", "atlasCanvas", "sliceCanvas", "manifestFile", "atlasFile",
    "exportManifest", "exportAtlas", "dirtyState", "chipCanvas", "chipRepeatCanvas",
  ],
};

for (const file of files) {
  const html = fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
  const ids = [...html.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map(
    (match) => match[1],
  );
  const duplicates = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];

  assert.deepEqual(duplicates, [], `${file} has duplicate IDs: ${duplicates.join(", ")}`);
  for (const id of requiredIds[file] ?? []) {
    assert.ok(ids.includes(id), `${file} is missing required control #${id}`);
  }

  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length > 0, `${file} has no JavaScript to check`);
  for (const [, attributes] of scripts) {
    const src = attributes.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];
    if (src && !/^(?:https?:)?\/\//i.test(src)) {
      assert.ok(
        fs.existsSync(new URL(src, new URL(`../${file}`, import.meta.url))),
        `${file} references missing script ${src}`,
      );
    }
  }

  const inlineScripts = scripts
    .filter((match) => !match[1].includes("application/json") && !/\bsrc\s*=/.test(match[1]))
    .map((match) => match[2]);

  if (!inlineScripts.length) continue;
  inlineScripts.forEach((source, index) => {
    new vm.Script(source, { filename: `${file}:inline-script-${index + 1}` });
  });
}

console.log(`Static HTML/JavaScript checks passed for ${files.join(" and ")}.`);
