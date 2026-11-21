# Binary and hexadecimal reading pillows

Added a smaller 98 × 78 cm pale lavender cotton pillow in front of the existing 154 × 128 cm binary reading pillow. Its muted print uses uppercase hexadecimal byte pairs (0–9, A–F), with the same smooth cotton weave and down filling as the larger pillow.

Both closed cushion shells now have a rounded lower roll and an elevated sewn perimeter. The underside follows the actual duvet triangles while the upper body retains its relaxed form. This replaces the previous flattened lower seam and whole-body blanket-height distortion. Each pillow still uses two mesh draws. The wall-table owner disposes the added geometries, materials and textures through its existing resource traversal; the room text snapshot includes `hexPillow`.

Actual-room geometry verification in `output/north-city-reading-pillows/results.json`:

- Both bodies have closed manifold geometry, positive filled volume and finite vertices.
- Both undersides rest 4 mm above the real duvet, with 378 / 431 contact vertices within 2 cm of the support.
- No sampled cushion vertices penetrate the other pillow. Closest separation is 9 mm.
- The complete lower seams stay above the duvet. The central bottom seam has visible rounded fill below it.
- No browser or WebGL errors.

Inspected actual running-room front, side, low-contact and full-nook captures under `output/north-city-reading-pillows/`. This is a focused prop adjustment to the existing apartment, so the new/substantially changed apartment grading requirement does not apply.

Production build, all 42 existing wall-table interaction checks and the installed game client pass. The final client screenshot and text state were inspected: `ready=true`, `environmentPending=false`, both patterns present and no error artifact. The regression also covers all three table modes, tea service, collision, keyboard/touch controls, reduced motion and saved reloads. All test browsers closed after verification.
