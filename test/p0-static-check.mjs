import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const files = ["index.html", "editor.html"];
const requiredIds = {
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

  const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter((match) => !/\bsrc\s*=/.test(match[1]))
    .map((match) => match[2]);

  assert.ok(inlineScripts.length > 0, `${file} has no inline JavaScript to check`);
  inlineScripts.forEach((source, index) => {
    new vm.Script(source, { filename: `${file}:inline-script-${index + 1}` });
  });
}

console.log(`Static HTML/JavaScript checks passed for ${files.join(" and ")}.`);
