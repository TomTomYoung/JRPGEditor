import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const sourcePath = "scripts/update-docs-current-state.mjs";
const tempPath = "/tmp/update-docs-current-state-fixed.mjs";
const source = readFileSync(sourcePath, "utf8");
const before = "  const matches = [...text.matchAll(regex)];";
const after = "  const flags = regex.flags.includes(\"g\") ? regex.flags : regex.flags + \"g\";\n  const matches = text.match(new RegExp(regex.source, flags)) || [];";
if (!source.includes(before)) throw new Error("matchAll anchor missing");
writeFileSync(tempPath, source.replace(before, after), "utf8");
await import(pathToFileURL(tempPath).href);
