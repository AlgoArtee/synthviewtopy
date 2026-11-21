# Full-height folding armrest consoles

The small support plaques are replaced by full outer-side console assemblies, approximately 35 cm along each armrest. A telescoping lower cover fills the support height. During deployment it retracts first, then the hinged control surface rises through 90 degrees. Bearings, guide rails and folding support struts connect the assembly to the armrest. At full deployment the touch lens is level with the arm pad within 0.1 mm. The wings follow armrest height, slide, spacing and rotation; left and right deployment are independent and saved.

Use **Gaming chair → Consoles**, the seated **Consoles** button, or the actual 3D touch tiles. The footer on each screen folds or unfolds that side. The accessible menu mirrors the physical controls and supports keyboard/touch input:

- Left: Focus/Relax posture, massage, seat cooling, heating, footrest, rocking and full chair controls.
- Right: RGB mode, glow color, 25-minute focus timer, timer reset, desk projection brightness, radio, weather and full chair controls.

Comfort controls drive the existing articulated mechanisms and powered systems. Desk brightness cycles Bright/Dim/Off on the actual hologram/keyboard materials and persists across reload. Radio and weather shortcuts open their existing controls. The focus timer is an active-room session countdown with start/pause/reset and completion state, rather than a background alarm; reload starts a fresh inactive session. Displays reflect the current settings, timer and workspace status, using two owned canvas textures.

Deployment participates in the chair's actual desk-triangle checks and animated body colliders. Unsafe adjustments pause; pulling the chair clear resumes them. Standing checks clear floor around the deployed wings. Reduced motion applies the mechanisms directly. Physical screen picking respects opaque scenery and accepts mouse/touch input through the glass lens.

Validation:

- Production build passes.
- All 38 console checks pass: real 3D mouse/touch actions, Focus/Relax mechanisms, independent folding including the physical footer, retraction-before-rotation, coplanarity after armrest adjustments, timer start/pause/reset/completion, real screen dim/off, radio/weather shortcuts, keyboard tabs, seated/phone layout, safe standing, deployment/brightness persistence and inactive timer reload.
- All 26 existing chair interaction/resource checks and 24 seating checks pass, with no browser/WebGL errors.
- The expanded geometry sweep covers 256 requested poses across stowed, partially open and deployed consoles: zero admitted intersections, 16 unsafe requests paused, 2 mm caster-floor clearance, and desk/player pause-and-resume passing.
- Actual stowed/profile/half-open/deployed/adjusted/seated/phone captures were inspected. A local-coordinate strut orientation issue was corrected before final captures. Final phone layout keeps Adjust, Consoles and Stand up together below the dialog.
- The finite model has 103 mesh draws and about 189,008 triangles. After the display-cover correction, exactly-once disposal releases 103 geometries, 18 materials, 6 textures and 3 instance buffers, plus the owned colliders. The installed game client screenshot/state is verified ready with environment loaded, consoles present, a safe standing start and no client error artifact.

Evidence: `output/north-city-chair-consoles/{final,chair-regression,seating,client-final}/` and `output/north-city-gaming-chair/preflight/`. All test browsers closed. This is a mechanism/control follow-up to the existing chair, without a new formal apartment grading round.

Display legibility correction: lens-on/lens-hidden captures isolated doubled lettering to the display lens sharing the frame's 25 mm bulk-glass material (90% transmission, 40% alpha). It superimposed a refracted UI copy over the original. The display now has its own faint reflective cover with zero transmission, actual 1.5 mm thickness, no depth-write and no shadows. The two canvases render at 1536 × 2048 with 16× anisotropy, larger/bolder labels and the same logical layout/touch coordinates. Final oblique/reading-distance and cover-hidden captures were inspected; the ghost copy is gone. Build, all 38 console checks, exactly-once resource cleanup and installed client pass with no browser/WebGL/client errors. Evidence: `output/north-city-console-display/{diagnostic,final,interaction,client}/`.
