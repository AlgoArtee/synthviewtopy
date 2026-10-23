# Neon Loop Club — stair lighting, optional dancing people and upward projection

User request: add lights and neon lines along the stairs, an option for dancing humans in the menu, and upward projection as well as plaza projection.

## Added behavior

- Neon traces on every handrail, all 72 step noses and the exposed terrace/turning-deck rims. Two complementary colors cycle with the club's existing clock. Three modeled wall lamps and actual point lights illuminate the terraces and people. Stair lighting is automatic during evening/night and off during morning/day.
- A **Dancing people on the stair terraces** checkbox in the club menu adds six people, two on each main terrace. It is off by default, persists independently of projection, and follows the club's evening/night availability. Dancers occupy the free dancing pockets, keeping the steps, turn decks, gates and doors clear. Switching to day hides them and freezes their animation; evening restores the selected crowd.
- Articulated low-poly figures use five instanced batches, independently phased torso/head/arm motion, jointed knees and elbows, varied clothes/hair/skin, and planted shoes. Pace follows the selected built-in track's 96/120/80 BPM; personal files use the default dance pace. Reduced motion preserves a still pose. No sound starts when dancers are enabled or restored.
- Three modeled roof projectors add real upward spotlights and visible tapered beams. They sweep into the skyline alongside the existing three downward/plaza lights. The existing checkbox now says **Project light across the plaza and upward**; the shared 0–100% slider controls both directions. Zero, projection off, and morning/day extinguish all six projectors. Stair lamps and dancer selection stay independent of projection.
- The added upward effects remain transparent to scene selection. The desktop/mobile dialog retains native keyboard input, accessible labels, vertical scrolling, focus restoration and independent saved preferences.

## Validation

- TypeScript/Vite production build passes with the existing large-bundle notices.
- All **18** new feature checks in `scripts/north-city-club-party-check.mjs` pass without browser/WebGL errors. They cover opt-in defaults; actual stair emission/lamps; native keyboard toggle and native pose changes; independent dancer/projection controls; upward light targets and actual beam mesh endpoints; zero intensity; day/evening gating; reduced motion; persistence without autoplay; mobile fit; hidden animation freeze; and exact-once resource disposal.
- Thirty seconds of pose sampling checks every actual instance vertex. Minimum rail clearance: 12.3 cm; gate clearance: 8.3 cm; gap between paired silhouettes: 10.3 cm. All shoes remain fixed; their maximum support gap is the existing 12 mm deck paint-strip relief. Maximum fixed-length limb error is below 0.00002 mm.
- Original installed web-game client completes with `ready=true`, six optional dancers absent by default, three upward projectors and no error artifact. Its saved screenshot/text state were inspected in `output/north-city-club-party/installed-client/`.
- All nine existing stair geometry checks and all 26 club interaction checks pass after the additions. Their evidence remains separate under `output/north-city-club-party/stair-regression/` and `output/north-city-club-party/club-regression/`. Total: **53 passing browser checks**, zero browser/WebGL errors.
- Actual scene evidence inspected in `output/north-city-club-party/final/`: evening stair overview; close dancers at night; complete club; upward beams from the actual balcony; desktop and mobile controls.
- Independent formal visual review **round 3 of 3: 8.5/10, accepted**. See [final review](neon-club-review-3-2026-10-17.md). The stair lighting, people, upward beams and both menu layouts are visually complete and consistent with the established comic-noir direction. No further graded round was run.

The figures remain deliberately simple and the beam volumes graphic rather than a volumetric fog simulation. Existing exterior navigation is unchanged. No outstanding product work; edits remain local and uncommitted.
