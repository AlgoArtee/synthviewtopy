# Floating glass lounge chair

The reference chair keeps its existing formed acrylic shell, polished rim and glass material settings. Its interior now has a fuller closed cotton seat, thicker back cushion, pale blue lumbar pillow and a small oatmeal woven throw with a hem and cotton fringe.

The chair hovers ±22 mm over a 6.8-second cycle. The matching radio and clear table move together by ±16 mm over 7.6 seconds, with a separate phase. Reduced motion stops both at their original base heights. The floor rug stays on the floor.

Click or tap either the chair's glass or upholstery, or choose **Lounge chair** in the apartment controls. The keyboard-accessible dialog offers the original rug location, reading corner, kitchen view and the sleeping-alcove edge. The selected location is saved under `north-city-lounge-chair-location-v1`. Relocation is immediate and checks registered apartment obstacles and the user's current position; occupied destinations keep the previous location selected and show a status message. The same live collider follows every move, freeing the old floor position. The menu clears movement input, and Escape or the close button returns focus to the apartment.

This is a targeted furniture/interaction follow-up, with no new apartment-wide formal scene grade. Existing work in the shared checkout is preserved.

## Per-location facing direction

The menu's **Facing direction** slider turns the complete chair immediately in 1° steps from 0–359°, with a live compass readout. North is toward -Z, east +X, south +Z and west -X in the apartment plan. Each of the four locations remembers its own direction when switching spots or reloading. **Reset direction** restores only the current location's original facing. Rotation retains the same conservative collision envelope and refreshes the chair's shadows.

Headings are saved separately under `north-city-lounge-chair-headings-v1`, preserving compatibility with the original location preference. Missing or invalid saved headings use the corresponding location's original orientation. No new apartment-wide visual grade is needed for this menu and orientation follow-up.

Rotation verification: the production build and all 40 actual-room checks pass, including keyboard Home/End/arrows, actual chair transforms at all four locations, independent per-location restoration/reload, compass readout, native touch adjustment and resetting only one spot. Inspected desktop/phone rotation menus and the rotated chair in `output/north-city-lounge-chair/rotation/`. The installed game client also passes: its screenshot/state show `ready=true`, `environmentPending=false`, valid original headings at all four locations, and no error artifact. Test browsers are closed; no outstanding requested work remains.

## Verification

- Production TypeScript/Vite build passes (existing bundle-size advisory).
- Final running-room verification: all 29 interaction checks pass without browser/WebGL errors, including walking into the relocated chair and through its former position.
- The installed game client completes three captures with `ready=true`, `environmentPending=false`, the original rug location, independently changing chair/radio heights and no error artifacts. Inspected its final screenshot and state in `output/north-city-lounge-chair/client/`.
- Inspected actual front, profile, chair/radio composition, every destination and phone menu captures in `output/north-city-lounge-chair/`.
- The rendered shell retains 3,535 vertices, 0.88 transmission, 0.44 opacity, 28 mm thickness and 1.49 IOR. All four location colliders have zero overlap with other registered apartment obstacles.
