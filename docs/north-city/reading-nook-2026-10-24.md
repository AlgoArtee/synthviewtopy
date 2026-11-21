# Wall-table reading nook — 2026-10-24

Request: chamomile tea on the fully extended wall table, and a huge fluffy pillow beside it, opposite the window and on the side away from the TV.

Added a 1.54 m wide, 1.28 m high pale ice-blue down-filled reading pillow on the east side of the table. Its lower cloth vertices settle on the existing rendered duvet; gathered edges, a sewn seam and 16,000 individually curled pile strands give it a plush silhouette. The complete pillow uses three mesh draws. The niche and folding-table dimensions are retained.

The tea service consists of a rounded pearl porcelain mug and saucer, a sage rim accent, golden chamomile infusion with a curved meniscus, cotton tea string, a chamomile flower tag, and two subtle steam ribbons. It is placed on the outer tabletop, toward the pillow. The service becomes visible only at fully deployed mode and clears immediately when another mode is chosen, including rapid mode reversals. Steam respects live reduced-motion settings and updates while the table is stationary.

Implementation: `osCityReadingNook.ts`, integrated through `osCityWallTable.ts` after the bed's duvet is constructed in `osCityApartment.ts`. The existing table click/menu behavior also applies to the tea service. Table snapshots include tea visibility, steam time and pillow dimensions/material/support. New canvas textures are included in fixture disposal.

## Validation

Final production TypeScript/Vite build passes, with the existing bundle-size advisories. All **41 actual-room checks** pass with zero browser/WebGL errors. These cover all existing table modes, animation/obstruction/reversal behavior, physical and keyboard/touch menus, cup selection, saved full/half positions, tea appearing only after full opening, immediate clearing on fold, stationary steam animation and its live reduced-motion pause.

Geometry measurements: the plush pillow clears the complete table assembly by 14.0 cm and sits on the actual duvet with a 4 mm minimum cloth gap and 744 contact-area vertices. The saucer bottom is 0.2 mm above the rendered tabletop. The pillow is east of the table, away from the west-wall TV and across from the north window. Before final capture, moved the cushion 5 cm farther from the table and replaced the compressed seam's interpolated loop with a supported linear edge; pile at the lowest pressure patch is omitted.

Evidence: `output/north-city-reading-nook/verified/results.json` and adjacent running-room PNGs, especially `reading-nook-saved-full.png`, `chamomile-tea-close.png`, `fluffy-pillow-close.png`, and all three table-state views. Parent/final folders retain the earlier development captures. A cup-selection test initially projected with a stale camera matrix after a QA camera move; rendering before projection corrected the test, and the real cup click passes.

The original installed game client also passes after final changes. Inspected `output/north-city-reading-nook/client/shot-0.png` and `state-0.json`: ready=true, environmentPending=false, correct folded/tea-hidden state, new pillow metadata present, no error artifact. Test browsers closed. No commit/push requested; earlier local changes preserved.

## Independent visual review

The separate wall-table review agent accepted the updated nook at **8.1/10** in formal round **3 of 3** for this fixture. See `wall-table-review-3-2026-10-24.md` for all screenshots, findings and prior scores (8.2 and 8.3). No further graded rounds are permitted for this wall-table request.

The review found the tea, saucer, warm steam and large pillow form a clear reading spot with convincing supported contact, and no blocking findings. Remaining nonblocking close-up limitations: pile looks somewhat wiry, a few dark strands remain visible against the duvet, cup facets and the simple liquid surface are visible, and the pale tag's botanical text reads best close up. Exact window/TV direction and timing are established by the separate functional/layout checks. No outstanding work for the requested additions.
