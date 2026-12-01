import type { Edit } from "../types";
import { composition } from "../engine/compose";
import { context, type Picture } from "../engine/canvas";
export interface Options {
  format: "jpeg" | "png" | "webp";
  quality: number;
  size: "original" | "instagram";
}
export function encoding(o: Options) {
  return {
    type: "image/" + o.format,
    quality: Math.min(1, Math.max(0.01, o.quality / 100)),
  };
}
export async function encodeImage(
  img: Picture,
  edit: Edit,
  o: Options,
  progress: (n: number) => void,
) {
  const job = composition(img, edit, o.size);
  try {
    for (let i = 0; i < job.count; i++) {
      job.tile(i);
      progress(Math.round((90 * (i + 1)) / job.count));
      await new Promise((r) => setTimeout(r, 0));
    }
    const canvas = job.out,
      ctx = context(canvas);
    if (o.format === "jpeg") {
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    const opts = encoding(o);
    const blob =
      "convertToBlob" in canvas
        ? await canvas.convertToBlob(opts)
        : await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, opts.type, opts.quality),
          );
    if (!blob || blob.type !== opts.type)
      throw Error(
        "This browser could not encode the selected format. Try JPEG or PNG.",
      );
    progress(100);
    return blob;
  } finally {
    job.dispose();
    job.out.width = job.out.height = 1;
  }
}
