function assertBuffer(pixels, width, height) {
  if (!Number.isInteger(width) || width <= 0 || !Number.isInteger(height) || height <= 0) {
    throw new TypeError("width and height must be positive integers");
  }
  if (!(pixels instanceof Uint8ClampedArray) || pixels.length !== width * height * 4) {
    throw new TypeError("pixels must be an RGBA Uint8ClampedArray matching width and height");
  }
}

function assertColor(color) {
  if (!Array.isArray(color) || color.length !== 4 || color.some(value => !Number.isInteger(value) || value < 0 || value > 255)) {
    throw new TypeError("color must contain four bytes");
  }
}

export function pixelOffset(width, x, y) {
  return (y * width + x) * 4;
}

export function getPixel(pixels, width, height, x, y) {
  assertBuffer(pixels, width, height);
  if (x < 0 || y < 0 || x >= width || y >= height) return null;
  return [...pixels.subarray(pixelOffset(width, x, y), pixelOffset(width, x, y) + 4)];
}

export function paintPixel(pixels, width, height, x, y, color) {
  assertBuffer(pixels, width, height);
  assertColor(color);
  const output = new Uint8ClampedArray(pixels);
  if (x >= 0 && y >= 0 && x < width && y < height) output.set(color, pixelOffset(width, x, y));
  return output;
}

export function drawLine(pixels, width, height, from, to, color) {
  assertBuffer(pixels, width, height);
  assertColor(color);
  const output = new Uint8ClampedArray(pixels);
  let x = from.x, y = from.y;
  const dx = Math.abs(to.x - x), sx = x < to.x ? 1 : -1;
  const dy = -Math.abs(to.y - y), sy = y < to.y ? 1 : -1;
  let error = dx + dy;
  while (true) {
    if (x >= 0 && y >= 0 && x < width && y < height) output.set(color, pixelOffset(width, x, y));
    if (x === to.x && y === to.y) break;
    const doubled = error * 2;
    if (doubled >= dy) { error += dy; x += sx; }
    if (doubled <= dx) { error += dx; y += sy; }
  }
  return output;
}

export function drawRectangle(pixels, width, height, from, to, color, filled = false) {
  assertBuffer(pixels, width, height);
  assertColor(color);
  const output = new Uint8ClampedArray(pixels);
  const left = Math.min(from.x, to.x), right = Math.max(from.x, to.x);
  const top = Math.min(from.y, to.y), bottom = Math.max(from.y, to.y);
  for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
    if (filled || x === left || x === right || y === top || y === bottom) {
      if (x >= 0 && y >= 0 && x < width && y < height) output.set(color, pixelOffset(width, x, y));
    }
  }
  return output;
}

export function floodFill(pixels, width, height, x, y, color) {
  assertBuffer(pixels, width, height);
  assertColor(color);
  const target = getPixel(pixels, width, height, x, y);
  if (!target || target.every((value, index) => value === color[index])) return new Uint8ClampedArray(pixels);
  const output = new Uint8ClampedArray(pixels), pending = [[x, y]], seen = new Set();
  while (pending.length) {
    const [px, py] = pending.pop(), key = `${px},${py}`;
    if (seen.has(key) || px < 0 || py < 0 || px >= width || py >= height) continue;
    seen.add(key);
    const offset = pixelOffset(width, px, py);
    if (!target.every((value, index) => output[offset + index] === value)) continue;
    output.set(color, offset);
    pending.push([px - 1, py], [px + 1, py], [px, py - 1], [px, py + 1]);
  }
  return output;
}

export function flipPixels(pixels, width, height, axis) {
  assertBuffer(pixels, width, height);
  if (axis !== "horizontal" && axis !== "vertical") throw new TypeError("axis must be horizontal or vertical");
  const output = new Uint8ClampedArray(pixels.length);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const sourceX = axis === "horizontal" ? width - 1 - x : x;
    const sourceY = axis === "vertical" ? height - 1 - y : y;
    output.set(pixels.subarray(pixelOffset(width, sourceX, sourceY), pixelOffset(width, sourceX, sourceY) + 4), pixelOffset(width, x, y));
  }
  return output;
}

export function rotatePixels(pixels, width, height, clockwise = true) {
  assertBuffer(pixels, width, height);
  const output = new Uint8ClampedArray(pixels.length), outputWidth = height, outputHeight = width;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const dx = clockwise ? height - 1 - y : y;
    const dy = clockwise ? x : width - 1 - x;
    output.set(pixels.subarray(pixelOffset(width, x, y), pixelOffset(width, x, y) + 4), pixelOffset(outputWidth, dx, dy));
  }
  return { pixels: output, width: outputWidth, height: outputHeight };
}

export function replaceColor(pixels, width, height, from, to) {
  assertBuffer(pixels, width, height);
  assertColor(from); assertColor(to);
  const output = new Uint8ClampedArray(pixels);
  for (let offset = 0; offset < output.length; offset += 4) {
    if (from.every((value, index) => output[offset + index] === value)) output.set(to, offset);
  }
  return output;
}
