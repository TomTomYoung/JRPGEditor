/** Track the two files needed to resume a tileset, independently of view state. */
export class TilesetSaveState {
  constructor(parts = { definition: null, pixels: null }) { this.reset(parts); }
  reset(parts, name = "") {
    this.token = {}; this.baseline = { ...parts }; this.name = name; this.last = null;
  }
  changed(parts) {
    return { definition: parts.definition !== this.baseline.definition, pixels: parts.pixels !== this.baseline.pixels };
  }
  dirty(parts) { return Object.values(this.changed(parts)).some(Boolean); }
  capture(parts) { return { token: this.token, parts: { ...parts } }; }
  openedPixels(pixels) {
    this.token = {}; this.baseline.pixels = pixels; this.last = null;
  }
  exported(checkpoint, filename, scope) {
    if (checkpoint.token !== this.token) return false;
    if (scope === "definition" || scope === "bundle") this.baseline.definition = checkpoint.parts.definition;
    if (scope === "pixels" || scope === "bundle") this.baseline.pixels = checkpoint.parts.pixels;
    this.last = { filename, scope };
    return true;
  }
}
