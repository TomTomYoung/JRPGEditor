import { readFileSync, writeFileSync } from "node:fs";

const path = "doc/current-spec.md";
let text = readFileSync(path, "utf8");
const before = "-一部 advanced slicer / seam-neighbor preview";
const after = "- 一部 advanced slicer / seam-neighbor preview";
const first = text.indexOf(before);
if (first < 0) throw new Error("expected current-spec typo anchor not found");
if (text.indexOf(before, first + before.length) >= 0) throw new Error("current-spec typo anchor is not unique");
text = text.slice(0, first) + after + text.slice(first + before.length);
writeFileSync(path, text, "utf8");
console.log("Fixed PR36 documentation typo");
