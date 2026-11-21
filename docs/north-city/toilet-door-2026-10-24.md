# Clickable toilet privacy door

The bathroom entrance now has a working sliding privacy door in place of the decorative parked leaf. It starts closed. Click or tap the pearl panel, its recessed pull, the frame or either touch plate to toggle it directly from either side. A **Toilet door · click to open or close** guide viewpoint shows the full entrance; the existing bathroom viewpoint starts inside, clear of the closed leaf.

The leaf has satin metal details, genuine recessed finger grips, two-sided WC badges and pink/cyan door-status strips. It retracts into a 70 mm wall pocket between two plaster skins. Actual mesh bounds retain approximately 11 mm clearance from each pocket face, including the flush pull surrounds. The opening is approximately 0.964 m wide when the leaf is parked.

A moving collider follows the actual panel and edge pull. The closed door blocks passage in both directions; the open door permits access to the existing WC and bath. Swept movement checks pause the panel before it overlaps the player and resume when the doorway clears. Toggling mid-slide reverses the target without changing the current position. Live reduced motion moves to the endpoint immediately while retaining obstruction safety. Shadow maps refresh during movement.

Validation:

- `npm run build`: TypeScript and Vite passed after the final guide-camera adjustment.
- `node scripts/north-city-toilet-door-check.mjs`: all 31 actual-room checks passed, with zero browser/WebGL errors. Covers panel and two-sided plate clicks, phone taps, actual mesh/pocket/collider clearance, drag and opaque-occlusion rejection, walking through or being blocked from both directions, occupied-doorway pause/resume, continuous reversal, live reduced motion and safety, the existing smart WC and bath, and window/weather/TV remote/radio picking regressions.
- Inspected closed/open desktop and phone captures, inside pull detail, the full bathroom and existing WC. The full door/frame fits the dedicated viewpoint at 1440 × 1000 and 390 × 844. The pocket slide clears the bathroom fixtures.
- The original installed develop-web-game action client passed. Its reviewed room canvas and state report `ready=true`, the closed privacy door with zero aperture, no transition/obstruction, and the existing smart WC intact. No error artifact was produced.
- Script syntax and changed-file whitespace checks passed.

Evidence: `output/north-city-toilet-door/results.json`, `closed-outside.png`, `open-outside.png`, `phone-closed.png`, `phone-open.png`, `toilet-access.png` and `client/`. Test browsers were closed and the existing development server remains running. No outstanding work for this request.
