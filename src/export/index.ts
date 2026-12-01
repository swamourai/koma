import type { Edit } from "../types";
import { decode } from "../editor/photo";
import { encodeImage, type Options } from "./encode";
export type { Options } from "./encode";
export async function exportPhoto(
  file: Blob,
  edit: Edit,
  o: Options,
  progress: (n: number) => void,
) {
  if (
    typeof Worker !== "undefined" &&
    typeof OffscreenCanvas !== "undefined" &&
    typeof createImageBitmap === "function"
  ) {
    const worker = new Worker(
      new URL("../workers/export.ts", import.meta.url),
      { type: "module" },
    );
    try {
      return await new Promise<Blob>((resolve, reject) => {
        worker.onmessage = ({ data }) => {
          if (data.blob) resolve(data.blob);
          else if (data.error) reject(Error(data.error));
          else progress(data.progress);
        };
        worker.onerror = () =>
          reject(
            Error(
              "Export worker stopped. Try Instagram size to use less memory.",
            ),
          );
        worker.postMessage({ file, edit, o });
      });
    } finally {
      worker.terminate();
    }
  }
  const img = await decode(file);
  try {
    return await encodeImage(img, edit, o, progress);
  } finally {
    if ("close" in img) img.close();
  }
}
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
