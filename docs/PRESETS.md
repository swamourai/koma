# Creating a photographic preset

## From the editor

Choose the closest starting look. Use Adjustments to tune light, color, film effects, master/channel curves, six color sectors and shadows/midtones/highlights. Select Preset tools → Save as custom preset. The saved strength becomes its default intensity. Crop geometry belongs to the photograph and is excluded from the recipe. Export preset JSON for a portable backup.

Import JSON or LUT accepts KŌMA configurations and a single RGB 3D .cube table, 2–65 samples per axis, red varying fastest. DOMAIN_MIN and DOMAIN_MAX are honored. Tables are interpolated in normalized sRGB code values. Importing a LUT starts with neutral color and spatial settings. Files intended for log footage require the matching input transform before use.

## In the source

Add an entry to the stocks array in src/presets/index.ts with a unique ID, display name, category, description, intended subjects and default intensity. Use the existing stock factory, or supply a full Preset from src/types/index.ts. The library and renderer discover the new entry automatically.

- **grade** includes exposure in stops (−4 to +4), centered light/color controls (−100 to +100), saturation (−100 for monochrome) and fade.
- **curves** contains ordered input/output knots for rgb, red, green and blue. Include input endpoints 0 and 1, keep each axis within 0–1 and increase input strictly. Segments interpolate linearly.
- **hsl** contains six triples in red, yellow, green, cyan, blue and magenta order. Hue offsets are degrees. Saturation and luminance are signed adjustments. Nearest color sectors blend continuously.
- **tones** holds signed RGB offsets for shadows, midtones and highlights. Opposite shadow and highlight casts implement split toning.
- **lut** can be null or a parsed table with size, data and three-component domain bounds.
- **film** contains grain, vignette, sharpen, halation and bloom in the 0–100 range.

Calibrate with tests/fixtures/chart.png and photographs of mixed light, faces, foliage and highlights. Inspect the grayscale ramp for clipping, skin swatches for hue drift, and the light/dark boundary for halation. Compare at 0%, intermediate strength and 100%. Change one family of controls at a time. Rebuild and run the unit and browser tests before distributing a new collection.
