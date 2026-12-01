import type { Crop } from "../types";
export const freshCrop: Crop = {
  ratio: "Original",
  turn: 0,
  x: 0.5,
  y: 0.5,
  zoom: 1,
  border: 0,
  color: "#ffffff",
};
export const ratios = ["Original", "1:1", "3:4", "4:5", "9:16", "16:9"];
export function layout(
  w: number,
  h: number,
  c: Crop,
  mode: "original" | "instagram" | "preview",
  cap = 1400,
) {
  const rw = c.turn % 2 ? h : w,
    rh = c.turn % 2 ? w : h;
  const [a, b] = c.ratio.split(":").map(Number),
    ratio = c.ratio === "Original" ? rw / rh : a / b;
  const cw = Math.min(rw, rh * ratio) / c.zoom,
    ch = cw / ratio;
  const scale =
    mode === "original"
      ? 1
      : mode === "instagram"
        ? Math.min(1080 / cw, 1920 / ch)
        : Math.min(1, cap / Math.max(cw, ch));
  const width = Math.max(1, Math.round(cw * scale)),
    height = Math.max(1, Math.round(ch * scale));
  const border = Math.round((Math.min(width, height) * c.border) / 100);
  const innerRatio = (width - 2 * border) / (height - 2 * border);
  const sourceWidth = Math.min(cw, ch * innerRatio);
  const sourceHeight = sourceWidth / innerRatio;
  return {
    width,
    height,
    cw: sourceWidth,
    ch: sourceHeight,
    rw,
    rh,
    left: (rw - sourceWidth) * c.x,
    top: (rh - sourceHeight) * c.y,
    border,
  };
}
