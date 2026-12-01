import type { Cube, RGB } from "../types";
export const clamp = (v: number, lo = 0, hi = 1) =>
  Math.max(lo, Math.min(hi, v));
export function parseCube(text: string): Cube {
  let size = 0,
    min: RGB = [0, 0, 0],
    max: RGB = [1, 1, 1];
  const data: number[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.split("#")[0].trim();
    if (!line || /^TITLE\s/.test(line)) continue;
    const parts = line.split(/\s+/),
      key = parts[0];
    if (key === "LUT_3D_SIZE") {
      size = Number(parts[1]);
      if (!Number.isInteger(size) || size < 2 || size > 65)
        throw Error("Use a 3D LUT with 2–65 samples per axis.");
      continue;
    }
    const domain = key === "DOMAIN_MIN" || key === "DOMAIN_MAX";
    const values = (domain ? parts.slice(1) : parts).map(Number);
    if (values.length !== 3 || !values.every(Number.isFinite))
      throw Error("Invalid 3D .cube row.");
    if (key === "DOMAIN_MIN") min = values as RGB;
    else if (key === "DOMAIN_MAX") max = values as RGB;
    else data.push(...values);
  }
  if (!size || data.length !== 3 * size ** 3 || min.some((v, i) => v >= max[i]))
    throw Error("Invalid LUT dimensions or input domain.");
  return { size, min, max, data };
}
export function lookup(
  data: ArrayLike<number>,
  n: number,
  r: number,
  g: number,
  b: number,
  stride = 3,
): RGB {
  const pos = [r, g, b].map((v) => clamp(v) * (n - 1)),
    base = pos.map(Math.floor),
    f = pos.map((v, i) => v - base[i]);
  const out: RGB = [0, 0, 0];
  for (let k = 0; k < 8; k++) {
    const dx = k & 1,
      dy = (k >> 1) & 1,
      dz = k >> 2;
    const idx =
      stride *
      (Math.min(base[0] + dx, n - 1) +
        n *
          (Math.min(base[1] + dy, n - 1) + n * Math.min(base[2] + dz, n - 1)));
    const w =
      (dx ? f[0] : 1 - f[0]) * (dy ? f[1] : 1 - f[1]) * (dz ? f[2] : 1 - f[2]);
    for (let i = 0; i < 3; i++) out[i] += data[idx + i] * w;
  }
  return out;
}
