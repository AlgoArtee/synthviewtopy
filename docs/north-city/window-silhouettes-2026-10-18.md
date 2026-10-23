# Residential windows — rare, varied human silhouettes

User correction: the window shadows slide repeatedly from left to right. People should vary, appear only briefly, and recur about every 5–10 minutes.

## Change

- Removed the continuously oscillating broad cast shadow from the shared residential-window shader. A selected window now has one 4–7 second appearance at a time, with a soft 0.65 second entrance fade and 0.75 second exit fade.
- Each room has its own phase and event jitter. A 450 second slot with a 150 second jitter range guarantees 300–600 seconds between successive appearance starts. Events are independent across near windows, distant atlases and picture-mounted windows.
- Six silhouette styles vary head/hair, hood/bun/long-hair shapes, shoulders, body height/width and coat outline. Three brief behaviors cross the window, pause or approach/glance/retreat, with independently chosen directions. The previous continuous horizontal sweep is gone.
- CPU diagnostics and GPU scheduling use the same bounded integer hash, avoiding sine-hash differences between JavaScript and shader precision. Profiles can change between visits as well as between rooms.
- Reduced motion suppresses these brief appearances entirely. Shadow coverage, illuminated coverage and TV-light controls retain their existing settings. TV program lighting remains independent of the people.
- The menu now says “Windows with occasional silhouettes” and explains the 5–10 minute timing. Existing meshes, static textures and window IDs remain in place; no extra geometry, lights or texture updates are added.

## Verification

- Production build and all **16 focused checks** in `scripts/north-city-window-shadows-check.mjs` pass, with no browser/WebGL shader errors.
- Timing audit covers 240 room IDs across 20 events each. Sampled start intervals are 305.44–594.56 seconds and duration 4.00–6.999 seconds. Maximum sampled visible duty is about 1.33%. Before/after event samples are clear, and reduced motion has zero silhouette opacity.
- Actual GPU images verify all six styles at CPU-predicted event times, quiet pixels return exactly to baseline, zero-shadow coverage removes figures, atlas/full-opening materials compile and animate correctly, and independent TV lighting still changes while human shadows are disabled.
- Actual-room near and balcony scenes use the schedule. For an actual nearby room (ID 334), before/during/after captures show a figure appearing and then disappearing. Window-pixel RMS changes by 14.41 during the appearance and only 0.014 after it clears. Evidence time was selected in a QA-only intercepted response; product timing was not accelerated or changed.
- Inspected `actual-window-before.png`, `actual-window-during.png`, `actual-window-after.png`, near/balcony night views and the six-figure/quiet shader fixtures under `output/north-city-window-shadows/final/`.
- Original installed web-game client exits successfully with `ready=true`, the 300–600 second / 4–7 second schedule in both districts and no error artifact. Its screenshot and text state were inspected under `output/north-city-window-shadows/installed-client/`.

This is a focused material/animation correction. Historical continuous-shadow review evidence describes the superseded behavior; the new check verifies the requested rare appearances. Changes remain local and uncommitted.
