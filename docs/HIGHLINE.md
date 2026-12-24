# Highline

The Canadian route compresses the journey from Calgary to Revelstoke into 24 km. Its grades, bridges, settlements and weather are designed around that short drive. The route is fictional. The scanned props come from an open asset collection and do not represent particular rock formations along Highway 1.

[![Kairo S approaching a van in the Kananaskis passing section with traffic in both directions](screens/pass.webp)](screens/pass.webp)

## Try it

Start a free drive in a Raven and keep traffic enabled. A broken yellow stripe on your side of the centreline marks ten open stretches. Watch the approaching lane before pulling out. The marking describes the road, and opposing traffic can still be present. For a quick look, press **F8**, set the distance to **4770 m** and close the inspector. The Kananaskis section has rock cuts, windfall and a long view along the road. Try **9782 m** for the timber lodge, **14302 m** for the Lake Louise bridge and **17168 m** for the snowy pass.

Make three clean passes in one drive. The counter has no time limit, so you can wait for a clear gap. A collision or recovery breaks the streak. The longest streak stays on the free drive results screen. The existing Alpine sprints, five-rival race and time trial remain separate from this challenge.

| Feature | Behaviour |
| --- | --- |
| Open pavement | 9.30 m at full width, up from 8.50 m. Each side gains 40 cm. |
| Fixed works | 8.50 m on bridge decks, through tunnels and beside town sidewalks. The edge tapers over 60 m on each approach. |
| Route coverage | About 14.3 km benefits from extra room, including 10.7 km at full width. |
| Traffic | Drivers leave more room when the player draws alongside. Lookahead keeps vehicles away from a narrowing edge. Race opponents also use the extra space when running side by side. |
| Frame limit | Monitor follows browser presentation callbacks. A fixed physics step keeps handling independent of display rate. Actual frame rate depends on the device and rendering load. |

## Views from the game

| Kananaskis passing section | The lodge at 9782 m |
| --- | --- |
| [![Aster GT at the broken yellow line](screens/bend.webp)](screens/bend.webp) | [![Strix RS outside the lodge](screens/timber.webp)](screens/timber.webp) |

## World and surfaces

The road, barriers, sign locations, reflectors, shoulder fittings, tyre contact and traffic use the same width profile, sampled every two metres. A separate channel carries the passing markings. The yellow paint and its gaps affect tyre grip at the same places they appear on screen. Kerbs and soil meet below the crowned edge even along a taper.

The asphalt material combines a 2K colour scan and OpenGL normal map with roughness and occlusion. The road shader projects the aggregate in metres along the bend. Tar repairs, wheel wear, patchwork and milled shoulder strips break up the surface. Wetness and ploughed snow follow the lane. The mountains use a 12.5 m longitudinal grid with additional cross sections around the peaks. Cliff bedding, forest floor and shaded stone use separate materials.

The renderer draws 633 placements of four scanned meshes with per-pixel surface normals, ambient occlusion, roughness, light from the sun and vehicle, and snow on upward-facing surfaces. The four models share a 527 KiB geometry file and total 15,786 triangles before instancing. Each model type uses a fixed instance buffer. The active span follows the camera in 32 m steps. Handheld devices use a shorter draw distance and lower texture levels on Auto and Low.

Lodges have braced verandas, stone foundations, railings, steps, window trim and red slatted chairs. The village generator reserves the frontage for each lodge. Ranch buildings have cross-braced doors. Corrugated metal and weathering break up the galvanized grain bins.

## Asset credits

The following source models and textures are available under [Poly Haven's CC0 licence](https://polyhaven.com/license). All runtime files are local. The game does not query the provider when loading a stage.

| Source | Contributors | Use |
| --- | --- | --- |
| [Boulder 01](https://polyhaven.com/a/boulder_01) | Rico Cilliers | 307 roadside stones |
| [Rock Face 01](https://polyhaven.com/a/rock_face_01) | Dario Barresi | 98 limestone outcrops |
| [Rock Face 02](https://polyhaven.com/a/rock_face_02) | Dario Barresi and Rico Cilliers | 116 smaller cut faces |
| [Dead Tree Trunk 02](https://polyhaven.com/a/dead_tree_trunk_02) | Jenelle van Heerden and Rico Cilliers | 112 fallen trunks |
| [Asphalt 04](https://polyhaven.com/a/asphalt_04) | Jenelle van Heerden and Sergej Majboroda | Pavement |
| [Cliff Side](https://polyhaven.com/a/cliff_side) | James Ray Cock, Jenelle van Heerden and Dario Barresi | Desaturated rock strata |
| [Forrest Ground 01](https://polyhaven.com/a/forrest_ground_01) | Rob Tuytel | Forest floor |
| [Brown Planks 03](https://polyhaven.com/a/brown_planks_03) | Rob Tuytel | Timber siding, beams and fences |
| [Granite Wall](https://polyhaven.com/a/granite_wall) | Dimitrios Savva | Plinths and chimneys |

## Applying the source update

The cumulative bundle contains the Raven revision and Highline. Use a checkout of the rockycar repository with commit `caeba2b` in its history. Put the bundle next to the repository folder. Run these commands from the repository root with a clean working tree. This creates a separate local branch.

```sh
git bundle verify ../Highline-Update.bundle
git fetch ../Highline-Update.bundle refs/heads/feature/highline
git switch -c highline-play FETCH_HEAD
npm ci
npm run dev
```

## Rebuilding the art

The repository includes the ready-to-use assets. Regeneration is optional. To rebuild the scans, install FFmpeg with libwebp, run `npm ci` and put each source in a separate directory named after the final segment of its link above.

* Put each 1K glTF model, its BIN and its `textures/` folder in its directory. The converter reads the original `<id>_1k.gltf` and the diffuse, OpenGL normal and ARM JPEGs.
* For stand-alone materials put each JPEG in its asset directory. The filenames and sizes are listed in `src/world/canada/materials.js`.
* Run `node tools/highline-assets.mjs /path/to/originals`. The converter welds coincident vertices within UV islands, simplifies with meshoptimizer and converts the maps to WebP. Meshoptimizer runs only at build time.
* Regenerate the terrain and shoreline surveys with `node tools/crinale.mjs` and `node tools/riva.mjs` after changing ground heights or placement rules.

## Verification

Run `npm test`, `npm run verify:route` and `npm run verify:drive`. The Rockies tests check the pavement and bank heights at 2 m intervals, all instances against the outer barrier, model and texture integrity, and three simultaneous passing scenarios. The controlled passing test begins at 4770 m with a slower vehicle 36 m ahead and an oncoming car 110 m away. It checks overlap in time, lateral separation, contact history and the return to the right lane. The endurance drive runs each car over the entire route with traffic disabled.

Use `npm run verify:shaders` with a local glslangValidator. Use `npm run portable`, `npm run verify:portable` `node tools/check-highline.mjs` and `node tools/check-sprints.mjs` to exercise the offline build. Set `CHROME` to an installed Chromium executable if necessary. Run `npm run build:pages` separately to build the hosted version.
