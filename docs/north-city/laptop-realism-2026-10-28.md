# Realistic laptop keyboard, finish and auxiliary hinge — 2026-10-28

The user requested a more realistic laptop keyboard/texture and a stable, physically plausible connection to the transparent add-on.

Subsequent user preference restores a malleable reinforced cord in place of the auxiliary hinge described here. The keyboard/material work remains current; see `laptop-cord-2026-10-28.md` for the new connection and verification.

The previous oversized glass keys and separate legend plane are replaced by an 80-key compact ISO-DE QWERTZ layout. It has six staggered rows, a single L-shaped ISO Enter, proper modifiers, a broad unlabelled spacebar and a compact inverted-T arrow cluster. Key pitch is 21 mm with 2.5 mm gaps. Individual matte polymer caps carry their own laser-style legends in a 2048 × 1024 atlas; no floating glyph plane remains. The keyboard is one merged draw, with a recessed well and two perforated speaker grilles. A matte, inset trackpad replaces the glossy outlined pad.

The chassis, deck and lid use separate restrained anodized/brushed-metal materials. Albedo and linear roughness/relief textures use metre-based UVs, a 20 mm repeat tile, 25 µm relief, anisotropy and higher roughness. The intent is fine surface grain and softer highlights, without broad painted scratches or bright neon edging on the laptop body. The existing laptop footprint, workspace screen, portable table and balcony set are retained.

The transparent auxiliary display is now held in a thin metal frame on a real shared hinge: three fixed mounting brackets, alternating fixed/rotating knuckles and a captive titanium pin. The 1.5 mm glass overlaps the inner frame by 0.5 mm at its edges. The curved emissive projection line and detached base emitter are removed. The sidecar folds behind the main display before the lid closes, then unfolds after the lid opens. Its frame remains physically present when folded; its UI powers down. Reduced motion applies both final poses directly.

## Verification

- Production build passes with the existing bundle-size advisory.
- All 52 placement/lid/phone/collision/corner/resource checks pass, including all eight laptop locations and saved state.
- Hardware geometry preflight confirms 80 keys and finite geometry. Ten close-up hardware/motion checks pass: no ordinary-key overlap, single ISO Enter, keycap-mapped legends and bounded UVs, matte caps, metre-scaled finish, three real brackets, hinge-axis continuity throughout the fold, staged closing and final open balcony use. No browser/WebGL errors in successful runs.
- Resource cleanup disposes exactly once: 168 geometries, 31 materials, ten textures, one instance buffer and every owned collider.
- Initial construction verification caught an overfull bottom keyboard row; it was corrected before the successful runs. A separate diagnostic UV scan used too many spread arguments; replacing it with a reduce operation fixed the test calculation.
- Evidence: `output/north-city-laptop-realism/regression/` and `details/`, including keyboard overhead, material grazing angle, front/rear auxiliary hinge, closed folded panel and opening sequence. All 52 regression checks and ten detail checks pass.
- Independent formal review round 1 accepted at **8.4/10**, with no blocking findings. See `laptop-realism-review-1-2026-10-28.md`. Nonblocking limits are low-contrast small legends at overview distance, transparent-panel readability against busy scenery and some very clean/stylized casing edges. One of at most three rounds used; no further formal round needed.
- Final installed game client passes: inspected `client/shot-0.png` and `client/state-0.json`, with `ready=true`, `environmentPending=false`, 80-key keyboard and captive-hinge metadata, and no error artifact. Test browsers are closed; no outstanding requested work remains.

Previous apartment work and earlier review records are preserved. This keyboard/material/connection refinement has its own visual review record.
