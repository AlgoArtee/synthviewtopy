# Bedside library and folding table

Historical first version. The user's later relocation and redesign are documented in `wall-table-in-wall-2026-10-24.md`, which supersedes the placement and materials described below.

The free west-wall bay beside the Bed TV now holds a 2.02 m wide, 30 cm deep open library. Its three rows and narrow right-hand compartments follow the user's marked reference. Fourteen books/journals, storage cases, a vase, a bowl and a small succulent occupy the shelves. Pearl casing, pale ash surfaces, satin hardware and subtle reading strips match the apartment.

The table beneath it has three saved positions:

- **Fully folded:** both leaves park vertically against the wall.
- **Half extended:** one 53 cm leaf forms a horizontal surface; the second leaf remains upright against the wall.
- **Fully extended:** the carriage lifts and slides the second leaf outward, then lowers it into a level 106 cm tabletop with a 6 mm hinge seam.

Tabletop height is 1.457 m above the apartment floor, suitable for the raised bed. Actual sampled duvet clearance is at least 0.18465 m. Shelf tops remain below 3.277 m, and the assembly clears the existing TV by 10 cm. Wall-mounted stays and telescopic hinge carriers support the leaves.

Click either table leaf or its hardware to open **Wall table**, also available as a button in the existing control stack. The dialog follows the other object menus and supports keyboard, touch and phone layouts. The Room guide adds **Bedside shelves & folding table**. Position is saved under `north-city-wall-table-v1`; reload restores the finished pose. Reduced motion applies the chosen pose directly. Moving geometry updates the walking colliders and pauses if the player occupies its path.

Validation:

- Production build passes.
- All 26 focused actual-room checks pass in `output/north-city-wall-table/final/results.json`, including opaque occlusion, physical click/tap, keyboard control, transitions, surface alignment, actual duvet clearance, walking collision, direction reversal, obstruction/resumption, reduced motion, phone fit, persistence and separate Bed TV controls. No browser/WebGL errors.
- Original installed game client passes with `ready=true`, the new table state and no error artifact. Screenshot and JSON inspected in `output/north-city-wall-table/client-final/`.
- Separate formal visual round 1 accepted at **8.2/10**, with no blocking findings. Report: `wall-table-review-1-2026-10-24.md`. Its captures show the same final geometry. Minor limits are subtle wall/panel contrast and simple prop detail.
- Final mode, close-up and phone captures inspected in `output/north-city-wall-table/final/`.

Initial verification exposed mixed indexed/non-indexed material batches and a rounded-geometry clone constructor emitting NaNs; material batches now use normalized index-free buffers and explicit BufferGeometry copies. Initial images also showed a duvet intersection; raising the table removed it, and the final check samples the real duvet surface rather than assuming a blanket height. Earlier failed evidence remains under `initial/` and `verified/`; use `final/` for completed functional results.

No outstanding requested work. All edits remain local; earlier unrelated work is preserved.
