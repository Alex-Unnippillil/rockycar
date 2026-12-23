# Strada · Canadian Rockies

Drive west from the Calgary foothills to Revelstoke in the original Strada engine. This fictional, compressed road keeps the 24 km alignment, elevation, banking and six stages of Passo Sera. Twelve scenic starts take you directly to a cascade, glacial lake, railway bridges, a wildlife crossing and avalanche galleries.

[Compare both versions](docs/COMPARISON.html) · [Build measurements](docs/PERFORMANCE.md) · [Changes and limitations](docs/PROGRESS.md) · [MIT licence](LICENSE)

![Lake Louise from the valley overlook camera](docs/screens/lake.webp)

## First drive

Open the separate **Strada-Canadian-Rockies.html** download locally in desktop Chrome or Edge with graphics acceleration and WebGL 2. Allow time for the first shaders to compile. Press **W** to move and activate sound. Solo play needs no server. The source archive includes the build tools. To recreate the standalone file, run the portable build below.

| Input | Action |
| --- | --- |
| W / S | Accelerate / brake and reverse |
| A / D | Steer |
| Space | Handbrake |
| V | Toggle cruise control in free drive |
| C | Switch driving or photo camera |
| R | Recover and repair |
| Esc | Change car, choose a route or event, or open settings |
| P | Toggle photo mode |
| F8 | Open or close the Canadian scene inspector during free drive |

For a short scenic run, choose **Esc → Route map → Scenic starts → Lake Louise**. Confirm travel, drive about 235 m onto the viaduct and press **P**. Cycle to **Valley overlook** with **C**, drag to frame the lake, then press **Enter** to save a PNG. Use **F** for aperture, **G** for focus and the wheel for zoom.

Under **Settings → View**, choose lighting, season and weather. Choose **Changing** to follow seasonal fronts as you drive. Snow and freezing surfaces lengthen braking distances. The three original cars, cockpit instruments, damage, races, time trials and local play remain in the game. The offline edition excludes private online pairing.

## Route guide

| Start | Stage | Suggested stop |
| ---: | --- | --- |
| 0 km | Calgary Foothills | Ranch fences and Jumpingpound Creek |
| 4 km | Kananaskis and Canmore | Falls and Bow River truss |
| 8 km | Banff and Bow Valley | Planted crossing near 9.46 km |
| 12 km | Lake Louise and Continental Divide | Lake overlook near 14.23 km |
| 16 km | Yoho and Golden | Gondola and Kicking Horse Canyon |
| 20 km | Rogers Pass and Revelstoke | Snow sheds and the Columbia valley |

## Development

Use a Node.js 22.22 compatible release and npm. The measured build used Node 24.24.0. No Blender installation is required to play or rebuild from the checked-in assets.

```sh
npm ci
npm run dev
```

Run `npm run dev:reference` to open the preserved Passo Sera world in a separate development session. The local `main` branch contains the supplied snapshot. All changes are on `feature/canadian-rockies`. There is no configured remote. See [the engine audit](docs/ARCHITECTURE.md), [asset instructions](docs/ASSET_PIPELINE.md), [world generation](docs/WORLD_GENERATION.md), [roadmap](docs/ROADMAP.md) and [original README](README-PASSO-SERA.md).

```sh
npm test
npm run test:reference
npm run verify:route
npm run verify:drive
npm run verify:shaders
node tools/check-canopy.mjs
node tools/check-signs.mjs long
node tools/check-audio.mjs --quick
node tools/check-bridges.mjs
node tools/check-tunnels.mjs
npm run build
npm run portable
npm run verify:portable
npm run verify:rockies
node tools/check-rockies.mjs --live
```

The shader check uses glslangValidator. Set `GLSLANG_VALIDATOR` to its executable if needed. Browser tools use Playwright. Install its browser with `npx playwright install chromium` or set `CHROME` to a Chromium executable. Set `SWIFT=1` for slow software WebGL checks on a machine without a GPU. Run the browser checks one at a time. The production directory is `dist/`. The portable build compiles again, then creates `play/Strada.html`.

## Scene inspection

F8 pauses free drive. Jump by metre or scenic start, preview light, valley fog, snow line, ridge seed and scale, tree and grass detail, shadow resolution and traffic. Inspect with a free camera and wireframe, barrier, chunk or level-of-detail overlays. Export JSON before resetting to keep an arrangement. Import accepts version 1 Canadian scenes. Closing restores the driving configuration at the chosen road location.

The seed affects distant ridges. The surveyed road stays 8.5 m wide to match bridge decks, tunnel walls, barriers and replay coordinates. Barrier lines are a visual guide. The inspector reports frame preparation time and renderer counters. Use the in-game frame rate display on the target GPU to tune quality.

## Credits

Original Strada © 2026 Leonxlnx and Strada contributors. Retain [LICENSE](LICENSE) and the supplied Three.js and QR generator notices with redistributions. The original art and generator files are preserved alongside the Canadian additions.
