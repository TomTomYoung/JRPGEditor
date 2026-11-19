export class TilesetInputError extends Error {
  constructor(message, fields = []) { super(message); this.fields = fields; }
}

/** Parse the user's value before Number can silently turn an empty field into zero. */
export function tilesetInteger(raw, { field, label, min = 0, max = Number.MAX_SAFE_INTEGER, optional = false } = {}) {
  const text = typeof raw === "string" ? raw.trim() : "";
  if (!text && optional) return undefined;
  const value = Number(text);
  if (!text || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text) ||
      !Number.isSafeInteger(value) || value < min || value > max) {
    const range = max === Number.MAX_SAFE_INTEGER ? `${min}以上の整数` : `${min}〜${max}の整数`;
    throw new TilesetInputError(`${label}は${range}を入力してください。${optional ? "空欄なら自動で決めます。" : "空欄や小数は使えません。"}`, [field]);
  }
  return value;
}

export function tilesetIntegerList(raw, options) {
  if (typeof raw !== "string" || !raw.trim()) throw new TilesetInputError(`${options.label}をカンマで区切って入力してください。`, [options.field]);
  return raw.split(",").map(part => tilesetInteger(part, options));
}
