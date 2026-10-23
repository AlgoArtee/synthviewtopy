# Bath shelves and shower — 2026-10-16

Replaced the north-wall framed pastel display, plant and display shelf with three shallow pearl trays above the tub. The trays hold shampoo, conditioner, body wash, hair cream, peeling cream, face cleanser, bath cleaner, hand soap and a sponge. Bottles and jars have readable labels, individual caps or pumps, and matte pastel finishes. Trays include wall rails, brackets and retaining edges.

The adjacent chrome assembly has a rainfall head, wall-mounted hand shower, hose, riser and diverter connected to the existing bathtub mixer. Clicking the tub or shower opens **Bath & shower**. **Fill tub**, **Rain shower** and **Hand shower** select mutually exclusive outlets. **Stop** holds the level; **Drain tub** shuts off the outlet and empties the basin. All outlets stop below the rim when full. Water color persists, while reload starts empty with every outlet off. Reduced motion freezes spray and ripple animation without disabling controls.

The Room guide includes **Bath shelves & shower**, positioned within the clear bathroom entrance. The vanity mirror, toilet, white towel and existing room lighting remain.

Implementation: `osCityBathShelves.ts`, `osCityShower.ts`, `osCityBath.ts`, `osCityBathControls.ts`, `osCityApartment.ts` and the bath action styles in `northCity.css`.

Validation:

- TypeScript and Vite production build passed.
- Extended existing bathroom browser suite: 42 checks passed, no browser errors. Includes actual shower picking, both outlet modes, water accumulation, source switching, stopping/draining, both full endpoints, reduced-motion spray bounds, phone layout, reload, colors, storage failure and previous fixture interactions.
- Functional evidence: `output/north-city-shower/initial/results.json` and captures in the same directory.
- Final scene captures: `output/north-city-shower/review-1/01-bath-wall.png` through `07-night-bathroom.png`, with zero capture errors.
- Independent visual review accepted at **8.1/10 in round 1**. See `shower-review-1-2026-10-16.md` for evidence and optional refinements.
- Original installed web-game client passed with `ready=true`, no error artifacts and an inspected screenshot in `output/north-city-shower/client/`. Final diff whitespace check passed.

The spray is a lightweight visual effect with bounded tub filling, not a fluid simulation. The hand shower remains mounted; it can run separately but cannot be picked up. Optional review notes concern the handheld spray/stem overlap in projection, rigid hose detail, subtle impact ripples and small jar labels.
