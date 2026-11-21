# Circuit Dive warm circuit sparkle

Date: 2026-10-24.

The 198 yellow/white circuit terminals now twinkle at independently offset phases, with soft star glints at their brightest moments. Traveling highlights run along the 120 warm branch forms on the glass roof and facade. Their gentle variation also appears in the existing wet reflections and gives the glazing a sense of activity.

The circuit artwork stays defined between highlights. The title, cyan buses and entrance lanterns retain their steady illumination. Warm emission and halos keep the shared weather, time-of-day and atmospheric response.

Implementation is in `src/apartments/osCityCircuitDive.ts`. A per-vertex attribute records each element's phase, form type and distance along the route. Two existing material shaders share one animation clock; no extra meshes, triangles, draw submissions, timers or event listeners are added. The bar remains 38,330 triangles and 25 local mesh submissions. Reduced motion and hidden documents freeze the sparkle clock; normal motion resumes from the retained phase. Existing visitor doors continue to animate independently.

Verification:

- `npm run build` passes, including TypeScript and Vite.
- `scripts/north-city-circuit-dive-sparkle-check.mjs` passes **12/12 actual-room checks**, with no browser, WebGL or shader errors. It verifies the unchanged geometry/batching, independent phases, actual rendered changes, daytime lighting, reduced-motion freeze/resume, hidden-document pause, automatic doors, existing visitor/group/stall state and phone layout.
- With the rest of the room frozen, a control re-render changed zero sampled pixels. Advancing only the sparkle by 1.65 seconds changed 17,929 sampled roof pixels, confirming a visible rendered effect.
- Nighttime phase captures, the facade, balcony context, daylight and phone views were opened and inspected. Evidence: `output/north-city-circuit-dive-sparkle/`.
- The original installed `develop-web-game` client passes. Its screenshot and JSON state were inspected: ready, advancing sparkle clock, all 318 animated elements, 20 visitor identities, unchanged local draw count and settled reflections. Evidence: `output/north-city-circuit-dive-sparkle/client/`.
- Script syntax and whitespace checks pass. Test browsers are closed and the development server remains running.

This is a focused animation update to the previously reviewed pavilion. Earlier reference-review records and the completed visitor/market/toilet work are retained.
