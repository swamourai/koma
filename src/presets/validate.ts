import type { Preset } from "../types";
import { neutral } from "./index";
export function importPreset(text: string): Preset {
  const p = JSON.parse(text),
    num = (v: unknown, min: number, max: number) =>
      typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
  const vec = (v: unknown, lo: number, hi: number) =>
    Array.isArray(v) && v.length === 3 && v.every((n) => num(n, lo, hi));
  const fail = () => {
    throw Error("Invalid KŌMA preset configuration.");
  };
  if (
    !p ||
    typeof p.name !== "string" ||
    !p.name.trim() ||
    typeof p.description !== "string" ||
    typeof p.category !== "string" ||
    !Array.isArray(p.uses) ||
    !p.uses.every((v: unknown) => typeof v === "string") ||
    !num(p.defaultIntensity, 0, 100)
  )
    fail();
  for (const k of Object.keys(neutral))
    if (
      !num(
        p.grade?.[k],
        k === "exposure" ? -4 : -100,
        k === "exposure" ? 4 : 100,
      )
    )
      fail();
  for (const k of ["grain", "vignette", "sharpen", "bloom", "halation"])
    if (!num(p.film?.[k], 0, 100)) fail();
  for (const k of ["rgb", "red", "green", "blue"]) {
    const pts = p.curves?.[k];
    if (
      !Array.isArray(pts) ||
      pts.length < 2 ||
      pts.length > 256 ||
      pts.some(
        (v: number[], i: number) =>
          !Array.isArray(v) ||
          v.length !== 2 ||
          !num(v[0], 0, 1) ||
          !num(v[1], 0, 1) ||
          (i > 0 && v[0] <= pts[i - 1][0]),
      ) ||
      pts[0][0] !== 0 ||
      pts.at(-1)[0] !== 1
    )
      fail();
  }
  if (
    !Array.isArray(p.hsl) ||
    p.hsl.length !== 6 ||
    !p.hsl.every((v: unknown) => vec(v, -100, 100))
  )
    fail();
  for (const k of ["shadows", "midtones", "highlights"])
    if (!vec(p.tones?.[k], -100, 100)) fail();
  if (p.lut !== null) {
    const l = p.lut;
    if (
      !l ||
      !Number.isInteger(l.size) ||
      !num(l.size, 2, 65) ||
      !vec(l.min, -1e6, 1e6) ||
      !vec(l.max, -1e6, 1e6) ||
      l.min.some((v: number, i: number) => v >= l.max[i]) ||
      !Array.isArray(l.data) ||
      l.data.length !== 3 * l.size ** 3 ||
      !l.data.every(Number.isFinite)
    )
      fail();
  }
  return {
    ...p,
    id: crypto.randomUUID(),
    custom: true,
    name: p.name.trim().slice(0, 80),
  };
}
