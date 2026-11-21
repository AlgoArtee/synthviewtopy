# Island loading and rendering — 26 October 2026

The island now shows an interactive overview before constructing the complete
authored world. Construction and batching share cooperative generators with the
synchronous reset/export builders, preserving the original geometry, stable
building IDs, collision authority, and save format. Work yields between actual
construction and batching operations with a four-millisecond scheduling budget.
Individual operations can exceed that budget; this is not a hard real-time limit.

## What changed

- Register all 41 lightweight package proxies first, then prioritize selected,
  requested, nearby and visible districts ahead of background construction.
- Split Academic construction, its tree system, the Industrial facilities and
  legacy annex, and runtime batching into resumable work. Full Island Detail
  retains all packages; streamed mode retains its eight-package GPU cache.
- Add `ready`, `ensurePackageReady(id)` and `getLoadingSnapshot()`. The new
  `onInteractiveReady` callback opens the overview; `onReady` continues to mean
  that exact geometry and saved assets are hydrated. Editing, walking and export
  cannot operate on unfinished geometry. Startup migrations can commit after
  hydration without waiting recursively on the public readiness promise.
- Compile real runtime drawing variants without the old 32-profile ceiling.
  Warm actual buffer/material paths using a one-pixel draw with color writes
  disabled, matching the scene's lights, fog, environment and output settings.
- When incoming package lights change the shader variants of visible districts,
  prepare those districts as well before swapping in the new package. This fixes
  the large activation freeze when the Corporate Core's 20 spotlights enter.
- Include drawing variants in the canonical material cache; cache shadow package
  membership and interior exterior-visibility lists. Rebuild collision indices
  on demand for WALK rather than for each background swap while orbiting.
- Cancel construction and shader preparation on disposal/context changes. Context
  recovery prepares the complete visible scene before resuming normal rendering.

## Measurement method

Chrome on this machine's NVIDIA RTX 3060, 1920 × 1080, DPR 1, Medium. Tests use
isolated browser contexts and real `requestAnimationFrame` intervals, without
`advanceTime`. Driver shader caches are not cleared. Development and production
results must be read separately; these are not hardware-independent FPS promises.

The initial diagnostic measured 7.2–7.7 seconds before interaction, approximately
300 ms district-entry pauses and 37–60 seconds to activate Full Island Detail.
One full-detail activation task blocked for 37.9 seconds. The streamed overview
settled near 60 FPS and the full-detail overview near 30 FPS.

## Final measurements

| Measurement | Before, development | After, development | After, production |
| --- | ---: | ---: | ---: |
| First interactive overview | 7.2–7.7 s | 2.52 s | 2.17 s |
| Repeat-load interaction | — | 1.20 s | 1.17 s |
| District-entry longest frame | approximately 300 ms | 117 ms | 117 ms |
| Full-detail activation duration | 37–60 s | 32.29 s | 31.47 s |
| Full-detail activation longest task | 37,937 ms | 308 ms | 289 ms |
| Streamed overview frame p95 | 16.8 ms | 16.7 ms | 16.7 ms |
| Full-detail overview frame p50 / p95 | 33.3 / 33.4 ms | 33.3 / 50.0 ms | 33.3 / 33.4 ms |

Development interaction is approximately 65% faster and the district-entry frame
pause is approximately 61% shorter. The largest full-activation task is over 99%
shorter. Both the 40% interaction and 50% transition-blocking targets are met.
The production figures are a separate compiled-build run, not a comparison against
a measured old production build.

Complete hydration takes approximately 9.5–9.9 seconds from navigation while the
overview is already usable. Background construction's largest tasks were
253–260 ms, so occasional short pauses remain. The streamed overview stays near
60 FPS; full-detail rendering remains around 30 FPS with roughly 1,653 calls and
4.6 million submitted triangles. Full-detail steady rendering cost remains a
limitation. No geometry or additional quality reductions were introduced.

Final reports are in
`test-artifacts/island-performance-implementation/development/report.json` and
`test-artifacts/island-performance-implementation/production/report.json`.
Each passes all 15 loading, residency, quality, saved-environment, fallback-migration
and cancellation checks, with no browser/WebGL errors. These reports supersede
intermediate diagnostic runs. Matching close views were inspected at Low,
Medium and High; noon/clear and night/rain overview captures were inspected, as
were matching compiled-build views and the original installed game client's
final screenshot/state (41 complete packages, 410 buildings, 545 definitions).

## Validation

- TypeScript and production build pass. The existing large-chunk warning remains;
  the island entry chunk is approximately 2.20 MB before compression.
- App audit: all 26 checks pass, including autosaves, GLB export, OBJ import,
  imported-model reload, saved transforms and environment, and mobile controls.
- Persistence, protected checkpoint restore/reset, current-build reset, streamed
  views, structural performance budgets, and authored-building selection/persistence
  regressions pass.
- Complete Full Island Detail content and performance/UI suites pass, including
  410 stable building IDs, proxy/detail representation, retry after simulated
  package failure, selected-building navigation, and synthetic context recovery.
- WALK checks pass for all 35 districts, 909 precise obstacles, 23,305 delimiter
  samples and 131 movement probes. The complete road graph audit passes.
- Production export passes with 41 sequential detailed exports, approximately
  126 MB of validated output, preserved scale and restored streaming state.
- The original installed web-game client passes; final screenshot and text state
  were opened and inspected.

Raw regression logs and preserved generated results are under
`test-artifacts/island-performance-implementation/`. `validation.json` identifies
the final passing runs and verifies ten product-source hashes. Earlier failed
runs remain as diagnostics: they exposed an intermediate rebatching issue and
obsolete test assumptions about hidden standalone menus and retired placeholders.
Those findings were fixed and rerun. The user's existing apartment changes were
preserved. No commit or deployment was performed.

## Reproduce

```powershell
npm run test:island-loading
npm run test:checkpoints
npm run test:view-balance
npm run test:full-island-detail
npm run test:full-island-performance
npm run test:district-walkability
npm run test:roads
npm run test:production-export
```

For production measurements, build and start `npm run preview`, then set
`BASE_URL=http://127.0.0.1:5179` and `ISLAND_PERFORMANCE_OUTPUT` to a separate
artifact directory before running `npm run test:island-loading`. Reports include
time to interaction, complete hydration, frame percentiles, frames above 50/100 ms,
long tasks, CPU/GPU timing, draw calls, triangles, memory, residency and screenshots.

The historical full-detail tests now await complete readiness, open the island
menu through its real control, and use the current 410-building Corporate Core
content budgets instead of obsolete 257-building limits.
