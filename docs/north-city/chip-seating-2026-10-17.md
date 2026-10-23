# Residents seated on the surrounding chips

Eight existing Plaza residents now sit in pairs along the apartment-facing edges of the four smaller processor chips. The main hologram chip stays clear. Each seated resident keeps their identity and has bent legs, feet on paving, relaxed hand placement and independently timed head/upper-body movements. The one seated umbrella holder responds to rain.

The seats use the existing outer casing ledges at district Y=-13.56, with hips/thighs supported on the 0.44 m casing top. Knees extend beyond the glowing contacts before the calves descend. No chairs or additional people were added, and the same seven instance batches render the crowd. Counts: 83 standing Plaza residents, eight seated, 15 standing park visitors and 48 walkers across Plaza/park. Mall population is unchanged.

Validation:

- Production build passes, with only the existing large-chunk advisory.
- Eight focused checks in `scripts/north-city-chip-seating-check.mjs` pass, including raycast support against actual chip casing geometry, a minute of poses, seated contact, feet, weather and reduced-motion behavior.
- Maximum thigh/support gap: 0.051 mm. Shoe matrices remain fixed, with sole rounding error below 0.001 mm. Minimum calf/shoe clearance beyond the casing face is 0.342 m, clearing contacts that project 0.3315 m.
- All eight animate in the native scene without sliding feet. Population is unchanged. No browser or WebGL errors.
- Inspected the actual balcony and chip close-ups. The first pass revealed legs touching contact pins; moved knees/calves forward and strengthened the geometry check before repeating validation.
- Installed game client confirms ready=true and the expected population; screenshot/state inspected with no error artifact. Diff whitespace check passes.

Evidence: `output/north-city-chip-seating/final/` and installed client output in `output/north-city-chip-seating/client/`.
