import type { Curve, Preset, RGB } from "../types";
import { clamp, lookup } from "../lut";
export function curve(points: Curve, x: number) {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1],
      [c, d] = points[i];
    if (x <= c) return b + (d - b) * clamp((x - a) / (c - a));
  }
  return points.at(-1)![1];
}
const linear = (v: number) =>
  v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const encoded = (v: number) =>
  v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
export function gradeColor(p: Preset, input: RGB): RGB {
  const a = p.grade;
  let c = input.map((v) => encoded(linear(v) * 2 ** a.exposure));
  const y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2],
    lo = (1 - clamp(y)) ** 2,
    hi = clamp(y) ** 2,
    mid = 1 - lo - hi;
  const lift =
    (a.shadows * lo * 0.24 +
      a.highlights * hi * 0.24 +
      a.blacks * lo ** 3 * 0.25 +
      a.whites * hi ** 3 * 0.25 +
      a.brightness * 0.3) /
    100;
  c = c.map(
    (v, i) =>
      (v - 0.45) * (1 + a.contrast * 0.009) +
      0.45 +
      lift +
      ([
        a.temperature * 0.085 + a.tint * 0.035,
        -a.tint * 0.07,
        -a.temperature * 0.085 + a.tint * 0.035,
      ][i] +
        p.tones.shadows[i] * lo +
        p.tones.midtones[i] * mid +
        p.tones.highlights[i] * hi) /
        100,
  );
  c = c.map((v, i) =>
    curve(
      p.curves[(["red", "green", "blue"] as const)[i]],
      curve(p.curves.rgb, clamp(v)),
    ),
  );
  const mx = Math.max(...c),
    mn = Math.min(...c),
    delta = mx - mn;
  let h = delta
    ? mx === c[0]
      ? (c[1] - c[2]) / delta
      : mx === c[1]
        ? 2 + (c[2] - c[0]) / delta
        : 4 + (c[0] - c[1]) / delta
    : 0;
  h = (h + 6) % 6;
  const band = Math.floor(h),
    w = h - band,
    sel = p.hsl[band].map((v, i) => v * (1 - w) + p.hsl[(band + 1) % 6][i] * w);
  const hue = (h + sel[0] / 60 + 6) % 6;
  const X = delta * (1 - Math.abs((hue % 2) - 1));
  c = [
    [delta, X, 0],
    [X, delta, 0],
    [0, delta, X],
    [0, X, delta],
    [X, 0, delta],
    [delta, 0, X],
  ][Math.floor(hue)].map((v) => v + mn);
  const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  c = c.map(
    (v) =>
      l +
      (v - l) *
        (1 + a.saturation / 100) *
        (1 + sel[1] / 100) *
        (1 + (a.vibrance / 100) * (1 - delta)) +
      (sel[2] * delta) / 100,
  );
  c = c.map((v) => v * (1 - a.fade * 0.003) + a.fade * 0.002);
  if (p.lut) {
    const lut = p.lut,
      q = c.map((v, i) => (v - lut.min[i]) / (lut.max[i] - lut.min[i]));
    c = lookup(lut.data, lut.size, q[0], q[1], q[2]);
  }
  return c.map((v) => clamp(v)) as RGB;
}
export const GRID = 33;
const cache = new WeakMap<Preset, Uint8Array>();
export function bake(p: Preset) {
  const found = cache.get(p);
  if (found) return found;
  const data = new Uint8Array(GRID ** 3 * 4);
  for (let b = 0; b < GRID; b++)
    for (let g = 0; g < GRID; g++)
      for (let r = 0; r < GRID; r++) {
        const c = gradeColor(p, [
            r / (GRID - 1),
            g / (GRID - 1),
            b / (GRID - 1),
          ]),
          i = 4 * (r + GRID * (g + GRID * b));
        data.set(
          c.map((v) => Math.round(v * 255)),
          i,
        );
        data[i + 3] = 255;
      }
  cache.set(p, data);
  return data;
}
