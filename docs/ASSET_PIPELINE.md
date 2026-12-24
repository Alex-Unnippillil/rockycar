# Asset production

Keep the supplied .blend files intact. Use a separate working copy for regeneration. The Canadian variant of the original sign generator reuses the same die, materials, post and fastening routines, then emits Highway1.blend and src/sign-kits-ca.js. Run the following from the project root, in the Canadian environment.

```sh
blender -b --factory-startup --threads 1 --python-exit-code 1 --python art/canada-signs.py
npm run generate:terrain
node tools/crinale.mjs --check
node tools/ranges.mjs --check
node tools/riva.mjs --check
```

The four terrain outputs have the suffix `-ca`. Relief needs FFmpeg with WebP encoding. Keep `VITE_STRADA_WORLD` unset during generation. Run the terrain generator after any changes to the landscape. Tree placement and sign clearances also affect Riva. The Raven model generators use the existing chassis survey. Regenerate the studio instrument layouts when changing their artwork. No cockpit regeneration is needed for new route names.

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

### Keeping cached pages playable

Run `git fetch origin gh-pages` before `npm run build:pages`. GitHub Pages can serve a cached index after a release changes its asset names. The Pages builder puts the complete interface stylesheet and fonts in the HTML response. It also reads the last two distinct versions of `index.html` from the remote-tracking branch and retains their hashed modules, styles and compressed model groups. A checkout without deployment history prints a warning and can still make a standalone build.

Run `npm run verify:startup` on the finished build. It checks the entry assets for both previous HTML documents. It also fails two consecutive module loads on purpose, checks the invitation survives one automatic retry, then clicks the manual reload button. After publishing, test the ordinary project URL in a fresh browser and press W to confirm the car moves.

### Survey and streaming

The regional profile in `src/route.js` is shared by the bank, distant peaks and route map. `npm run generate:terrain` updates the near survey, two distant slopes, shoreline and map. Version 2 of `public/models/ranges-ca.bin` stores 168,558 heights in signed sixteenths of a meter and one extra byte per point for the horizon slope toward the sun. This gives shaded gullies a different snow and rock response from sunlit ridges. On the default route, `timberline.js` places 37,451 distant firs by interpolating points inside the same terrain triangles. They share the tree atlas and draw buffer. The camera selects a slice along the road, with a height fade at the far edge. The loader can rebuild the mountains procedurally if the file is missing or incompatible. Custom inspector seeds always use the procedural path.

Use `node tools/ranges.mjs --check` to validate the shipped samples. `npm run profile:ranges` alternates procedural and stored surveys, warms each path once, then reports the median process CPU time of five full valley builds per path. It excludes network transfers, WebGL uploads and shader compilation.

The worker prepares missing road, soil and grove packets in the direction of travel. Only one extra road group can be staged outside the active window. Fast travel discards unused staged groups. Rails use their coarse contour once the folds are too small to resolve for the current field of view and display height.

### Pass hardware

Run `npm run generate:hardware` with Blender 4.3 or `blender -b --factory-startup --python-exit-code 1 --python art/pass_hardware.py -- --check` for a read-only comparison. The script generates `art/PassHardware.blend` and four indexed meshes in `src/world/canada/`. Coordinates are in tenths of a millimeter. The road worker stamps the bridge boards into the existing barrier mesh. The wheel collar, two-piece rim and nitro gauge join the detailed car and dashboard buffers before creating the depth and reflection views. The rim uses a 260 mm reference radius. Each of the three chassis sets its own radial scale and face offset. The machining tests check the original castings and the 12 new hex heads independently.

After a Pages build, run `npm run verify:ridge` for the ten driving scenes, including a flock launch, cockpit, amber and green speed checks, and a simulated nitro payout. Use `HD=1 OUTPUT=temp/ridge/hd npm run verify:ridge -- radar coach divide` to reproduce the three 1920 × 1080 screenshots on High. The script validates the internal render target before reading pixels. The screenshots exclude the HTML HUD.

Use `npm run verify:pass` to capture all ten views, or pass specific names such as `npm run verify:pass -- approach boost divide`. Set `QUICK=1` for smaller single-frame readbacks on software WebGL. The cockpit checks display a 60% charge to show which lamps are active.

## Raven workshop

The stable names and specifications live in `src/vehicles.json`. The first and last three records are playable. The middle three are local traffic. Numeric slots preserve the ordering of chassis data, cockpit instruments, traffic collision envelopes and ghosts. Keep the order when changing a display name. Saves use the stable ID and accept older numeric selections and legacy vehicle keys.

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

### Mountain courier rendering workload

Run `npm run profile:road` after `npm run build:pages`. The harness renders a 640 × 360 High preset drive beginning at 718 meters. It disables traffic and adaptive resolution, advances the camera at 25 m/s in 1/144-second steps and discards four warm-up frames. Each row totals the following 16 frames, including offscreen passes.

| Surface | Draw calls before | Draw calls after | Road reflection passes before | Road reflection passes after |
| --- | ---: | ---: | ---: | ---: |
| After rain | 1,918 | 1,300 | 16 | 5 |
| Clear | 1,453 | 1,133 | 0 | 0 |

These measurements compare `e016a31` with the Mountain courier release `75772a5`. The comparison uses Chromium with SwiftShader and measures submitted work. Actual frame rates depend on the device, camera, traffic and weather. On the main camera, unchanged contiguous road meshes can share submissions even at fixed resolution. The projection matrix stays paired with its texture for brief intervals during smooth motion. Camera cuts, photo mode, large movements and changes in the field of view invalidate reuse. The simulation stays at 120 Hz.

### Ridge rendering workload

The same Chromium replay compares `9deea8a` with the HD ridge update. Each row covers 16 frames on High at 640 × 360, including the new fir belt, rim detail and roadside displays. These are counts of work submitted to WebGL. They do not predict the frame rate of a particular display or graphics card.

| Surface | Draw calls | Road reflection passes | Triangles submitted | Triangle reduction |
| --- | ---: | ---: | ---: | ---: |
| After rain | 1,220 → 1,197 | 5 → 4 | 10,812,165 → 10,187,095 | 5.8% |
| Clear | 1,053 → 1,056 | 0 → 0 | 9,938,270 → 9,482,423 | 4.6% |

During steady high-refresh driving the renderer can keep a recent reflection for one extra frame. The car depth pass keeps original faces of at least 1.6 cm² and shares their vertices with the color pass. Small details remain in the visible car. The forest uses one additional draw per main view. Future comparisons can use `npm run profile:road` after building each revision.

Run `npm run verify:live` after GitHub Pages publishes. It compares the standard public page and loaded JavaScript against the current local build, checks the canvas size and HUD, then holds W until the speedometer moves. It saves a screenshot in `temp/live/drive.jpg` and fails on broken resource requests or browser errors.
