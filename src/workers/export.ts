import { encodeImage } from "../export/encode";
self.onmessage = async ({ data }) => {
  let img: ImageBitmap | undefined;
  try {
    img = await createImageBitmap(data.file, {
      imageOrientation: "from-image",
    });
    const blob = await encodeImage(img, data.edit, data.o, (progress) =>
      postMessage({ progress }),
    );
    postMessage({ blob });
  } catch (err) {
    postMessage({
      error:
        (err instanceof Error ? err.message : "Export failed") +
        " Try Instagram size or a smaller source image.",
    });
  } finally {
    img?.close();
  }
};
