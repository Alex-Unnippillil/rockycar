# Canadian Rocky Racer verification

## Highline · 24 December 2026

The Canadian suite passed **444 tests**. The reference suite passed 424, with two Canada-only cases skipped. All 68 GLSL ES 3.00 shader pairs compiled and linked. The route sweep checked the streaming window and the regenerated terrain and shoreline tables matched their inputs.

The 120 Hz endurance simulation drove the full 24 km with each car and traffic disabled. A separate test placed the player, a slower vehicle and approaching traffic side by side near the Kananaskis rock cuts. Each car completed the pass without contact and returned to its lane. The geometry tests check the two metre cross sections and the clearance of all 633 new placements.

The offline build verified all 103 payloads. The packaged WebGL player recorded one clean pass and returned to the right lane. It also drew the bridge at 812 m and tunnel at 1550 m without WebGL errors or external HTTP requests. The static build packed 29 geometry files into seven bundles. The updated field views use Chromium 158 and ANGLE SwiftShader. These are functional checks. No physical display refresh or graphics card benchmark was recorded.

[Road, rendering and asset details](HIGHLINE.md)

## Raven fleet and Alpine sprints · 24 December 2026

The Canadian suite passed 439 tests. The reference world passed 424 tests and skipped one Canada-only course check. The driving check completed 24,000 m with each car. The course check drove all 18 combinations of car and sprint in simulation. The route survey measured zero degrees of seam discontinuity. All 67 GLSL ES program pairs passed validation.

The new full-detail Aster GT, Kairo S and Strix RS contain 116,914, 119,420 and 123,554 body triangles respectively. Their chase-camera index omits 36,773, 31,266 and 39,456 hidden triangles inside the validated camera region. The first-person model readback checked 146 editable cockpit labels. All 28 assets in the seven web geometry packs matched their source bytes.

The offline loader verified all 83 embedded resources. In Chromium 158 with ANGLE SwiftShader, a live drive exercised the throttle, a jump to the wildlife crossing and a camera change. A separate run of `node tools/check-sprints.mjs` opened the offline edition, checked Monitor mode, cleared all eight Foothill weave gates, recorded the gold time, continued, retried and left for free drive. Both browser runs completed without outside HTTP requests. The menu tests checked 13 screens with touch and mouse input at nine sizes. Both gallery editions decoded all 34 frames.

The display tests feed simulated callback intervals up to 240 Hz, including jitter and dropped frames. A real 240 Hz display and a hardware GPU are still needed for a frame-time benchmark. The vehicle and geometry comparisons below describe earlier builds.

## Driving and mountain update · 24 December 2026

The same 11 views submitted **6.57% fewer triangles** in total, from 10,069,042 on `1f275c5` to 9,407,290 with the new trees and exhausts. The largest reduction was 18.35% at Lake Louise. The exhaust liners cost one extra player draw and 512 or 640 triangles, depending on the model. The new trees share the existing canopy batch. Vite reports 663.91 kB of compressed JavaScript, up from 659.33 kB.

| Camera | Metres | Baseline triangles | Release triangles | Reduction | Draw calls |
| --- | ---: | ---: | ---: | ---: | ---: |
| Surge R, front | 69 | 625,338 | 587,180 | 6.1% | 82 → 83 |
| Larch 6S, rear | 4,065 | 1,164,179 | 1,063,473 | 8.7% | 99 → 100 |
| Calgary foothills | 69 | 841,944 | 789,760 | 6.2% | 113 → 114 |
| Kananaskis Falls | 4,040 | 991,282 | 936,178 | 5.6% | 141 → 142 |
| Wildlife crossing | 9,420 | 1,033,264 | 979,932 | 5.2% | 127 → 128 |
| Lake Louise | 14,302 | 506,289 | 413,403 | 18.3% | 56 → 57 |
| Continental Divide | 15,926 | 1,037,424 | 986,544 | 4.9% | 120 → 121 |
| Yoho snowfall | 17,168 | 1,065,579 | 1,019,107 | 4.4% | 165 → 166 |
| Kicking Horse Canyon | 17,904 | 565,628 | 515,856 | 8.8% | 86 → 87 |
| Revelstoke | 23,835 | 1,184,114 | 1,107,328 | 6.5% | 154 → 155 |
| Night | 16,248 | 1,054,001 | 1,008,529 | 4.3% | 146 → 147 |

Run `npm run build` and `node tools/capture-rockies.mjs --metrics` from the project root. Set `DIST` to compare a different build directory. The tool visits 11 fixed camera, weather and vehicle combinations at 1024 × 576 and reports Three.js counters for the second draw after each jump. The counters include secondary passes. They measure submitted geometry. They cannot establish frame time, GPU memory pressure or input latency on a physical graphics card.

Before changing the visual materials, the culling pass alone produced identical images in all six comparison views, covering afternoon, sunset, night and snow. The sweep through all six quality profiles reached 7,922 of 9,670 available far-tree instances and dropped none. Terrain seams measured zero degrees of discontinuity. The water shader approximates a reflected shoreline and bridge deck using the surveyed cross section.

### Release checks

- `npm test` passed 431 Canadian tests and `npm run test:reference` passed 419 tests. The suites share cases.
- `npm run verify:drive` completed the 24 km drive for all three cars. `npm run verify:route` checked the route, streaming budgets and seams. `npm run verify:shaders` validated 65 shader pairs.
- `node tools/inspect.mjs front rear side quarter` rendered all six models in Chromium 158 with ANGLE SwiftShader. The exhaust tests check normal lengths, positioning, damage and restoration on each playable model.
- `npm run portable` and `npm run verify:portable` verified all 83 embedded files. `npm run build:pages` matched the decoded bytes of 28 geometry files in seven packs.
- `node tools/check-plates.mjs` verified all nine 1600 × 900 loading photos and captions. `node tools/comparison.mjs --check` verified both gallery editions at 1280 and 393 pixels wide.
- `node tools/check-garage.mjs` verified the retired-car fallback, all ten provinces, three car changes and saved choices after reload. `node tools/check-layout.mjs` checked mouse and touch layouts at nine viewport sizes.
- `node tools/check-rockies.mjs --live` drove the standalone edition, jumped to the wildlife overpass, changed cameras and opened settings without external requests or page errors.

## Red interface · 23 December 2026

Baseline `745e432` passed 421 tests. The new build passed 422 Canadian tests and 412 reference tests. The two suites share cases. All 65 shader pairs compiled, the road survey finished and each of the three cars completed the 24 km cruise test.

| Check | Result |
| --- | --- |
| `node tools/check-layout.mjs` | Verified 11 menus and three HUD locations at nine viewport sizes with both touch and mouse layouts. The smallest size was 320 × 568. |
| `node tools/check-plates.mjs` | Nine 1600 × 900 WebP photographs decoded with matching captions, slide numbers and accessible progress. |
| `node tools/comparison.mjs --check` | Both gallery editions decoded all 32 frames and passed navigation checks at 1280 and 393 pixels wide. |
| `npm run verify:portable` | All 83 embedded assets matched the production build. |
| `npm run build:pages` | All 28 geometry files matched their decoded bytes in seven bundles. No changes to the model packs. |

The nine loading images dropped from 1,606,278 to 1,496,508 bytes combined. The initial poster is 186,288 bytes. The production JavaScript changed from 659.29 to 659.33 kB gzipped and CSS from 118.55 to 119.38 kB. No packages were added. The existing Vite chunk-size advisory remains.

Browser checks used Chromium 158 with ANGLE SwiftShader. These tests check rendering and interaction. A physical GPU is needed to measure hardware frame rate and input latency.

## Veylan fleet and GitHub Pages · 23 December 2026

The starting point was `c206bec` on `origin/main`. The original Canadian and reference suites passed 412 and 402 tests. The release suites pass **421 and 411** respectively. These totals overlap. The project has no separate lint or typecheck script. Vite still reports the original large-chunk advisory. The main JavaScript bundle is approximately 659 kB gzipped.

### Checks

The following commands run from the project root with Node 24, Chromium and glslangValidator available. Set `CHROME` to the Chromium executable and `GLSLANG_VALIDATOR` to the validator. The release checks used `SWIFT=1` for software WebGL 2.

```sh
npm test
npm run test:reference
npm run verify:shaders
npm run verify:drive
npm run verify:route
npm run portable
npm run verify:portable
node tools/inspect.mjs front rear quarter side nose plate
node tools/check-rockies.mjs --controls
node tools/check-rockies.mjs --live
npm run build:pages
node tools/check-garage.mjs
git diff --check
```

- All 65 shader pairs compiled. The route survey completed and all three players covered 24,000 m in cruise control. The drive test checks finite state and lane position on every tick.
- The model inspection covers each of six bodies from four angles, plus close-ups of both registration mounts. Local traffic stays under 16,000 triangles per vehicle. The optional front plate adds one draw to the player. The provincial artwork uses a shared canvas texture for the player and reflection.
- The garage check starts with an obsolete selection, cycles through ten provinces, saves a front override and switches through three vehicles. It reloads in Chromium, checks the result and captures 1280 × 720, 390 × 844, 844 × 390, 1024 × 576 and 768 × 1024 views. The test checks console and WebGL errors and horizontal control overflow.
- The Pages build compares each of 28 packed files against the production bytes. The seven geometry groups total 11,636,343 bytes on disk, down from 22,568,303. This measurement excludes textures, audio, scripts and separately compressed models. Five groups load initially with a fresh profile. The other cars each have a separate group.

The image checks use software rendering. Hardware frame rates, GPU memory use and end-to-end input latency need a real device. Use **Settings → Video → Show FPS** on the target machine when choosing a graphics preset.

## Previous public build · 23 December 2026

The preceding build passed all 412 tests in 63.36 seconds. The separate reference-world run passed 402 in 61.03 seconds, including the two shared branding tests. The suites overlap. The release build took 5.50 seconds. The portable file verified at 132,187,725 bytes. The public game returned HTTP 200. The verifier fetched 64 responses and checked all 84 original assets against the production output after unpacking the model bundles.

The offline WebGL 2 test drove on the road and switched cameras at the wildlife overpass. It also activated audio, restored a scene and downloaded a PNG. This test ran with software rendering. The hosted preview browser had graphics support disabled, so the live GPU frame rate remains unverified. See the [current results](verification/rocky-racer.txt), [HUD](screens/ui/drive.jpg), [settings](screens/ui/settings.jpg) and [scene inspector](screens/ui/inspector.jpg).

## Earlier landscape measurements

The measurements below describe the first Canadian landscape build, before the interface restyle.

Node 24.24.0 and npm 11.21.3 on Linux x64. Chromium 158 uses WebGL 2 via ANGLE SwiftShader without a hardware GPU. These timings do not predict an RTX 5080 frame rate.

On the supplied import, npm ci installed 38 packages in 6 s. The 400 tests passed in 54.10 s. The production build took 5.55 s and the Vite development server started. The route sweep reported 25.11 CPU seconds, 10.91 ms per road packet and 13.09 ms per soil tile. Peak Auto vegetation was 773,637 triangles. Cached packets peaked at 19,450,376 bytes. Some commands ran concurrently. Grades reached −12.41% and +12.30%, curvature 0.0175 per metre and absolute bank 0.0581. The route is a stylized driving challenge.

## Release run · 23 December 2026

The following sweeps traversed 301 stations spaced 80 m apart. The original snapshot was measured before edits. A second Passo Sera run and the Canadian run ran sequentially on the feature branch. Each column represents one run. These are observations on a shared Linux host. Timing variation includes CPU contention, so use geometry and cache numbers for direct comparison.

| Measure | Original import | Passo Sera after edits | Canadian Rockies |
| --- | ---: | ---: | ---: |
| Production build, seconds | 5.55 | 6.56 | 6.42 |
| Survey, seconds | 25.11 | 32.77 | 23.69 |
| Mean road packet, ms | 10.91 | 16.72 | 12.06 |
| Mean soil tile, ms | 13.09 | 14.91 | 13.23 |
| Auto scenery triangles, peak | 773,637 | 773,637 | 767,360 |
| Streamed packet bytes, peak | 19,450,376 | 19,450,376 | 19,433,080 |
| Maximum seam angle, degrees | 0 | 0 | 0 |

Canada held at most 11 road packets, 27 grove packets and two soil tiles in the CPU survey. This counter only includes packet payloads. Mesh buffers, render targets, textures, heap allocations and the browser need additional memory. The Auto triangle estimate counts vegetation and terrain detail selected by the survey. The renderer counters below include other scene geometry.

## Matched views

Each pair uses a 960 × 540 chase view, the Larch 6S, afternoon light and Changing weather. The reference was served from the original production build. The Canadian game ran from the portable HTML file. The renderer counters reflect the final staged render at each cut. Some passes are scheduled separately. See [the interactive comparison](COMPARISON.html).

| Station | Original draws | Canada draws | Original triangles | Canada triangles |
| ---: | ---: | ---: | ---: | ---: |
| 0 m | 171 | 148 | 1,005,800 | 841,928 |
| 4,000 m | 181 | 171 | 1,110,769 | 1,166,410 |
| 8,000 m | 119 | 115 | 687,947 | 734,995 |
| 12,000 m | 176 | 160 | 1,037,147 | 1,076,227 |
| 14,000 m | 176 | 167 | 1,024,605 | 1,057,086 |
| 16,000 m | 168 | 151 | 1,261,086 | 1,357,662 |
| 20,000 m | 175 | 156 | 1,091,270 | 1,050,886 |
| 23,960 m | 125 | 105 | 691,033 | 589,597 |

Draw calls fell at all eight sampled locations. Five views drew more triangles. Three consecutive traversals of these jumps ended with 140 geometries, 41 textures and 19 active road chunks each. After the first jump, the maximum observed pending queue was 46. The last two passes matched at every station. A long continuous GPU soak test is still needed.

## Validation

- **Tests.** The main suite passed 410 of 410 in 88.82 s. Ten tests cover the Canadian route specifically. Five inherited test files explicitly select Passo Sera for original interface, fidelity, shoreline, sign and wing expectations. The separate reference run passed the 400 existing tests in 112.46 s. The two runs overlap.
- **Drive.** Cruise control completed 24,000 m per vehicle with traffic disabled and changing weather. Larch 6S took 101,844 ticks, Surge R took 100,358 and Boreal 82 took 104,207. All reached 123 km/h at peak. The 72 km of simulation ran at 120 fixed steps per simulated second without rendering.
- **Geometry.** The metre-by-metre alignment and verge check passed. Tests also checked 17 water reaches, building pads, recovery in all 300 chunks, sign clearance and bridge approaches. All 11 bridge meshes and 10 tunnel meshes passed geometry checks. Both generated surveys reproduced their checked-in data.
- **Rendering and sound.** All 65 GLSL ES shader pairs linked. The tree check found zero new pops at 54,173 sites across six presets. The long sign check covered 447 sites and found zero blocked panels or hidden plaques. The 48 kHz quick audio check passed and the browser AudioWorklet ran after keyboard input. Listening quality was not assessed.
- **Standalone.** Vite warned about a large JS chunk of 2,045.10 kB. The portable verifier confirmed 83 embedded files and 112,116,914 unpacked bytes in a 132,035,574-byte HTML file. Chromium successfully downloaded a 7,958,673-byte PNG, reloaded a saved winter scene, and changed camera at the wildlife crossing after a live menu jump. No page errors or external HTTP requests were observed in these runs.
- **Gallery.** Both versions decoded 32 images. The slider, keyboard controls, navigation and Lake Louise selection worked at 1,280 px and 393 px widths. The narrow viewport check covers the gallery only.

### Reproduction and evidence

Use [the README commands](../README.md) for manual reproduction. Verification extracts cover [test summaries](verification/tests.txt), [production and portable builds](verification/build.txt), [route surveys](verification/survey.txt), [geometry](verification/geometry.txt), [shaders and audio](verification/graphics-audio.txt) and [browser logs](verification/browser.txt). See the [live view](verification/drive.jpg), [inspector](verification/inspector.jpg) and [settings](verification/settings.jpg).

The next hardware run should record GPU, driver and browser version, viewport and render scale, preset, weather and camera. Warm the renderer, then log median and 95th and 99th percentile frame times over the same route in both builds. Repeat in the cockpit, at night and in heavy snowfall. Keep adaptive resolution disabled for the fixed-resolution comparison. Windows, physical controllers, touch gameplay and multiplayer remain unverified in this environment.
