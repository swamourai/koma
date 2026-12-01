# Photographic and technical research

## Film references and grading targets

The stock names below identify artistic references. The calibration targets are KŌMA design decisions for display-referred photographs. Negative density, scanner exposure, printer filtration and lighting all influence how an actual roll looks.

| Reference | Published characteristic | Target for KŌMA |
| --- | --- | --- |
| Fujicolor Superia Premium 400 | Fujifilm describes vivid reproduction, sharp detail and careful skin rendering in a daylight-balanced negative. [Product bulletin](https://asset.fujifilm.com/www/jp/files/2019-12/3723e0912cf7e939bb07fd982b0ff9fa/datasheet_superiapremium400_01.pdf) | Tokyo 400 should separate foliage from red signage, anchor the blacks and preserve warmth in faces. Check red channel clipping against illuminated signs. |
| Kodak Portra 400 | Kodak emphasizes fine grain and skin reproduction over a wide range of lighting. [Portra 400 technical publication](https://www.kodakprofessional.com/sites/default/files/2025-07/e4050.pdf) | Soft Portrait should preserve separation across a range of skin tones, with a gentle highlight shoulder and subdued chroma. |
| Kodak Gold 200 | Kodak describes warm, saturated color, fine grain and sharpness. [Kodak Professional catalogue](https://kodakprofessional.com/sites/default/files/files/resources/Kodak%20Catalogue%20-%20Final%20-%20High%20Res%20%28Print%29.pdf) | Golden Days should warm sunlit highlights and yellows while allowing sky blue to survive. |
| CineStill 800T | The tungsten-balanced stock shows halation around bright light sources. Its backing and anti-halation treatment affect this behavior. [CineStill technical FAQ](https://cinestillfilm.com/pages/frequently-asked-questions) | After Dark should preserve the blue of ambient dusk and the warmth of lamps. A bright lamp next to a dark wall makes a better halation test than a full-frame white patch. |

Pape San describes his Signature treatment as a Superia-inspired look with emphatic blacks, color and grain. His Vintage, Night and Portraits collections address aged film, after-dark flash and facial character respectively. These distinctions suggest four separate calibration scenes for the editor: daylight street, low-contrast interior, mixed night lighting and faces. The published descriptions informed those scene choices. Every KŌMA recipe uses original settings. [Pape San’s collection](https://www.papesan.com/presets)

## Browser editor workflows

| Editor | Observation and design consequence |
| --- | --- |
| VSCO | Film X exposes stock character through adjustable controls. Live preset thumbnails let photographers evaluate a stock against their own subject. [Film X guide](https://support.vsco.co/en/articles/12698496-vsco-membership-how-to-use-film-x) |
| Lightroom | Adobe’s mobile workflow applies a saved collection of settings, varies its amount and saves a personal recipe. Keep the strength control near the selected look and give saved variants independent names. [Adobe mobile preset tutorial](https://www.adobe.com/learn/lightroom-cc/web/use-presets-in-lightroom-mobile) |
| FilmFX | The browser editor groups its recommendations by light and subject. Describe a preset in terms that help someone choose it for a particular photograph. [FilmFX](https://filmfx.app/) |
| PhotDev | Its guide distinguishes neutral bloom from red-orange halation and recommends inspecting grain at multiple scales. Preview comparisons should include small highlights and large, smooth fields. [PhotDev guide](https://phot.dev/guide/) |
| Lightframes | Its documentation describes local editing, installability, imported LUTs and applying one set of edits to multiple frames. File interchange and retaining edits between sessions are separate from retaining photographs. [Lightframes FAQ](https://www.lightframes.si/faq) |

## Rendering and licensing decisions

Camera exposure scales the light signal. An sRGB pixel must first undergo the inverse transfer function before a stop adjustment can behave as a light multiplier. Tone curves can then shape the toe and shoulder. Hue-selective adjustments and channel curves help separate colors which a global contrast or saturation setting moves together. Grain and neighboring-pixel effects require spatial coordinates and belong outside a pointwise color transform. [W3C sRGB transfer functions](https://www.w3.org/TR/css-color-4/#color-conversion-code), [CineStill on halation](https://cinestillfilm.com/pages/frequently-asked-questions)

Three.js provides a Cube LUT loader that represents the result as a 3D texture. Its MIT terms require retaining applicable notices when distributing copies or substantial portions. Evan Wallace’s glfx.js demonstrates GPU image filters under equivalent MIT terms. KŌMA uses an independent implementation, which avoids pulling a scene graph into a two-dimensional editor. Reference code, sample LUTs, competitor presets and reference photographs were excluded from the bundled preset collection. [Three.js Cube loader](https://threejs.org/docs/pages/LUTCubeLoader.html), [Three.js license](https://github.com/mrdoob/three.js/blob/dev/LICENSE), [glfx.js](https://github.com/evanw/glfx.js), [glfx.js license](https://github.com/evanw/glfx.js/blob/master/LICENSE)

Trilinear interpolation in a 3D LUT uses all eight surrounding lattice entries. An identity cube detects channel-order or half-texel errors. A cube that increases red while leaving green and blue alone detects axis swaps that might pass a grayscale-ramp test. Preview and export should sample the same LUT and render grain from stable image coordinates so tiled exports do not gain visible seams.

## Large images on mobile

One decoded 50-megapixel RGBA8 surface occupies about 191 MiB before a browser allocates a source decode, working surfaces, GPU storage and encoder memory. A small compressed JPEG can still incur this full cost. Android drivers expose different texture and framebuffer limits. Query the actual WebGL context, budget for all simultaneously live surfaces and release obsolete resources promptly. Browser APIs offer no portable measurement of available GPU memory. [MDN WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices), [Three.js texture memory](https://threejs.org/manual/pages/textures.html)

WebKit has separately tracked total canvas memory exhaustion and size-dependent readback failures. Historical thresholds from those reports apply to specific browser versions. Small processing tiles address GPU texture limits. A full-size destination canvas and the browser's image decoder or encoder can still exceed the device budget. A failed export should give the requested dimensions, preserve edits and let the photographer explicitly choose a smaller size. Physical Pixel and iPhone testing is needed to establish supported image sizes for a particular OS/browser combination. [WebKit canvas memory report](https://bugs.webkit.org/show_bug.cgi?id=195325), [WebKit canvas readback report](https://bugs.webkit.org/show_bug.cgi?id=230855)

## Built-in demonstration asset

The sample is an original synthetic scene created with the built-in ImageGen tool and encoded as WebP. The prompt was “Landscape 3:2, original photorealistic editorial street photograph, frame filled edge to edge. Blue hour on a narrow Shinjuku side street in Tokyo after a spring shower, several pedestrians at middle distance, vanishing point slightly left of center, warmly lit small izakaya storefronts and a few vivid red lanterns/signs on the right, pale green awnings, cool blue-gray office buildings and tangled overhead wires, soft reflections on asphalt. Quiet ordinary life, exquisitely composed realistic 35mm street photography with legible shadow detail and distinct color regions for a film grading demo. Natural restrained color, no exaggerated color grading, no overlays, no border, no caption, no logos or watermark.”
