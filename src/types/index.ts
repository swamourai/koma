export type RGB = [number, number, number];
export type Curve = [number, number][];
export type Cube = { size: number; data: number[]; min: RGB; max: RGB };
export interface Grade {
  exposure: number;
  brightness: number;
  contrast: number;
  highlights: number;
  shadows: number;
  whites: number;
  blacks: number;
  temperature: number;
  tint: number;
  saturation: number;
  vibrance: number;
  fade: number;
}
export interface Film {
  grain: number;
  vignette: number;
  sharpen: number;
  halation: number;
  bloom: number;
}
export interface Preset {
  id: string;
  name: string;
  description: string;
  category: string;
  uses: string[];
  defaultIntensity: number;
  grade: Grade;
  curves: Record<"rgb" | "red" | "green" | "blue", Curve>;
  hsl: RGB[];
  tones: { shadows: RGB; midtones: RGB; highlights: RGB };
  lut: Cube | null;
  film: Film;
  custom?: boolean;
}
export interface Crop {
  ratio: string;
  turn: number;
  x: number;
  y: number;
  zoom: number;
  border: number;
  color: string;
}
export interface Edit {
  preset: Preset;
  intensity: number;
  crop: Crop;
}
