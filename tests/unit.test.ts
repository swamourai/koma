import { describe, it, expect } from "vitest";
import { gradeColor, curve, bake } from "../src/engine/color";
import { stocks } from "../src/presets";
import { importPreset } from "../src/presets/validate";
import { parseCube, lookup } from "../src/lut";
import { layout, freshCrop } from "../src/crop";
import { encoding } from "../src/export/encode";
describe("photographic transforms", () => {
  it("interpolates curve knots and clips endpoints", () => {
    expect(
      curve(
        [
          [0, 0.1],
          [0.5, 0.4],
          [1, 0.9],
        ],
        0.75,
      ),
    ).toBeCloseTo(0.65);
    expect(
      curve(
        [
          [0, 0],
          [1, 0.99],
        ],
        2,
      ),
    ).toBe(0.99);
  });
  it("makes eight different grades with neutral monochrome channels", () => {
    const colors = stocks.map((p) => gradeColor(p, [0.65, 0.36, 0.25]));
    expect(new Set(colors.map((c) => JSON.stringify(c)))).toHaveLength(8);
    expect(colors[6][0]).toBeCloseTo(colors[6][2]);
    expect(bake(stocks[0])).toBe(bake(stocks[0]));
  });
  it("interpolates a red-fastest 3D cube and rejects incomplete or reversed domains", () => {
    const rows = Array.from({ length: 8 }, (_, i) =>
      [i & 1, (i >> 1) & 1, i >> 2].join(" "),
    ).join("\n");
    const cube = parseCube('TITLE "test"\nLUT_3D_SIZE 2\n' + rows);
    expect(lookup(cube.data, 2, 0.25, 0.5, 0.75)).toEqual([0.25, 0.5, 0.75]);
    expect(() => parseCube("LUT_3D_SIZE 8\n0 0 0")).toThrow();
    expect(() =>
      parseCube("DOMAIN_MIN 2 0 0\nLUT_3D_SIZE 2\n" + rows),
    ).toThrow();
  });
  it("round trips a custom preset and rejects nonmonotone curves", () => {
    const p = importPreset(JSON.stringify(stocks[0]));
    expect(p.custom).toBe(true);
    expect(p.grade).toEqual(stocks[0].grade);
    expect(() =>
      importPreset(
        JSON.stringify({
          ...p,
          curves: {
            ...p.curves,
            red: [
              [1, 0],
              [0, 1],
            ],
          },
        }),
      ),
    ).toThrow();
  });
});
describe("crop and encoder contracts", () => {
  it("keeps 50 MP output uncapped and applies rotation before cropping", () => {
    const d = layout(8192, 6144, freshCrop, "original");
    expect([d.width, d.height]).toEqual([8192, 6144]);
    const c = layout(
      4000,
      3000,
      { ...freshCrop, turn: 1, ratio: "4:5", y: 1 },
      "original",
    );
    expect([c.width, c.height, c.top]).toEqual([3000, 3750, 250]);
  });
  it("fits a story into 1080 × 1920 and keeps borders inside the requested dimensions", () => {
    const c = layout(
      4000,
      6000,
      { ...freshCrop, ratio: "9:16", border: 5 },
      "instagram",
    );
    expect([c.width, c.height, c.border]).toEqual([1080, 1920, 54]);
  });
  it("maps maximum and adjustable quality to Canvas encoder values", () => {
    expect(
      encoding({ format: "jpeg", size: "original", quality: 100 }),
    ).toEqual({ type: "image/jpeg", quality: 1 });
    expect(
      encoding({ format: "webp", size: "instagram", quality: 74 }).quality,
    ).toBe(0.74);
  });
});
