import { vertex, fragment } from "../shaders/film";
import { surface, context, type Surface } from "./canvas";
import { bake, GRID } from "./color";
import type { Preset } from "../types";
import { lookup, clamp } from "../lut";
type Tile = { x: number; y: number; width: number; height: number };
export const radius = (w: number, h: number) =>
  Math.max(1, Math.round(Math.max(w, h) / 420));
function buildGPU() {
  const target = surface(1, 1);
  const gl = target.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: false,
    antialias: false,
    preserveDrawingBuffer: true,
  }) as WebGL2RenderingContext | null;
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(s) ?? "Shader error");
    gl.attachShader(program, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error("Shader link failed");
  gl.useProgram(program);
  const rgba = gl.createTexture(),
    cube = gl.createTexture();
  const u = (name: string) => gl.getUniformLocation(program, name);
  gl.uniform1i(u("photo"), 0);
  gl.uniform1i(u("colors"), 1);
  let last: Preset | undefined;
  return {
    limit: gl.getParameter(gl.MAX_TEXTURE_SIZE) as number,
    draw(src: Surface, p: Preset, intensity: number, t: Tile) {
      if (gl.isContextLost()) throw Error("Graphics context lost");
      if (target.width !== src.width) target.width = src.width;
      if (target.height !== src.height) target.height = src.height;
      gl.viewport(0, 0, target.width, target.height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, rgba);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      if (last !== p) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_3D, cube);
        for (const axis of [
          gl.TEXTURE_WRAP_S,
          gl.TEXTURE_WRAP_T,
          gl.TEXTURE_WRAP_R,
        ])
          gl.texParameteri(gl.TEXTURE_3D, axis, gl.CLAMP_TO_EDGE);
        for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
          gl.texParameteri(gl.TEXTURE_3D, filter, gl.LINEAR);
        gl.texImage3D(
          gl.TEXTURE_3D,
          0,
          gl.RGBA8,
          GRID,
          GRID,
          GRID,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          bake(p),
        );
        last = p;
      }
      gl.uniform2f(u("origin"), t.x, t.y);
      gl.uniform2f(u("extent"), t.width, t.height);
      gl.uniform1f(u("strength"), intensity / 100);
      gl.uniform1f(u("radius"), radius(t.width, t.height));
      for (const key of [
        "grain",
        "vignette",
        "sharpen",
        "halation",
        "bloom",
      ] as const)
        gl.uniform1f(u(key), p.film[key] / (key === "grain" ? 500 : 100));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (gl.getError() !== gl.NO_ERROR) throw Error("GPU rendering failed");
      return target;
    },
  };
}
let gpu: ReturnType<typeof buildGPU> | undefined;
function backend() {
  if (gpu === undefined) {
    try {
      gpu = buildGPU();
    } catch {
      gpu = null;
    }
  }
  return gpu;
}
export function tileLimit() {
  return Math.min(1536, backend()?.limit ?? 1536);
}
export function render(
  src: Surface,
  p: Preset,
  intensity: number,
  t: Tile,
): Surface {
  if (intensity === 0) return src;
  const hardware = backend();
  if (hardware) {
    try {
      return hardware.draw(src, p, intensity, t);
    } catch {
      gpu = null;
    }
  }
  const w = src.width,
    h = src.height,
    input = context(src).getImageData(0, 0, w, h),
    ctx = context(src),
    output = ctx.createImageData(w, h);
  const data = input.data,
    lut = bake(p),
    f = p.film,
    rad = radius(t.width, t.height);
  const index = (x: number, y: number) =>
    4 * (clamp(x, 0, w - 1) + clamp(y, 0, h - 1) * w);
  const lum = (i: number) =>
    (data[i] * 0.2126 + data[i + 1] * 0.7152 + data[i + 2] * 0.0722) / 255;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = 4 * (x + y * w),
        c = lookup(
          lut,
          GRID,
          data[i] / 255,
          data[i + 1] / 255,
          data[i + 2] / 255,
          4,
        );
      const neighbors = [
        index(x - 1, y),
        index(x + 1, y),
        index(x, y - 1),
        index(x, y + 1),
      ];
      const glow =
        [
          index(x - rad, y),
          index(x + rad, y),
          index(x, y - rad),
          index(x, y + rad),
        ].reduce((s, j) => s + Math.max(0, lum(j) - 0.68), 0) / 4;
      const l = lum(i),
        edge = Math.max(0, glow - Math.max(0, l - 0.68)),
        px = x + t.x + 0.5,
        py = y + t.y + 0.5,
        scale = Math.max(1, Math.max(t.width, t.height) / 2000);
      let seed =
        Math.imul(Math.floor(px / scale), 1597334677) ^
        Math.imul(Math.floor(py / scale), 3812015801);
      seed = Math.imul(seed ^ (seed >>> 16), 2246822519);
      const noise =
        (((((seed ^ (seed >>> 13)) >>> 0) / 4294967295 - 0.5) * f.grain) /
          500) *
        (0.35 + 0.65 * (1 - Math.abs(2 * l - 1)));
      const vignette =
        1 -
        (f.vignette / 100) *
          Math.min(
            1,
            2 * ((px / t.width - 0.5) ** 2 + (py / t.height - 0.5) ** 2),
          );
      const sharp =
        255 * (l - neighbors.reduce((sum, j) => sum + lum(j), 0) / 4);
      for (let k = 0; k < 3; k++) {
        const value =
          (c[k] +
            (sharp * f.sharpen) / 100 +
            (255 * edge * (f.halation * [1, 0.19, 0.06][k] + f.bloom)) / 100) *
            vignette +
          noise * 255;
        output.data[i + k] =
          data[i + k] +
          ((clamp(value, 0, 255) - data[i + k]) * intensity) / 100;
      }
      output.data[i + 3] = data[i + 3];
    }
  ctx.putImageData(output, 0, 0);
  return src;
}
