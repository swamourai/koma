# KŌMA Film Studio

A mobile-first photographic darkroom for the browser. Import a photograph, select one of eight original film presets, adjust intensity and export. The bundled Shinjuku street scene is an original generated sample you can edit immediately.

## Run locally

Use Node.js 24 LTS and npm.

```sh
npm ci
npm run dev
```

Open the URL Vite prints. To run the production PWA locally, use `npm run build` followed by `npm run preview`. Open the site once and let the offline assets finish installing. On iOS, use Safari’s Share menu and Add to Home Screen. On Android, use the browser’s install action.

## Editing

- **Import** opens your device’s picker. Dropping a file or pasting an image also replaces the current photograph.
- Tap a thumbnail to apply its look. Drag **Intensity** to blend it with the original. Hold the photograph or **Hold original** to compare. **Split view** provides a movable divider.
- **Adjustments** contains light, color, curves, selective color, three-way grading and film effects. Undo and redo cover preset, crop and adjustment changes.
- In **Crop & frame**, select a ratio, rotate in quarter turns, then drag the photograph or use the position sliders. Zoom lets you reframe within the original aspect ratio. Borders stay inside the chosen output dimensions.
- **Preset tools** saves the current grade and intensity, imports 3D Cube files or KŌMA JSON, and duplicates recipes. Select a custom preset to rename or delete it. Use the heart to collect favorites.
- **Export** offers original or Instagram dimensions, a format and quality. Choose 100% for maximum encoder quality. Instagram sizing fits the chosen aspect into 1080 × 1920. Add carousel photographs to apply the same normalized crop, border and grading to all of them. A multi-photo export downloads one numbered ZIP.
- Imported photographs remain in memory. IndexedDB stores custom presets, favorites and export preferences. The service worker caches the application and its bundled sample. Export creates a new sRGB image from rendered pixels and drops source EXIF, including GPS.

## Build and deploy

```sh
npm run build
npm run preview
```

Deploy the **contents of dist/** to an HTTPS static host. Keep `sw.js`, `index.html`, the manifest, icons and assets together. Vite uses relative asset paths, so the same build works at a domain root or a GitHub Pages project subpath.

- **Netlify** — upload the generated dist folder, or set the repository build command to `npm run build` and the publish directory to `dist`.
- **GitHub Pages** — select **GitHub Actions** in Settings → Pages. Each push to `main` runs lint, unit tests and the production build, then publishes `dist/`. The workflow also supports manual deployment from the Actions tab.

## Verification

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium firefox webkit
npm run e2e
```

The browser suite uses the production build. It checks decoded output against reference pixels, persists presets across an offline reload under a project subpath, disables WebGL2 to exercise CPU fallback, and captures desktop and phone layouts. The large-image regression uses a desktop browser to import and export an 8192 × 6144 source.

## Project notes

- [Research and sources](docs/RESEARCH.md)
- [Engine and application architecture](docs/ARCHITECTURE.md)
- [Adding photographic presets](docs/PRESETS.md)
- [Device and format limitations](docs/LIMITATIONS.md)
