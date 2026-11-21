# Reading wall and window desk placement — 2026-10-24

Request: move the pillow, wall shelf and wall table so the pillow fits entirely against the wall rather than spilling past its end; move the portable laptop table close to the window.

Shifted the complete south-wall fixture 0.80 m west. Its local shelf/table/pillow relationship remains intact, including the tea position and folding mechanism. The in-wall opening and its colliders follow the shelf; the full structural backing stays centred within the actual wall span. The room-guide camera now frames the complete wall arrangement.

Moved the portable laptop table north from z=-3.80 m to z=-8.00 m. Its four padded feet are rebuilt against the duvet at the new position, retaining the original desk orientation and both operating modes. Its existing room-guide camera follows the desk automatically.

This is a placement correction using the existing accepted models, not a new scene design. No additional formal wall-table grading is performed: that fixture has already exhausted its three rounds. Actual-room pixel inspection and wall/window containment checks are used for the relocation.

Validation: final production build passes. All 42 wall-fixture checks and 22 laptop-desk checks pass, with no browser/WebGL errors. The full wall fixture has 63.6 cm of margin on the west edge and 52.6 cm on the east/pillow edge; backing remains within the wall boundary. The portable desk is about 1.05 m from the glazing, avoids the window pillows and resamples all four foot contacts against the duvet. All existing menus, modes, persistence and reduced-motion behavior pass.

Inspected actual-room `wall/half-guide.png`, `window-desk/wall-fit-guide.png`, `window-desk/desk-work.png` and `window-desk/bed-context.png`. Full-open and half-open wall/table states, the contained pillow and the desk by the window are visible. Evidence/results: `output/north-city-furniture-placement/wall/` and `window-desk/`.

Original installed game client also passes. Inspected `client/shot-0.png` and `client/state-0.json`: ready=true, environmentPending=false, wall fixture at [-8.10,0,-.915], desk at [-4.85,0,-8.00], no error artifact. All test browsers closed. Earlier work preserved; no commit or push requested. No outstanding work for this relocation.
