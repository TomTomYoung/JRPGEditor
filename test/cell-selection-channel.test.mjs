import assert from "node:assert/strict";
import test from "node:test";
import { createCellSelectionChannel, isCellSelectionMessage } from "../src/cell-selection-channel.mjs";

class FakeBroadcastChannel {
  static channels = new Map();
  constructor(name) {
    this.name = name;
    this.listeners = [];
    const peers = FakeBroadcastChannel.channels.get(name) || [];
    peers.push(this);
    FakeBroadcastChannel.channels.set(name, peers);
  }
  addEventListener(type, listener) { if (type === "message") this.listeners.push(listener); }
  postMessage(data) {
    for (const peer of FakeBroadcastChannel.channels.get(this.name) || []) {
      if (peer !== this) peer.listeners.forEach(listener => listener({ data }));
    }
  }
  close() { FakeBroadcastChannel.channels.set(this.name, (FakeBroadcastChannel.channels.get(this.name) || []).filter(peer => peer !== this)); }
}

test("validates the narrow coordinate-only protocol", () => {
  assert.equal(isCellSelectionMessage({ type: "dq1editor-cell-selection", version: 1, source: "map", x: 2, y: 3 }), true);
  assert.equal(isCellSelectionMessage({ type: "dq1editor-cell-selection", version: 1, source: "map", x: -1, y: 3 }), false);
  assert.equal(isCellSelectionMessage({ type: "other", version: 1, source: "map", x: 2, y: 3 }), false);
});

test("publishes between peers, ignores self messages, and can close", () => {
  FakeBroadcastChannel.channels.clear();
  const received = [];
  const gameplay = createCellSelectionChannel({ source: "gameplay", BroadcastChannelImpl: FakeBroadcastChannel });
  const visual = createCellSelectionChannel({ source: "visual", BroadcastChannelImpl: FakeBroadcastChannel, onSelection: selection => received.push(selection) });
  assert.equal(gameplay.publish(1, 2), true);
  assert.deepEqual(received, [{ x: 1, y: 2, source: "gameplay" }]);
  assert.equal(gameplay.publish(-1, 2), false);
  visual.close();
  gameplay.publish(3, 4);
  assert.equal(received.length, 1);
});

test("degrades to a no-op when BroadcastChannel is unavailable", () => {
  const channel = createCellSelectionChannel({ source: "preview", BroadcastChannelImpl: null });
  assert.equal(channel.available, false);
  assert.equal(channel.publish(0, 0), false);
});
