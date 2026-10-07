# P1 scope r001

Frozen inventory at master `bb12f92d3970339876716fccd12c13e62aa0e477` (PR #80).

- `scope.json`: audited purposes and expected lower bounds.
- `inventory.json`: resolved IDs, frame timing, distinct RGBA counts, masks, castle preflight.
- `source-dependencies.json`: 931 baseline Git blob hashes and SHA-256 values.
- `next-batch.json`: planned castle wall variants; no new asset collection is registered.
- `scripts/audit.py --check`: verify dependency bytes and reproduce inventory.
- `scripts/verify_manifest.mjs`: 71 tileset manifests and next-batch ID checks.
- `evidence/`: actual results of this inventory run.

See [制作・範囲記録](../../../doc/p1-scope-r001.md). No new art, catalog change, gameplay apply, or batch-specific browser rerun is claimed here; standard browser CI is reported separately.
