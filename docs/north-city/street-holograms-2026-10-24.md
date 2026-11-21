# Celestial street holograms — 2026-10-24

Request: bring the two older street-canyon projections in the supplied screenshot up to the standard of the rooftop holograms, with freedom to change their subjects.

The replacement subjects are a cyan celestial koi and a rose-magenta luna moth. Both use original 1024 × 1536 RGBA artwork generated with the built-in image_gen tool. The exact prompts, generation provenance and asset filenames are preserved in `public/apartments/assets/north-city/street-holograms/generation.json`; the project copies retain their generated alpha channels.

Each image occupies a curved, segmented surface in world space. Separate fin/tail and wing deformation, a gentle float, thin scan lines, moving light sweeps, twin optical rings and 64 sparse rising light particles animate the projections. The panels use additive light, normal depth testing and no depth writes. Their light attenuates with the selected weather and adapts to the time of day. Reduced motion freezes the projection clock and resumes without a jump. The existing rooftop performers are unchanged.

Implementation: `osCityStreetHolograms.ts`, integrated through `osCityLife.ts` and `osCityExterior.ts`. The apartment guide's street-life camera now looks down toward the actual elevated-residence street coordinates; obsolete portrait QA views have been replaced with subject-specific views. The unused legacy ghost implementation is retained as historical code, but no longer constructs the running street figures.

## Validation

- Production TypeScript/Vite build passes; existing chunk-size advisories remain.
- `node scripts/north-city-street-holograms-check.mjs`: all 12 checks pass, with no browser or WebGL errors. Checks cover loaded artwork, original transparent alpha, finite segmented geometry and blend/depth settings, moving fins/wings, fixed world placement under camera movement, live reduced-motion pause/resume, daylight brightness, fog attenuation, the normal room guide and disposal exactly once.
- Actual-room captures cover window and canyon context, each close-up, two animation poses, night, rain, daylight, fog and a phone viewport. Final evidence: `output/north-city-street-holograms/final/results.json` and adjacent PNGs. Earlier captures in the parent folder preserve the initial bridge/sign overlap before placement adjustments.
- Original installed game client passes after the final implementation. Inspected `output/north-city-street-holograms/client/shot-0.png` and `state-0.json`: room ready, environment update complete, both celestial assets ready and their animation clock advancing, no error artifact. Browser sessions closed. Earlier local work preserved; no commit or push requested for this change.

## Independent visual review — round 1

Reviewer: separate agent `street_holograms_visual_review`, as required by `src/apartments/AGENTS.md`. Score: **8.3/10, accepted**. One formal round used for this requested scene.

The reviewer inspected all ten final running-room captures, the supplied reference `codex-clipboard-810b82de-552d-42c1-98b3-402e89542ca7.png`, and the unchanged rooftop fan-dancer asset. Fine scales, wing veins and flowing edges remain defined, clear areas reveal the city without rectangular backing, and bridges/cables correctly occlude the light sculptures. Placement preserves the reference's alternating cyan/pink canyon composition. The paired koi close/motion images demonstrate shape changes but do not establish smooth temporal cadence.

Evidence: `final/night-canyon.png`, `final/night-from-window.png`, `final/room-guide-street.png`, `final/koi-close.png`, `final/moth-close.png`, `final/koi-motion.png`, `final/day-canyon.png`, `final/rain-canyon.png`, `final/fog-canyon.png`, `final/phone-canyon.png` beneath `output/north-city-street-holograms/`.

Before review, raised the koi 1.5 m and moved it 0.6 m away from the facade so its head clears the foreground bridge; moved the moth 0.6 m inward to reduce sign overlap. Remaining nonblocking limitations: the bridge still splits part of the koi silhouette from the normal window view; bright background windows/signs compete with anatomical detail in close-ups; the artwork remains a gently deformed planar light surface rather than full volumetric geometry. No blocking defects or further graded rounds requested.
