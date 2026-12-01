import { context, surface, type Picture, type Surface } from "./canvas";
import { render, tileLimit, radius } from "./renderer";
import { layout } from "../crop";
import type { Edit } from "../types";
export function composition(
  img: Picture,
  edit: Edit,
  mode: "original" | "instagram" | "preview",
  cap?: number,
  output?: Surface,
) {
  const { crop: c, preset, intensity } = edit;
  const d = layout(img.width, img.height, c, mode, cap),
    out = output ?? surface(d.width, d.height);
  if (out.width !== d.width) out.width = d.width;
  if (out.height !== d.height) out.height = d.height;
  const ctx = context(out),
    bw = d.border,
    iw = d.width - 2 * bw,
    ih = d.height - 2 * bw;
  ctx.clearRect(0, 0, d.width, d.height);
  if (bw) {
    ctx.fillStyle = c.color;
    ctx.fillRect(0, 0, d.width, d.height);
  }
  const pad = radius(iw, ih) + 1,
    step = Math.max(1, tileLimit() - 2 * pad),
    cols = Math.ceil(iw / step),
    rows = Math.ceil(ih / step);
  const scratch = surface(1, 1);
  function tile(i: number) {
    const x = (i % cols) * step,
      y = Math.floor(i / cols) * step,
      w = Math.min(step, iw - x),
      h = Math.min(step, ih - y);
    const left = Math.max(0, x - pad),
      top = Math.max(0, y - pad);
    scratch.width = Math.min(iw, x + w + pad) - left;
    scratch.height = Math.min(ih, y + h + pad) - top;
    const s = context(scratch);
    s.imageSmoothingQuality = "high";
    s.translate(-left, -top);
    s.scale(iw / d.cw, ih / d.ch);
    s.translate(-d.left, -d.top);
    s.translate(d.rw / 2, d.rh / 2);
    s.rotate((c.turn * Math.PI) / 2);
    s.drawImage(img, -img.width / 2, -img.height / 2);
    const graded = render(scratch, preset, intensity, {
      x: left,
      y: top,
      width: iw,
      height: ih,
    });
    ctx.drawImage(graded, x - left, y - top, w, h, x + bw, y + bw, w, h);
  }
  return {
    out,
    count: cols * rows,
    tile,
    dispose() {
      scratch.width = scratch.height = 1;
    },
  };
}
export function preview(img: Picture, edit: Edit, cap: number, out?: Surface) {
  const job = composition(img, edit, "preview", cap, out);
  try {
    for (let i = 0; i < job.count; i++) job.tile(i);
    return job.out;
  } finally {
    job.dispose();
  }
}
