# Camera proportions and island environments — 2026-10-15

## Investigation

Actual isolated Edge sessions confirmed centered, stable perspective matrices during apartment turning and island movement/orbiting. Canvas dimensions matched the camera aspect ratio. At 16:9 the old 62-degree apartment lens covered 93.78 degrees horizontally; the 55-degree island walking lens covered 85.57 degrees. The old balcony architectural lens-shift correction had already been removed in revision 41. The supported diagnosis is exaggerated wide-angle perspective, particularly for objects moving between the center and edges. Normal foreshortening and perspective size changes remain.

The island weather setter also forced the season/time for Academic presets. Winter implicitly converted rainy weather to snow. Most weather palettes ignored time, and seasons only changed surface colors. These interactions made the selectors disagree with the visible environment.

## Implemented behavior

Walking, apartments and Synthetic Shore use a 45-degree vertical default; narrower authored apartment lenses remain valid. All navigable perspectives cap the horizontal angle at 80 degrees. Explore/Edit retains 42 degrees and Plan 34 degrees. Apartment wheel/pinch requests 30–55 degrees. Resizing computes the effective lens from the requested value, so resizing back restores the same zoom. Camera diagnostics expose both values and the aspect ratio. Project cameras retain the legacy effective field and add optional requestedFieldOfView; standard legacy Walk lenses migrate from 55 to 45 degrees.

Season, time and weather are independent. Undo and Redo restore their exact combination; new edits clear redo history. The menu exposes both actions, with Ctrl/Cmd+Z for Undo and Ctrl/Cmd+Shift+Z or Ctrl/Cmd+Y for Redo. All 160 combinations of four seasons, four times and ten weather types are available. Standard weather is Clear, Overcast, Rain, Fog, Storm and Snow. The four Academic styles are After rain, Soft overcast, Drizzle and Dense fog. Existing Academic IDs remain compatible with saved documents. Rain stays rain in winter; summer snow stays snow. After rain has no ongoing rain or rain audio. Drizzle uses fewer particles and quieter rain. Weather colors adapt to time, including night, instead of imposing daytime sky colors.

Seasonal sunlight factors are spring 0.95, summer 1.15, autumn 0.80 and winter 0.55. Noon elevations are 35, 58, 35 and 12 degrees respectively. These are art-direction defaults. Night has its own lighting floor; dawn and dusk retain low sun. Season controls foliage and baseline ground appearance; selecting Snow does not simulate accumulated snow or change the season. GPU instance/vertex colors are refreshed from authored sources so seasonal colors also survive streaming and restore to summer without rebuilding geometry.

## Scientific basis and limits

The chosen setting is **year 1,000,000 AD**, not one million years ago. A temperate northern coast near 55 degrees N is an explicit fictional assumption. There is no defensible precise regional weather forecast for that date, and no temperatures, future coastlines or exact future orbital phase are claimed.

- [NASA: Milankovitch cycles and Earth's climate](https://science.nasa.gov/science-research/earth-science/climate-science/milankovitch-orbital-cycles-and-their-role-in-earths-climate/) explains how orbital variations change seasonal insolation and high-latitude summer conditions over tens to hundreds of thousands of years.
- [Kaufhold et al., Timing of a future glaciation in view of anthropogenic climate change](https://www.nature.com/articles/s43247-025-02867-0) models the next 200,000 years under different emissions assumptions, illustrating the dependence on carbon-cycle and climate assumptions rather than establishing a million-year local forecast.

The visual baseline represents a possible temperate interval with familiar northern seasonal contrast. It is not a simulation of seasonal duration, glaciation, climate engineering or changing orbital parameters.

## Validation

The pure profile/lens check covers all 160 combinations and 294 camera configurations, including inverse projections, picking rays and reversible portrait/ultrawide resizing. The existing natural-camera regression covers 5,400 configurations. Completed checks:

- Production build passes; only the existing large-chunk advisory remains.
- 37 complete browser checks cover the 160 runtime combinations, all weather controls, winter rain/summer snow, batched color restoration, undo/checkpoints/reload, legacy lens migration, island/shore/apartment cameras, and mobile/ultrawide zoom. No browser exceptions.
- Nine focused history/resize checks cover all six selection orders, Undo/Redo buttons and keyboard shortcuts, invalidation of redo by a new edit, selector synchronization, cross-display save/reload, and the mobile menu.
- Persistence regression passes 20 native-hash and 21 fallback-hash checks. Existing natural-camera checks pass 5,400 samples and a continuous rotation sweep. Apartment navigation passes its bed, wall, floor and living-room checks.
- Synthetic Shore movement passes 9.75 simulated seconds, native pointer lock/Escape, drag-look fallback, walking, turbo, tap/held jumps and floor navigation, without browser errors.
- The original installed web-game client passes two native-GPU iterations, with ready=true, unchanged 45-degree FOV, actual movement and no error artifacts. Both images were opened and inspected. Its first software-renderer attempt produced a black image and stalled; it was stopped, and a headed native-GPU rerun rendered correctly. The existing project browser wrapper now supports the explicit PLAYWRIGHT_NATIVE_GPU=1 opt-in; the installed client was not modified.
- Inspected seasonal overview, walking, apartment turning, shore, mobile menu, and native-client screenshots. The winter ground is brighter from snow tint even though its sunlight is weaker; this is intentional.
- git diff --check passes. Existing unrelated workspace edits are preserved; no commit or deployment.

Evidence: output/environment-camera/results.json, history/results.json, shore-movement/movement-results.json, and client-native/. Commands: npm run test:environment-profiles; npm run test:environment-camera; node scripts/environment-history-check.mjs.

Final indoor check passed: snow is visible outside, suppressed inside the entry-logistics interior, and visible again after exit. Evidence: output/environment-camera/interior-precipitation.json.

## North City apartment follow-up

The first implementation added seasons only to the island. The apartment now has a Season selector above Time of day in its right-hand control stack. All four seasons retain all four times and ten weather choices. Its selections are saved together in `north-city-environment-v1`; invalid fields fall back individually and blocked storage never prevents live changes.

Island and apartment now share `src/config/seasons.ts`. The apartment uses the same daylight/ambient factors and noon elevations, while keeping its authored lighting palette and night lighting. The selected season reaches the interior daylight, north window, balcony, distant backdrop, surface lighting and precipitation tint. Autumn leaves follow the season, including Clear weather. Snow remains an explicit weather choice. Academic labels match the island; After rain leaves wet surfaces without active precipitation.

Validation: production build; all 160 pure apartment profiles; all 160 live combinations across both outlooks; 20 live checks including selection order, actual lighting, reload, invalid saved fields, mobile layout, hide/show controls and blocked storage; the island's 160 profiles and 294 lens samples. Desktop summer/winter and mobile screenshots inspected. The original installed action client also passes two native-GPU iterations with movement, ready=true, and inspected screenshots. No browser errors. Evidence: `output/north-city-seasons/`.
