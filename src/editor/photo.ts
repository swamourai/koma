import { context, surface, type Picture } from "../engine/canvas";
export async function decode(
  blob: Blob,
): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(blob, {
        imageOrientation: "from-image",
        colorSpaceConversion: "default",
      });
    } catch {
      /* Try the platform image decoder. */
    }
  }
  const img = new Image(),
    url = URL.createObjectURL(blob);
  try {
    img.src = url;
    await img.decode();
    return img;
  } catch {
    throw Error(
      "This image could not be decoded. Try a JPEG, PNG or WebP photograph.",
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function scaled(img: Picture, cap: number) {
  const s = Math.min(1, cap / Math.max(img.width, img.height)),
    c = surface(
      Math.max(1, Math.round(img.width * s)),
      Math.max(1, Math.round(img.height * s)),
    );
  const ctx = context(c);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
export async function openPhoto(blob: Blob, name: string) {
  if (
    blob.type &&
    !/^image\/(jpeg|png|webp|avif|gif|bmp|heic|heif|tiff)$/i.test(blob.type)
  )
    throw Error("Unsupported file. Choose a JPEG, PNG or WebP photograph.");
  const img = await decode(blob);
  try {
    return {
      blob,
      name,
      width: img.width,
      height: img.height,
      preview: scaled(img, 1440),
    };
  } finally {
    if ("close" in img) img.close();
  }
}
export type Photo = Awaited<ReturnType<typeof openPhoto>>;
