# Development log

## Import and baseline

Read the project, recorded the dependencies and architecture, created the feature branch and built the untouched route. The full baseline and CPU survey passed. See PERFORMANCE.md. Capture matched views from the production build with tools/capture-rockies.mjs. Next, separate the two worlds and replace the coastal survey.

## Canadian world selection and signage

Added the registry and Canadian route under src/world. Changed route, terrain, vegetation, lighting, map, local saves, audio, road shader and menu to use it. Rebuilt the editable Highway 1 kit with Blender 4.3.2 and regenerated the three inland surveys. An initial Canmore panel on the bridge clipped its structure. It was relocated to the left bank at 6,196 m. Diamond warning signs have their own corner samples. A tall prairie ridge came from allowing the tunnel and bridge masks to raise the entire cross-section. Limited them to the near ground. Added two relief shaders and disconnected coastal features in the Canadian renderer.

The reference run captured eight scenes. The first automated Canadian run surfaced two original-only assumptions in the cockpit destination and relief filename. Both now read the selected world. Reference-specific tests run in isolated Node processes with the Passo Sera fixture. Next, validate signs and fit new infrastructure.

## Roadside construction

Added src/world/canada/structures.js to the road worker. Prairie fences, suspended cables, farm buildings, a skyline, river lodges, planted overpasses, railway trestles and snow galleries now share the hardware batch and its distant contour. All 303 sampled packets from −160 m to 24 km assembled. The first post-migration survey reported one fir obscuring a sign at 11,850 m on approach. Reserved space on the inside of that bend. All 65 shader pairs linked. Next, finish seasonal lighting, road grip and inspection controls.

## Seasons and localized assets

Added distance-driven weather bands, four seasons, adjustable precipitation, dusk and night, fog, snow shading and changes to the per-wheel friction limit. Added a valley overlook to the photo cameras. The 400 existing tests passed. Cruise control finished all three no-traffic journeys in 306,409 fixed steps. Both geometry checks passed. A snow gallery obscured a warning at 20,254 m, so its centre shifted to 20,312 m.

The lettering tool wrote 39 local replacements into three separate material atlases. It retains the source pictograms, edits only the lettering boxes and decodes the results to check the lossless output. Next, add the runtime inspection panel, seasonal braking tests and browser regressions.

## Inspector and offline build

Added the F8 inspector, versioned scene import and export, a lifted photo orbit, actual game loading photos and ten Canadian regression tests. Camera inspection showed an open ocean slot under the bridge deck. The new water line extends to the far abutment and the valley floor rises under its edges. Regenerated relief, tree and terrain files. A test for sign spacing caught a second snow gallery straddling several chevrons. Shifted the gallery into the gap at 22,162 m. The resulting 447-site visibility check passed, including 22,227 panel rays and 2,940 plaque rays.

The 410-test run passed. The Larch stopped from 23 m/s to 1 m/s in 18.63 m on dry pavement, 23.91 m in heavy rain, 25.95 m in heavy snow and 27.92 m in freezing conditions. These numbers describe the simulation. The production and offline builds completed and the byte verifier checked all 83 embedded files. Next, verify repeated cuts, keyboard and camera input, audio activation, a photo download and the gallery on two screen sizes.

## First playable milestone

The portable edition passed the repeated-cut, input, audio activation, F8 scene round trip and photo export checks. A separate real-time browser run drove from the starting point, used Scenic starts to reach the crossing at 9,412 m, switched to the wide camera and opened Settings. The three repeated jump passes each ended with 19 chunks, 140 geometries and 41 textures. The serial Canadian survey took 23.69 s with a 19,433,080-byte peak packet cache. See [measurements and raw evidence](PERFORMANCE.md).

Added the project README, retained the original guide as README-PASSO-SERA.md, and added tools/comparison.mjs, docs/viewer.template.html, docs/COMPARISON.html and docs/screens. [Compare the import and Canadian build](COMPARISON.html) at eight matching stations or view 16 additional game photographs. Both gallery editions passed desktop and narrow-screen interaction checks.

### Remaining issues and next work

- Several original façades, the European car plates and parts of the bridge designs remain recognizable. Distant valley sides can appear faceted at the highest photo angles. Inspect the town near 8 km and steep slopes near the finish first.
- The route is an artistic compression with the original grades, curves and bank angles. The F8 range seed affects distant ridges. Road width stays fixed. Detail controls scale rendered coverage and barrier overlays approximate the rails.
- Four seasons and 13 weather options include local grip, lighting, precipitation and fog changes. Storms use the existing rain system. Dedicated thunder, accumulating snow depth and a full wheel-temperature or ice model are outside this build.
- All three supplied vehicles remain. Additional platforms, moving wildlife, expanded traffic and spatial audio, mountain trails, the 96 km route and real elevation imports remain on the [roadmap](ROADMAP.md). The wildlife overpasses are scenery.
- The backend and paired private drives were not tested live. No production service was deployed. Test the next art pass on physical GPUs before setting performance targets.

The next implementation task is to refine the final valley mesh and the town façades, repeat the matched camera cuts and compare the cost at the same render resolution.

## Canadian Rocky Racer · 23 December 2026

Renamed the game, added a two-peak logo, used locally bundled Space Grotesk and Barlow Condensed fonts and changed the controls to a slate and ice palette. The loading screen, menus, HUD, tachometer, route map, touch controls and developer panel share this styling. The route, physics, keyboard controls and save keys are unchanged. A WebGL startup error now keeps its loading photograph behind the explanation. The solo web build hides the private-room action because it has no pairing backend.

Added tests/branding.test.js and a linked GitHub banner. The main suite passed 412 tests, the reference suite passed 402, the portable file passed its byte check and all 84 public assets matched production. See [release evidence](verification/rocky-racer.txt). The next performance check is a hardware-accelerated drive on Windows.

## Red interface · 23 December 2026

Updated the mountain mark, menus, gauges and loading sequence together. The HUD shows the current stage, a red route ahead and an amber rev warning. On narrow touchscreens, the camera and pause controls occupy two rows to keep the destination clear. Route names can wrap while their distances stay aligned.

The production loader now exposes progress during offline decoding and WebGL preparation. The field photographs show the current Veylan roster and its Canadian plates. See the [loading screen](screens/ui/loading.jpg), [pause menu](screens/ui/pause.jpg) and [verification results](PERFORMANCE.md).

## Driving and terrain · 24 December 2026

Each tyre now follows its own path through a corner and builds force over distance. The driven wheels carry engine braking. All three playable cars gained fitted exhaust liners, revised rear optics and reflections that follow the camber under the car.

The far slopes now carry stands of firs. Snow settles in sheltered rock folds, and lakes reflect the surveyed shores and bridge decks. The camera clips distant terrain and water without changing the quality presets. See [verification and frame comparisons](PERFORMANCE.md).

## Raven fleet and Alpine sprints · 24 December 2026

Rebuilt the three player bodies and the estate, SUV and van. Garage saves map older keys to the corresponding Raven models. The new exterior glazing uses measurements from the updated windscreen, door glass and rear hatch. The two previous Blender fleet scenes are available in the parent commit.

Each sector has a sprint with gates and an individual medal target. The clock starts on throttle, so a player can preview the first gate before launching. Best times are local to the car and route. On the open road, consecutive clean passes earn a streak. Added grain bins, lookout towers, floating docks, sailboats and moving freight trains.

Monitor mode follows the browser during active driving. The car, traffic and camera use the time left in the fixed-step accumulator to interpolate their visible positions. Timing and contacts use the simulation state. See [the release checks](PERFORMANCE.md).
