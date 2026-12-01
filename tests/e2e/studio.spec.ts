import { offlineHost } from "./offline-host";
import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import path from "node:path";
const chart = path.resolve("tests/fixtures/chart.png");
async function start(page: Page, url = "./") {
  await page.goto(url);
  await expect(page.getByText("Shinjuku at dusk.webp")).toBeVisible();
  await page
    .getByLabel("Import photograph", { exact: true })
    .setInputFiles(chart);
  await expect(page.getByText("chart.png", { exact: true })).toBeVisible();
}
const snapshot = (page: Page) =>
  page
    .locator('canvas[aria-label="Edited photograph"]')
    .evaluate((c: HTMLCanvasElement) => c.toDataURL());
test("import, grade, undo, compare and export the preview pixels", async ({
  page,
}, info) => {
  await start(page);
  const tokyo = await snapshot(page);
  await page.getByRole("button", { name: /After Dark Night/ }).click();
  await expect.poll(() => snapshot(page)).not.toBe(tokyo);
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  expect(await snapshot(page)).toBe(tokyo);
  await page.getByRole("button", { name: "Redo", exact: true }).click();
  await page.getByRole("button", { name: "Split view" }).click();
  await expect(page.getByLabel("Comparison position")).toBeVisible();
  await page.getByRole("button", { name: "Split view" }).click();
  const slider = page.getByRole("slider", { name: "Intensity", exact: true });
  await slider.focus();
  await slider.press("Home");
  const zero = await snapshot(page),
    original = await page
      .getByLabel("Original photograph", { exact: true })
      .evaluate((c: HTMLCanvasElement) => c.toDataURL());
  expect(zero).toBe(original);
  await slider.press("End");
  const graded = await snapshot(page);
  await slider.press("Home");
  await slider.press("ArrowRight");
  const partial = await snapshot(page);
  const midpoint = await page.evaluate(
    async ([z, f, m]) => {
      const arrays = await Promise.all(
        [z, f, m].map(async (url) => {
          const img = await createImageBitmap(await (await fetch(url)).blob()),
            c = document.createElement("canvas");
          c.width = img.width;
          c.height = img.height;
          const ctx = c.getContext("2d")!;
          ctx.drawImage(img, 0, 0);
          return ctx.getImageData(0, 0, c.width, c.height).data;
        }),
      );
      let err = 0;
      for (let i = 0; i < arrays[0].length; i++)
        err = Math.max(
          err,
          Math.abs(arrays[2][i] - (0.99 * arrays[0][i] + 0.01 * arrays[1][i])),
        );
      return err;
    },
    [zero, graded, partial],
  );
  expect(midpoint).toBeLessThan(2);
  await slider.press("End");
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await page.getByLabel("Image format").selectOption("png");
  const done = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PNG" }).click();
  const bytes = await readFile((await (await done).path())!);
  const difference = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = "data:image/png;base64," + b64;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    const a = ctx.getImageData(0, 0, c.width, c.height).data;
    const b = (
      document.querySelector(
        '[aria-label="Edited photograph"]',
      ) as HTMLCanvasElement
    )
      .getContext("2d")!
      .getImageData(0, 0, c.width, c.height).data;
    let max = 0,
      total = 0;
    for (let i = 0; i < a.length; i++) {
      const e = Math.abs(a[i] - b[i]);
      max = Math.max(e, max);
      total += e;
    }
    return { w: c.width, h: c.height, mean: total / a.length, max };
  }, bytes.toString("base64"));
  expect(difference.w).toBe(320);
  expect(difference.h).toBe(192);
  expect(difference.mean).toBeLessThan(1.2);
  expect(difference.max).toBeLessThan(6);
  if (info.project.name === "phone")
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
});
test("keeps custom presets and favorites offline and excludes imported photographs", async ({
  page,
}) => {
  const host = await offlineHost();
  try {
    await start(page, host.url);
    await page
      .getByRole("button", { name: "Preset tools", exact: true })
      .click();
    await page.getByRole("button", { name: "Save as custom preset" }).click();
    await page.getByLabel("Preset name").fill("Warm chart");
    await page
      .getByRole("button", { name: "Save preset", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Warm chart" }),
    ).toBeVisible();
    await page.getByLabel("Favorite preset", { exact: true }).click();
    await expect(
      page.getByLabel("Favorite preset", { exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller)
        await new Promise((r) =>
          navigator.serviceWorker.addEventListener("controllerchange", r, {
            once: true,
          }),
        );
    });
    host.close();
    await page.reload();
    await expect(page.getByText("Shinjuku at dusk.webp")).toBeVisible();
    await page.getByRole("button", { name: "Favorites", exact: true }).click();
    await expect(
      page.getByRole("button", { name: /Warm chart/ }),
    ).toBeVisible();
  } finally {
    host.close();
  }
});
test("rejects unsupported files and renders without WebGL2", async ({
  page,
}) => {
  await page.addInitScript(() => {
    for (const proto of [
      HTMLCanvasElement.prototype,
      ...(typeof OffscreenCanvas !== "undefined"
        ? [OffscreenCanvas.prototype]
        : []),
    ]) {
      const original = proto.getContext;
      Object.defineProperty(proto, "getContext", {
        value: function (type: string, ...args: unknown[]) {
          return type === "webgl2"
            ? null
            : Reflect.apply(original, this, [type, ...args]);
        },
      });
    }
  });
  await start(page);
  const a = await snapshot(page);
  await page.getByRole("button", { name: /Monochrome Black/ }).click();
  expect(await snapshot(page)).not.toBe(a);
  await page.getByLabel("Import photograph", { exact: true }).setInputFiles({
    name: "invalid.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("bad"),
  });
  await expect(page.getByRole("alert")).toContainText("Unsupported file");
});
test("default workspace screenshot", async ({ page }, info) => {
  await page.goto("./");
  await expect(page.getByText("Shinjuku at dusk.webp")).toBeVisible();
  await page.waitForFunction(
    () =>
      document.querySelectorAll('.thumbnail canvas[width="180"]').length === 8,
  );
  await page.screenshot({
    path: info.outputPath("workspace.png"),
    fullPage: true,
  });
});

test("exports a 50 MP original using the GPU and preserves the far edge", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "Large-memory desktop capability check",
  );
  test.setTimeout(180000);
  await page.addInitScript(() => {
    const original = WebGL2RenderingContext.prototype.drawArrays;
    WebGL2RenderingContext.prototype.drawArrays = function (...args) {
      document.documentElement.dataset.gpuDraw = "yes";
      return original.apply(this, args);
    };
  });
  await page.goto("./");
  const photo = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 8192;
    c.height = 6144;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#504c43";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#80bfe2";
    ctx.fillRect(8000, 6000, 192, 144);
    const url = c.toDataURL("image/jpeg", 0.98);
    c.width = c.height = 1;
    return url.split(",")[1];
  });
  await page
    .getByLabel("Import photograph", { exact: true })
    .setInputFiles({
      name: "large.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from(photo, "base64"),
    });
  await expect(page.getByText("large.jpg", { exact: true })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-gpu-draw", "yes");
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const pending = page.waitForEvent("download", { timeout: 150000 });
  await page.getByRole("button", { name: "Download JPEG" }).click();
  const bytes = await readFile((await (await pending).path())!);
  const result = await page.evaluate(async (base64) => {
    const img = new Image();
    img.src = "data:image/jpeg;base64," + base64;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, -8150, -6100);
    return {
      w: img.width,
      h: img.height,
      color: Array.from(ctx.getImageData(0, 0, 1, 1).data),
    };
  }, bytes.toString("base64"));
  expect([result.w, result.h]).toEqual([8192, 6144]);
  expect(result.color[2] - result.color[0]).toBeGreaterThan(30);
});

test("rotates an EXIF-oriented source, crops and exports a two-photo carousel", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "File interchange regression");
  await start(page);
  const jpeg = await page
    .getByLabel("Original photograph", { exact: true })
    .evaluate(
      (c: HTMLCanvasElement) => c.toDataURL("image/jpeg").split(",")[1],
    );
  const body = Buffer.from(jpeg, "base64");
  // APP1 with a little-endian TIFF IFD carrying orientation 6 (90 degrees).
  const exif = Buffer.from(
    "ffe1002245786966000049492a0008000000010012010300010000000600000000000000",
    "hex",
  );
  await page
    .getByLabel("Import photograph", { exact: true })
    .setInputFiles({
      name: "portrait.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.concat([body.subarray(0, 2), exif, body.subarray(2)]),
    });
  await expect(
    page.getByText("192 × 320", { exact: false }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Crop & frame" }).click();
  await page.getByLabel("Aspect ratio").selectOption("4:5");
  await page.getByRole("button", { name: "Rotate 90°" }).click();
  await page.getByRole("slider", { name: "Border size" }).focus();
  await page.getByRole("slider", { name: "Border size" }).press("ArrowRight");
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await page.getByLabel("Image format").selectOption("png");
  await page.getByLabel("Output size").selectOption("instagram");
  await page.getByLabel("Carousel photographs").setInputFiles(chart);
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download carousel" }).click();
  const { unzipSync } = await import("fflate");
  const entries = Object.values(
    unzipSync(await readFile((await (await pending).path())!)),
  );
  expect(entries.length).toBe(2);
  for (const entry of entries) {
    const bytes = Buffer.from(entry);
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([
      1080, 1350,
    ]);
    expect(bytes.includes(Buffer.from("Exif"))).toBe(false);
  }
});
