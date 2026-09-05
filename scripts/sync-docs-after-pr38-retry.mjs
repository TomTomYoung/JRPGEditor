import "./sync-docs-after-pr38.mjs";
import { readFileSync, writeFileSync } from "node:fs";

const path = "doc/progress.md";
const text = readFileSync(path, "utf8");
writeFileSync(path, text.replace(/\n+$/, "\n"));
