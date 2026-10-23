# Bed TV remote and channel dialog

Bed TV now uses a button matching Weather station and Lounge radio. The button, the physical remote on the duvet and the holographic TV all open the same channel dialog. The existing five channels, play/pause, next news story, automatic channel cycling, saved settings and reduced-motion behavior remain available. Opening the menu preserves the current broadcast. Escape and the close button restore room focus, and movement keys cannot walk the player while the modal is open.

The remote rests near the accessible foot of the bed at approximately `(-3.12, 0.956, -2.12)`. It has a brushed pearl body, graphite touch face, broken cyan dial, pink menu key, silicone contact pads and a small channel/playback display. Its slope and support height are sampled from the actual filled duvet triangles. The OLED follows manual and automatic channel changes and playback preferences. Room disposal removes its subscription and disposes its mesh/material/texture resources with the scene. A **Bed TV remote** guide viewpoint provides a close view.

Transparent holograms render on layer 1 to exclude them from ambient occlusion. Interaction rays now use the main camera's layer mask so the visible TV screen can receive clicks. The existing visible-object and opaque-occlusion checks remain in place; an intervening opaque surface still blocks remote selection.

TV interaction reaches 14 m so the screen can also be selected across the full 8.55 m square bed, including from the opposite pillows. Other local appliances retain their existing range.

Validation:

- `npm run build`: passed.
- `node scripts/north-city-tv-programming-check.mjs`: all 40 checks passed, with zero browser/WebGL errors. Covers the menu button, real TV/remote clicks, selecting the TV across the entire bed, both phone touch targets, drag rejection, opaque occlusion, movement blocking, closing/focus, all five channels, actual OLED pixel changes, pause/news/auto-cycle, reduced motion, persisted reload and existing weather/radio/bathtub scene clicks.
- Actual remote geometry was checked against the duvet height sampler at 16,461 vertices. No penetration was found; the minimum actual clearance is approximately 1.48 mm.
- Inspected running-room screenshots of the normal menu, bed context, remote close-up, changed OLED, TV, channel dialog and phone dialog. The dialog fits at 1440 × 1000 and 390 × 844; no new clipping, overlapping controls or unreadable primary labels were found.
- Script syntax and diff whitespace checks passed.

Evidence: `output/north-city-bed-tv/`, including `results.json`, `menu-button.png`, `bed-context-remote.png`, `final-remote.png`, `channel-dialog.png` and `mobile-controls.png`. The initial TV picking failure is preserved as `initial-tv-layer-failure.png`; the layer fix and final regression run pass.

The original installed develop-web-game action client passes after the final reach change. Its reviewed actual-room canvas capture and text state report `ready=true`, the remote present on the bed, matching TV/remote channels and a closed channel dialog, with no error artifact. Evidence: `output/north-city-bed-tv/client-final/`. Test browsers were closed and the existing development server remains available.
