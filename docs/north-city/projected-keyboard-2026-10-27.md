# German projected keyboard and Japanese dreambank

The workstation's blank projected grid is now a 105-key German ISO-DE QWERTZ layout. It includes Ä/Ö/Ü/ß, Alt Gr symbols, the tall ISO Enter key, short left Shift with the < > | key, function keys, arrows and a decimal-comma number pad. The later symbol follow-up replaces word legends on modifiers/navigation/system keys with vector pictograms while keeping typing letters and German special characters.

A separate violet row adds exactly ten Japanese-inspired fantasy legends: NEKO-SYNC, YUME.LOG, YŌKAI PING, KITSUNE I/O, SAKURA RAIN, TSUKI SHIFT, TORII GATE, KAIJŪ BOOST, RAMEN CACHE and KAWAII++. The final key faces show their Japanese glyphs, with romaji names available on hover/tap. An additional 16-symbol future-service row brings the keyboard to 131 keys; see `future-keyboard-2026-10-27.md` for the icon meanings and identification behavior.

The final single canvas texture renders at 3840 × 1472 with 16× anisotropy and crisp, high-contrast cyan/violet key borders. The 1.06 × 0.38 m plane remains 4.5 mm above the porcelain surface. It has 45 mm clearance from the desk's front edge and 225 mm from the touchpad. The orientation is verified from the chair's actual eye anchor. Layout metadata is available under the workstation keyboard in the room's text state. The same mesh/material remains compatible with the console's desk-screen brightness controls.

Production build passes. Actual-room overhead, chair-eye and workstation-context captures plus the native texture were inspected; all 115 keys and Japanese glyphs render correctly. Evidence records the layout counts, bounds, font availability and no browser/WebGL errors. The installed game client's screenshot/state was inspected with ready=true, environmentPending=false, the expected keyboard metadata and no client error artifact. All test browsers closed; no new formal apartment grading for this focused texture/layout change.

Evidence: `output/north-city-keyboard/` and `client/`.

Final symbol/service follow-up evidence: `output/north-city-future-keyboard/final/` and `client/`. Actual symbols, retained letters/umlauts/ß, all 16 service meanings, hover/touch identification and desk fit were inspected. Production build and installed client pass with no browser/WebGL/client errors; text state reports symbolic modifiers and 131 total keys.
