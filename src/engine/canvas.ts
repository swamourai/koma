export type Surface = HTMLCanvasElement | OffscreenCanvas;
export type Picture = Surface | ImageBitmap | HTMLImageElement;
export function surface(w: number, h: number): Surface {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
export function context(c: Surface) {
  const ctx = c.getContext("2d", { colorSpace: "srgb" }) as
    CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!ctx)
    throw Error(
      "Insufficient canvas memory. Choose Instagram size or a smaller photograph.",
    );
  return ctx;
}
