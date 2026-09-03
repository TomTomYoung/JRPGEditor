export const CELL_SELECTION_MESSAGE_TYPE = "dq1editor-cell-selection";
export const CELL_SELECTION_MESSAGE_VERSION = 1;
export const DEFAULT_CELL_SELECTION_CHANNEL = "dq1editor-current-cell";

export function isCellSelectionMessage(value) {
  return !!value
    && value.type === CELL_SELECTION_MESSAGE_TYPE
    && value.version === CELL_SELECTION_MESSAGE_VERSION
    && typeof value.source === "string"
    && Number.isInteger(value.x)
    && Number.isInteger(value.y)
    && value.x >= 0
    && value.y >= 0;
}

export function createCellSelectionChannel({
  source,
  onSelection = () => {},
  channelName = DEFAULT_CELL_SELECTION_CHANNEL,
  BroadcastChannelImpl = globalThis.BroadcastChannel,
} = {}) {
  if (typeof source !== "string" || !source) throw new Error("Cell selection channel source is required");
  if (typeof onSelection !== "function") throw new Error("Cell selection callback must be a function");
  if (typeof BroadcastChannelImpl !== "function") {
    return { available: false, publish: () => false, close: () => {} };
  }

  const channel = new BroadcastChannelImpl(channelName);
  channel.addEventListener("message", event => {
    if (!isCellSelectionMessage(event.data) || event.data.source === source) return;
    onSelection({ x: event.data.x, y: event.data.y, source: event.data.source });
  });
  return {
    available: true,
    publish(x, y) {
      const message = { type: CELL_SELECTION_MESSAGE_TYPE, version: CELL_SELECTION_MESSAGE_VERSION, source, x, y };
      if (!isCellSelectionMessage(message)) return false;
      channel.postMessage(message);
      return true;
    },
    close() { channel.close(); },
  };
}
