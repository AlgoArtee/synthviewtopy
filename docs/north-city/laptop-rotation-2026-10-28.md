# Per-location laptop rotation — 2026-10-28

The laptop menu now includes a 0–359° facing-direction slider with a compass readout, keyboard arrows/Home/End, native touch operation and a Reset direction button. A note explains what turns at the selected location.

On the five bed placements, the laptop, tilting deck and portable table turn together around the table centre. Each of the four feet is resampled against the actual duvet surface and the active collider is updated. On the two apartment desk placements and the balcony table, only the laptop turns around its own centre; the bed table remains hidden and the supporting furniture stays fixed. The cord-supported glass panel moves with the computer.

Each of the eight locations retains its own heading in the existing saved laptop settings. Older saved preferences preserve the original location headings. Reset restores only the current location's original angle. Invalid values are rejected, and occupied rotations restore the previous pose without saving the blocked direction. Rotation is immediate, including with reduced motion enabled.

## Verification

The focused 28-check run passes, including 192 actual-room rotation poses (24 headings at each of eight locations), physical facing directions, correct laptop parenting, duvet/tabletop contact, fixed balcony furniture, keyboard/touch controls, separate saved headings across reload, current-only reset, occupied/invalid rejection, phone fit, exact resource disposal and no browser/WebGL errors. Screenshots were inspected at desktop and phone sizes. Evidence: `output/north-city-laptop-rotation/focused/`.

The regression exposed a touch click-through: opening the modal on pointerup could retarget that same gesture's following click to View laptop. The laptop menu now consumes only that activation click, cancels its guard on a new pointerdown, and clears its listeners on disposal. A focused actual touch diagnostic confirms the menu remains open; deliberate control taps continue through the normal path.

Final full regression passes all **78 checks**, including 192 rotation poses and all original placement, lid, phone, persistence, collision and resource checks. No browser/WebGL errors occur. The production build passes with the existing bundle-size advisory. Cleanup disposes exactly once: 166 geometries, 33 materials, ten textures, three instance buffers and all owned colliders.

Screenshot inspection caught View laptop following the rotated workspace outside the balcony. Its camera position now uses the location's original interior viewing point, while its target tracks the rotated workspace. All 192 poses also verify an interior viewing point. Final rotated bed assembly, balcony model, desktop menus and phone menu are inspected under `output/north-city-laptop-rotation/final/`.

The final installed game client passes; its inspected screenshot/state under `output/north-city-laptop-rotation/client/` show ready=true, environmentPending=false, original default headings and the restored reinforced-cord metadata with no error artifact. Test browsers are closed. Previous user work is preserved; no outstanding requested work or commit/push remains.
