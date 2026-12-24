# Asset production

Keep the supplied .blend files intact. Use a separate working copy for regeneration. The Canadian variant of the original sign generator reuses the same die, materials, post and fastening routines, then emits Highway1.blend and src/sign-kits-ca.js. Run the following from the project root, in the Canadian environment.

```sh
blender -b --factory-startup --threads 1 --python-exit-code 1 --python art/canada-signs.py
node tools/crinale.mjs
node tools/riva.mjs
node tools/relief.mjs
node tools/crinale.mjs --check
node tools/riva.mjs --check
```

The three survey outputs have the suffix -ca. Relief needs FFmpeg with WebP encoding. Keep VITE_STRADA_WORLD unset during generation. Terrain changes require all three commands. Tree placement and sign clearances also affect Riva. The Raven model generators use the existing chassis survey. Regenerate the studio instrument layouts when changing their artwork. No cockpit regeneration is needed for new route names.

## English lettering

Run `npm run generate:labels` with FFmpeg and Playwright Chromium available. Set CHROME to select an installed executable. The tool uses the local sign lettering routines and keeps the original artwork. It checks 39 replacements across the bridge, tunnel and village atlases, including 11 bridge names, 10 tunnel names, two safety labels and 16 shop signs. The editable sign kit and material atlases serve separate purposes.

## Photographs and comparisons

Field captures come from actual rendered game frames at 1600 × 900. The loading sequence uses nine of them. The matched comparison pairs stay at 960 × 540 so the viewpoints remain comparable. The baseline photographs in this archive came from the untouched import. To create another matched set from the reference build and Canada, use the following shell commands in order. Save existing photographs before replacing them. Run each browser process separately on machines with limited GPU memory.

```sh
VITE_STRADA_WORLD=reference npm run build -- --outDir temp/original
DIST=temp/original node tools/capture-rockies.mjs --reference
npm run build
node tools/capture-rockies.mjs --field
node tools/load-plates.mjs
npm run portable
npm run verify:portable
node tools/check-plates.mjs
OUTPUT=docs/screens node tools/check-rockies.mjs --laps
node tools/comparison.mjs --check
```

The optional lake-west take is for review. The gallery uses eight reference frames, eight matching Canadian frames and 18 other Canadian scenes. The script produces docs/COMPARISON.html with relative paths and temp/Canadian-Rocky-Racer-Comparison.html with embedded WebP data. Keep docs/screens beside the first file. The second opens by itself.

## Interface and loading screens

The interface uses local Space Grotesk and Barlow Condensed fonts. The colour variables in `src/style.css` distinguish red marks, light text and darker button backgrounds. The canvas maps share `src/palette.js`. The branding test checks the route colour against the inline logo, favicon and CSS. Vehicle paint and registration artwork have independent palettes.

The first scene is part of `index.html`. The offline builder embeds its WebP so the poster can appear before the asset archive finishes decoding. The loader then alternates two image elements. Only a decoded frame can advance the visible location and scene number. The progress bar and its accessible value follow asset decoding and renderer preparation independently of the slideshow. Reduced motion disables the fades.

When changing a location, keep the capture name in `tools/load-plates.mjs` aligned with its landmark in `src/plates.js`. Rebuild before checking the nine frames in Chromium. For the desktop and mobile menu checks, run `node tools/check-layout.mjs`.

## Canadian Rocky Racer distribution

Keep the art sources and their generated runtime files in the repository. The distributed Viaducts.blend uses stronger Zstandard compression for the same Blender 5.2 data. A byte comparison of the decompressed scenes matched. Both opened in Blender 5.2.6 with 79 meshes, 266,573 vertices and 176,759 polygons.

The loader uses the vector lockup in brand/rocky-racer.svg. Menus reuse the loader markup, and tests/branding.test.js checks the two stay in sync. The embedded WOFF2 fonts live in src/fonts beside their OFL notices. The title, photo export and portable build use Canadian Rocky Racer. Storage keys and peer protocol names remain stable.

The [GitHub Pages build](https://alex-unnippillil.github.io/rockycar/) supports solo driving and [online parties](ONLINE.md). Run `npm run build:pages` and publish only the contents of `dist/` at the root of the `gh-pages` branch. Keep the relative Vite asset paths, third-party notices, and `.nojekyll` file. Commit each new build on top of the previous deployment. Check the Pages workflow and verify the game from the public project URL after deployment.

## Raven workshop

The stable names and specifications live in `src/vehicles.json`. The first three records are playable. Numeric slots preserve the ordering of chassis data, cockpit instruments, traffic collision envelopes and ghosts. Keep the order when changing a display name. Saves use the stable ID and accept older numeric selections and legacy vehicle keys.

From the repository root, run these steps in order to regenerate the fleet. The Raven bodies, fleet, lamp covers and cockpit scene were regenerated with Blender 4.3.2. The two Python builders read the same vehicle keys as the JavaScript loader.

```sh
blender -b --factory-startup --threads 1 --python-exit-code 1 --python art/coachwork.py
blender -b --factory-startup --threads 1 --python-exit-code 1 --python art/roadfleet.py
blender -b --factory-startup --threads 3 --python-exit-code 1 --python art/coachwork.py -- summit
node tools/coach-lod.mjs --write
blender -b --factory-startup --threads 1 --python-exit-code 1 --python art/lampglass.py
node tools/cockpit-layout.mjs
blender -b --factory-startup --threads 1 --python-exit-code 1 --python art/cockpit.py
blender -b --factory-startup --disable-autoexec --threads 1 --python-exit-code 1 --python tools/cockpit-readback.py
node tools/inspect.mjs
```

The first two steps regenerate `art/Raven.blend`, `art/RavenRoad.blend` and nine STR1 packets. The summit pass adds six STR1 packets for the Avion GT, Vesta R and Talon XR and leaves the two original scenes alone. Rebuild the chase camera index after a topology change. Refit the rail and pane slopes in `src/glazing.js` when moving glass or changing the roof. Check all four window ray tests in `tests/glazing.test.js`. The tests check wing pin placement, brake and tire geometry, normal winding and [plate mounts](PLATES.md). The inspector writes to the ignored `temp/inspection/` directory.

The Pages build reuses the model loader. It compresses the starter, traffic, scenery, settlements and shore assets in groups. Five optional cars load on demand. Each Summit bundle contains both the detailed car and a small proxy for reflections and trial replays. Every decoded file is checked against the production bytes before the build removes the loose copy from `dist/`.


### Summit assets

The first three manifest slots identify the underlying platforms. Slots 3–5 remain local traffic. Slots 6–8 supply the new player bodies for garage positions 3–5. The saved vehicle key stays independent of those indices. The legacy two-seat protocol transmits a collision platform, paint and livery. Pages parties carry the garage slot in their approved roster. Each driver receives a separate rendered car, including when two players choose the same model. The renderer uses the small platform mesh until the selected full model arrives.

The windpumps, floatplanes and truss frames are part of the existing 80 m road batches. Their placement and clearings are in `src/world/canada/route.js`. Use `node tools/check-summit.mjs` after a Pages build to exercise the garage, Shift input, gauge, models and photo cameras in Chromium. The default output goes to the ignored `temp/summit` directory.

### Mountain courier

The six stations share the existing road material. The terrain worker adds walls, roofs, platforms, signs, canoe hulls and radomes to the regular road packets. Tiny details such as seams and crate bands use the near index range. The windsock uses vertex displacement with a fixed mount. The road shader draws the target box against the same distance and lane values as the simulation.

Edit pickup and drop-off positions in `src/world/canada/depots.js`. Keep the scenic starts in `src/world/canada/route.js` 20 meters before the corresponding buildings. Regenerate terrain after moving a site. Run `node --test tests/courier.test.js` for clearances, service timing, records and an end-to-end drive in all six cars.

After a Pages build, run `npm run verify:courier`. Set `ALL_SITES=1` to capture the photo view at every station. Set `CHROME` to a Chromium executable and `SWIFT=1` for a machine without hardware WebGL.

### Rendering workload

Run `npm run profile:road` after `npm run build:pages`. The harness renders a 640 × 360 High preset drive beginning at 718 meters. It disables traffic and adaptive resolution, advances the camera at 25 m/s in 1/144-second steps and discards four warm-up frames. Each row totals the following 16 frames, including offscreen passes.

| Surface | Draw calls before | Draw calls after | Road reflection passes before | Road reflection passes after |
| --- | ---: | ---: | ---: | ---: |
| After rain | 1,918 | 1,300 | 16 | 5 |
| Clear | 1,453 | 1,133 | 0 | 0 |

The baseline was commit `e016a31`. The comparison uses Chromium with SwiftShader and measures submitted work. Actual frame rates depend on the device, camera, traffic and weather. On the main camera, unchanged contiguous road meshes can share submissions even at fixed resolution. The projection matrix stays paired with its texture for brief intervals during smooth motion. Camera cuts, photo mode, large movements and changes in the field of view invalidate reuse. The simulation stays at 120 Hz.
