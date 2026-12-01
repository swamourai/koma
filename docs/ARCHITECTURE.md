# Architecture

## Implementation plan

1. Establish the film references, client privacy model and mobile memory budget.
2. Build and validate the pointwise grade, 3D table sampler and spatial effects.
3. Share crop composition and rendering between an interactive preview and a tiled, original-source export.
4. Connect the editor, preset library, custom recipe interchange, persistence and offline shell.
5. Exercise the production build with reference pixels, real downloads and mobile viewports.

## Pixel path

`editor/photo.ts` uses the browser decoder with EXIF orientation and normal color conversion. A reduced sRGB canvas drives the workspace. The session keeps the original compressed Blob so export can decode it again. The full decoded bitmap is released after preview generation.

`engine/color.ts` compiles each immutable preset into a cached 33³ RGB lattice. Exposure is a linear-light stop multiplier. The working grade then applies zonal light adjustments, color casts, master and channel curves, interpolated adjustments across six hue sectors, saturation, vibrance, fade and any imported 3D LUT. Human controls use display-referred values. The finite sampled lattice is a deliberate speed and memory trade-off. The cache uses weak keys so discarded history can be collected.

`engine/renderer.ts` uploads the lattice to an RGBA8 3D texture. A full-screen triangle samples at texel centers with trilinear filtering. `shaders/film.ts` applies local unsharp masking, directional highlight-edge halation, bloom, vignette and deterministic luminance-modulated grain. Noise coordinates use the full composition position. The final mix applies intensity to the entire look. Zero intensity bypasses grading. The CPU implementation uses the same baked bytes, interpolation, integer hash and neighboring-pixel formula.

`crop/index.ts` computes a source rectangle in rotated coordinates, retaining normalized position across resolutions. `engine/compose.ts` maps that source rectangle into the output frame. Each tile includes overlap for the largest neighborhood sample. Only the tile interior reaches the destination. That prevents color fringes and sharpening seams. Tiles are capped at 1536 pixels and the reported maximum texture size. Borders are composed outside the image content and remain inside the target frame.

## Export and memory

`workers/export.ts` decodes the original and renders when Worker, OffscreenCanvas and bitmap decoding are available. The main-thread counterpart yields between tiles. Both call `export/encode.ts`. After each file, the engine releases the destination and scratch surfaces and closes bitmaps. Each export worker terminates. The app verifies the returned encoder MIME type. Batch export processes files sequentially, then stores their already-compressed bytes in a ZIP.

## Application state

React owns a bounded undo stack of immutable edits. Pointer drags share a single undo entry. A recipe includes its grade, curves, selective adjustments, tonal colors, optional LUT and spatial effects. A separate crop object describes composition. The renderer has no React dependency.

The file picker, drop target and paste listener share one import path. A generation counter prevents a slow decode from replacing a newer photo. Export captures the current source, edit and preferences. Custom configurations are validated before admission. IndexedDB updates complete on transaction commit.

## Static deployment and privacy

The production build hashes its static assets into a service-worker cache namespace scoped to the deployment path. An install preloads the complete shell, worker and sample asset. Activating a new version removes older caches for this application scope. User images, file URLs and output blobs never enter the precache list. The application has no analytics or network processing endpoints.
