export const UNIFIED_PREVIEW_HANDOFF_KEY = "dq1editor-unified-preview-v2";

export function downloadUnifiedJson(text, filename, {
  documentImpl = globalThis.document,
  URLImpl = globalThis.URL,
  BlobImpl = globalThis.Blob,
} = {}) {
  if (typeof text !== "string" || !text) throw new Error("Unified JSON text is required");
  const url = URLImpl.createObjectURL(new BlobImpl([text], { type: "application/json" }));
  const anchor = documentImpl.createElement("a");
  anchor.href = url;
  anchor.download = filename || "dq1editor-map-v2.json";
  documentImpl.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URLImpl.revokeObjectURL(url);
}

export function openUnifiedPreview(text, {
  storage = globalThis.localStorage,
  openWindow = url => globalThis.open(url, "dq1editor-unified-preview"),
  previewUrl = "./unified-preview.html",
} = {}) {
  if (typeof text !== "string" || !text) throw new Error("Unified JSON text is required");
  if (globalThis.studioPreview) return globalThis.studioPreview(text);
  storage.setItem(UNIFIED_PREVIEW_HANDOFF_KEY, text);
  try {
    if (!openWindow(previewUrl)) throw new Error("Preview window was blocked");
  } catch (error) {
    if (storage.getItem(UNIFIED_PREVIEW_HANDOFF_KEY) === text) storage.removeItem(UNIFIED_PREVIEW_HANDOFF_KEY);
    throw error;
  }
}

export function consumeUnifiedPreviewHandoff(storage) {
  try {
    const target = storage || globalThis.localStorage;
    const text = target.getItem(UNIFIED_PREVIEW_HANDOFF_KEY);
    if (text != null) target.removeItem(UNIFIED_PREVIEW_HANDOFF_KEY);
    return text;
  } catch {
    return null;
  }
}
