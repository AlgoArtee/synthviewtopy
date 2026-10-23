# Clickable windows and balcony-door menu

The normal apartment controls now contain one **Windows & balcony** button matching the Weather station, Bed TV and Lounge radio buttons. Clicking or tapping the actual panoramic window, its operable sash, or the balcony-door glass/frame opens the same modal. The window and sliding-door selectors appear first; city-window appearance and city ambience are expandable sections in that dialog.

The physical window and door assemblies expose their existing mesh roots for picking. Their nearly transparent glass receives clicks, including after the sash tilts and the door panes slide. Visible-object checks, opaque occlusion and drag rejection still apply. The empty open doorway has no added invisible interaction plane. Door-frame access works from the balcony, and the parked panes remain selectable from inside.

The existing open/tilt/closed window motion, closed/half/open sliding-door modes, obstruction pause/resume, colliders, audio admission, sound selection/uploads and appearance persistence remain connected to the same controls. Opening the dialog synchronizes the selectors without changing the fixtures. Movement keys are cleared while the modal is open; Escape and the close button restore canvas focus. Expanded content scrolls within the dialog on small screens.

Validation:

- Production TypeScript/Vite build passed.
- `node scripts/north-city-windows-menu-check.mjs`: all 41 checks passed, with zero browser/WebGL errors. Covers physical glass clicks, tilted window and moved panes, both sides of the door, all opening modes, obstruction safety, opaque occlusion, drag rejection, modal focus/movement, appearance/audio values and persistence, phone layouts/taps, and weather-station/TV/remote/radio/bathtub picking regressions.
- Inspected actual-room desktop and phone captures, including primary controls, expanded appearance/audio, window and door targets, the outside door frame, and the final window menu. Primary controls fit at 1440 × 1000 and 390 × 844. Expanded settings remain readable and scroll within the bounded panel.
- The original installed develop-web-game action client passed. Its reviewed room screenshot and text state report `ready=true`, a closed window dialog, the closed window and the fully open balcony door, with no error artifact.
- Script syntax and diff whitespace checks passed.

Evidence: `output/north-city-windows-menu/results.json`, desktop/phone captures in the same directory, and the installed client's `client/shot-0.png` and `client/state-0.json`. Test browsers were closed; the existing development server and unrelated local changes were preserved. No outstanding work for this request.
