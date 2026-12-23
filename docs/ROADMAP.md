# Canadian Rockies roadmap

## Playable scope

The first milestone uses the same 24 km road and six stages as the import. It adds a Canadian landscape, interprovincial landmarks, seasonal conditions, surface grip, local art, scene inspection, capture tools and portable packaging. The original simulation, vehicle models and cameras remain the basis for later work. See [the comparison viewer](COMPARISON.html) and [release evidence](PERFORMANCE.md).

## Work after the 24 km build

| Order | Work | Test for completion |
| --- | --- | --- |
| 1 | Refine steep valley faces, remaining European storefronts and vehicle details. Calibrate visibility, winter traction, snow coverage and precipitation transitions. | Inspect repeatable cuts from the valley camera and cockpit. Recheck braking curves and all 447 sign sites. |
| 2 | Refine existing vehicles and add the six fictional platforms in the design brief, one at a time. | Each car must complete cruise and manual runs. Check suspension, moving parts, mirrors, deformation, sound and LOD budgets. |
| 3 | Add Canadian traffic types, wildlife behaviour, animal-safe crossings and spatial sound. | Test predictable spawning, stopping distance, reset, collision recovery and audio fades through tunnels. The crossings in this build are structures. |
| 4 | Add branching road connections, trail surfaces and new event rules. | Validate transitions, saves and replay coordinates in both directions. Preserve the 24 km course as a selectable route. |
| 5 | Expand to a 96 km journey with a bounded worker queue. | Compare memory and frame-time percentiles on long drives and repeated teleports, including mid-range and integrated GPUs. |
| 6 | Evaluate optional licensed elevation and road datasets. | Keep source attribution, offline reproducibility and an independent fictional fallback. |
| 7 | Validate the final package on Windows, Linux and mobile browsers. | Capture fixed-resolution hardware benchmarks, replay and input checks, plus private-drive compatibility on an authorized test deployment. |

Keep each change independently playable. Commit the measured outcome and list remaining issues in PROGRESS.md before the next expansion.
