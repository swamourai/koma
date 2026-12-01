# Device and format limitations

- The pipeline targets SDR sRGB with an 8-bit output canvas. HDR gain maps, RAW development, wide-gamut export, embedded camera profiles and 16-bit TIFF output are outside its supported formats.
- JPEG, PNG and WebP support depends on the platform encoder. An unsupported requested encoder produces an error. Platform-supported AVIF, HEIC and other raster decodes may work. Animated sources contribute a single decoded frame.
- Tiling bounds GPU texture and scratch memory. A 50-megapixel source still needs roughly 191 MiB per full RGBA surface, plus decoder and encoder allocations. Mobile browsers can terminate an exhausted tab before JavaScript can report a failure. The original-resolution option always requests the selected crop at source scale. Choose Instagram size explicitly to reduce destination memory.
- Thumbnail and preview downsampling changes fine edges and grain sampling. Browser resampling, encoder quantization and display color management can also affect the final appearance. At equal resolution, the regression suite compares decoded lossless exports with preview pixels.
- Local filters use a compact four-direction neighborhood. Halation and bloom are approximations of optical scatter. Film looks are original artistic grades rather than measured sensitometric profiles.
- Batch export retains encoded files and the ZIP in memory. Smaller batches reduce peak memory. Normalized crop positions apply independently to differently sized source images.
- Chrome and WebKit phone simulations exercise layout and interactions. They do not measure physical Pixel 8 Pro or iPhone memory pressure, thermal behavior, GPU drivers, or the native share/download flow.
- Offline use requires a completed initial asset installation on HTTPS or localhost. The browser may evict storage. Back up valued presets with JSON export. Clearing site data removes presets and preferences.
