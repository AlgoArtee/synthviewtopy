# Cyberpunk outer-corner balcony workstation — 2026-10-28

The user requested a much more futuristic/cyberpunk table and chair, moved into the empty outer corner shown in `codex-clipboard-f5b4b885-b90c-43fc-b071-9efb9e47a23b.png`. That reference is the northeast intersection of the balcony's two outer railings.

The table is now at x=3.99 m, z=-8.68 m, with the chair at x=3.16 m, z=-7.98 m. The chair faces diagonally toward the table and city; the laptop faces back toward the occupant. Both furnishings remain entirely inside the balcony. Measured minimum gaps are 173.5 mm from the east railing and 228.5 mm from the north railing. The inner walking route remains clear, and the former café position is walkable.

The previous round porcelain café table and conventional padded chair are replaced by a layered, clipped composite deck with machined armor, cyan perimeter and magenta corner guides, inset status strip, USB-C ports, heat-sink cartridge, split cantilever pylons and stabilizer sleds. The compact chair has a faceted exoskeleton, separate seat/lumbar/thoracic/head cushions, arms, diagonal seat supports, skid feet, rear service spine and cyan/magenta guides visible from both sides. Subtle underside lights provide local floor bounce.

The existing balcony laptop location keeps its stable ID, so saved selections follow the set to the corner. The laptop rests directly on the 795 mm-high deck, without its portable bed table. Its menu, open/close animation, saved state, phone controls and View laptop action remain available. The room guide now frames the full corner set.

## Verification

- Production build passes with the existing bundle-size advisory.
- All 52 actual-room laptop/placement/corner checks pass without browser/WebGL errors: eight laptop locations, real tabletop support, lid behavior, persistence, touch, reduced motion, occupied-space handling, diagonal alignment, railing clearance, eight floor-contact pads and both new/old walking routes.
- Final exactly-once cleanup: 158 geometries, 24 materials, seven textures, two instance buffers and all owned colliders. Two explicit backrest mounting struts connect the armor to the seat frame; the refreshed capture/preflight also verifies both supports.
- Main evidence: `output/north-city-balcony-corner/final/`. Wider front/rear/ground-contact and night views: `output/north-city-balcony-corner/views/`.
- Separate visual review round 1 accepted at **8.2/10** with no blocking issues. See `cyberpunk-balcony-corner-review-1-2026-10-28.md`. Nonblocking limits are uniform dark materials, reduced structural visibility at night, concentrated magenta floor bounce and small decorative labels. No second formal review was needed.
- Refreshed full-set guide, front/rear/floor-contact, night and closed-laptop views pass without browser errors. The installed game client passes with `ready=true`, `environmentPending=false`, correct outer-corner layout metadata and no error artifact; screenshot/state inspected under `output/north-city-balcony-corner/client/`.
- Test browsers are closed. No outstanding requested work remains.

This is a new requested furniture/corner revision. Earlier laptop and pillow review records remain historical; scores for this revision are recorded separately. Earlier local work is preserved.
