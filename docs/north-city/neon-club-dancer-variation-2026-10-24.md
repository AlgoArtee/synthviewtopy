# Neon Loop Club landing crowd variation

The six terrace dancers previously shared the same two horizontal coordinates on all three floors. Each landing now has a separate composition: a diagonal pair, an opposite diagonal pair, and a pair staggered along the deck depth. Headings also differ. Placement uses the existing dance-pocket bounds and remains stable across reloads.

Three bounded styles (sway, groove and hands up), individual tempo offsets and existing phase offsets vary the motion. The three relaxed guests also occupy different positions. Crowd count remains fifteen, rendered in the same five instanced batches. Feet remain planted; the existing opt-in control, night gating, persistence and reduced-motion freeze are retained.

Validation completed:

- Production build passes.
- All 20 club party checks and 15 roof/crowd checks pass, with no browser or WebGL errors. The spacing check now measures separation in either horizontal direction instead of assuming every pair stands side by side.
- Thirty seconds of sampled poses maintain at least 0.295 m rail/deck-edge clearance, 0.110 m stair-gate clearance and 0.494 m between guest bounds. Sole support differs from the rendered deck by at most 12 mm, corresponding to its raised painted strips; limb lengths remain constant.
- Inspected actual-room overview captures at two animation times, all three landing close-ups, and the installed game's screenshot and JSON state. The original installed client exits successfully with `ready=true`, fifteen selected guests and no error artifact.

Evidence: `output/north-city-club-dancer-variation/party/results.json`, `roof/results.json`, `visual/three-landings-night.png`, `visual/three-landings-later.png`, `visual/landing-1.png` through `landing-3.png`, and `client/`.

The initial extra night-overview camera was obstructed by neighboring architecture; `visual/three-landings-night.png` is the corrected evidence. This focused crowd adjustment uses ungraded visual inspection; no additional formal grading round was run.
