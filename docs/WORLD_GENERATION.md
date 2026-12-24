# Survey model

The player moves along the supplied alignment. World identity is static for a build, so main thread, worker, Node tools and save slots agree. The Canadian route module holds stage text, scenic starts, sites and reach extents in metres. The new inland profile preserves near-road banking and abutments. It rolls lower hills through Calgary, cuts the downhill bank and lifts folded ridges beyond the shoulder. The distant mesh overlaps the continuous Crinale mesh and moves its draw range with the car.

Each glacial reach uses the lowest road station in its interval as a reference. The level is lowered by 8 or 13 m and capped above the original water datum. The width tapers near the head and tail. Shared queries supply the chart, road mesh, shoreline planting and sound attenuation. Ripples sample the supplied wave atlas. The previously modelled forest creek still has its own rapids. Active names and starts are fictional and compressed.

## Relief and water

In `src/world/canada/relief.js`, the two sides share the road survey but have independent noise fields. Each vertex stores two bytes for local shelter and exposure. Shading uses those values with slope and elevation to put snow in gullies and leave exposed ribs visible. The west slope follows the lake bed where it would otherwise cut through the water.

Each of the 17 reaches has its own run of indices. At each station the generator records the two shore distances and heights, the tangent of the crossing and the deck clearance. The water shader projects wave reflections against this cross section and samples the same skyline as the sky shader. This approximation captures the treeline and deck. It omits individual piers and moving vehicles.

`src/strip-view.js` stores bounds for short strips of indices. Only the main camera draws layer 7, so its frustum can trim both ends of the terrain and water draws after camera placement. The bounds include the buried edge of the overlap mesh and a margin for photo samples. The renderer keeps the intervening triangles so a bend can bring a slope back into view.

Across the valley, `src/scatter.js` places up to 89 conifers per 80 m chunk. A separate seed keeps the original road survey stable. The new trees use the existing canopy batch, avoid deep water and keep the lift corridor clear.

## Editing the landscape

| Concern | Authoring point | What to check |
| --- | --- | --- |
| Build identity | src/world/world-registry.js | Use the same selection for Node, Vite and the worker. Separate save keys protect the reference game. |
| Names, scenic starts and reaches | src/world/canada/route.js | Keep stations in metres. A start must be on the route within the correct stage. |
| Near terrain and bank profile | src/route.js | Rebuild Crinale, Riva and relief. Check building pads, water clearance and the two verge lines. |
| Summits and inland water | src/world/canada/relief.js | Vary the range seed in F8. Inspect both banks from above a bridge. |
| Rural and mountain infrastructure | src/world/canada/structures.js and src/road.js | Keep structures clear of the travel lane and sign face sight lines. Run the long sign check. |
| Warning and destination signs | src/world/signs.js and src/sign-sites.js | Survey the whole approach in both camera heights. Regenerate the editable kit only for mesh changes. |
| Vegetation | src/scatter.js, src/vegetation.js and src/riva-sites.js | Hold space beside signs. Check the six quality presets after changing the species mix. |
| Weather and handling | src/world/canada/conditions.js, src/climate.js and src/chassis.js | Compare grip with the same car and starting speed. Verify the cockpit and weather preview agree. |

The F8 preview affects a running instance. Export a scene to revisit its settings. Bake permanent edits in the relevant authoring file and rerun the generator and tests listed in [the pipeline](ASSET_PIPELINE.md). Distances and height values are simulation units in metres. The road has no georeferenced transform.
