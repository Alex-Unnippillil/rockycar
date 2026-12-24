# Canadian Rocky Racer verification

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
