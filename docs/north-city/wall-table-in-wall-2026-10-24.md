# Recessed library and futuristic wall table

The shelves and table now occupy the solid south return at the foot of the bed, directly opposite the north window. The former installation beside the west-wall TV has been removed. The group is centered at `x=-7.3, z=-0.915` and faces north; the window is at `z=-9.46`.

The library sits inside a real 2.08 × 1.20 m opening cut through the plaster wall profile. A sealed structural backing accommodates its 30 cm recess. All shelf boards and contents remain behind the original wall face, with a slim flush metal reveal around the opening. Three rows hold fourteen illuminated books/data folios, electronic storage, a neural-core display, a charging micro drone and a hydroponic plant.

The table uses chamfered pearl composite shells, dark smoked insets on both faces, thin cyan perimeter circuits, touch keys and covered actuator channels. Both directions of the staged mechanism now advance at a consistent speed. The existing folded, half and fully extended modes, clickable object menu, main-menu button, saved position, obstruction handling and reduced-motion behavior remain available. The Room guide now labels the view **Recessed library & folding table**.

Verification completed:

- Production build and all **28 focused checks pass**, with no browser/WebGL errors. Report: `output/north-city-wall-table/in-wall/results.json`.
- Nine rays pass through the actual wall-profile opening and hit the sealed backing; four additional rays hit solid wall around it. Shelf contents are flush to the front plane and extend 33 cm behind it including mounting hardware.
- Full leaves are level, with a nominal 6 mm hinge spacing. Actual sampled duvet clearance is at least 38.45 cm; the assembly clears the TV by 1.231 m.
- Physical clicks, touch/phone layout, keyboard selection, all modes, animated reversal, walking collision, obstruction/resumption, reduced motion, saved reload, Room guide and separate Bed TV menu pass.
- Current folded/half/full, close and room-context screenshots inspected under `output/north-city-wall-table/in-wall/`. The original installed client exits successfully with `ready=true`, south-wall placement, `inWall=true`, and no error artifact; screenshot/state inspected under `in-wall-client/`.
- Separate formal visual review **round 2 accepted at 8.3/10**, with no blocking findings. See `wall-table-review-2-2026-10-24.md`. Earlier round 1 covered the initial west-wall installation. Optional limits remain simple prop detail and subdued edge/touch lighting in bright daylight.

This document supersedes the placement and ash-table description in `wall-table-2026-10-24.md`. No outstanding requested changes; earlier unrelated local work is preserved.

## Cyberpunk contents follow-up

At the user's request, the conventional props were restyled as personal cyberpunk hardware. Books have metallic composite covers, shared luminous e-ink spine graphics and exposed data contacts. The vase/bowl/cases became a crystalline neural-core display with induction coils, a maintenance drone on a charging dock, an armored tool case and a four-slot memory cartridge rack. Stacked folios have illuminated edges; the plant sits in a hydroponic module with a nutrient display and growth collar. Cyan, magenta and warm amber emissions give the objects distinct identities.

The recess and table behavior are retained. Static shelf contents still use fifteen material batches; the shared spine texture is released with the fixture. Build and all 28 existing interaction/geometry checks pass with zero browser/WebGL errors. Final actual-room close and overview images inspected at `output/north-city-wall-table/cyberpunk-props/cyberpunk-shelf-close.png` and `final-folded.png`; report in that directory. Original installed-client screenshot/state inspected under `cyberpunk-client/`, with `ready=true` and no error artifact. This focused prop-styling update used ungraded visual inspection; the formal round-2 score above covers the earlier fixture configuration.
