# Neon Loop Club — synchronized neon, relaxed guests and rooftop lounge

Follow-up: [continuous exterior stair access now joins the roof through a guarded landing](neon-club-roof-access-2026-10-18.md).

User request: match changing stair neon to the front sign, brighten dancing terraces, slow the dancers, add people who stand and relax on the landings, and add substantial roof lighting/neon and rooftop dancers.

## Changes

- All stair handrail/tread lines, terrace rims and roof traces copy the front sign's exact color on every update. Removed the previous cyan and pink hue offsets. The sign, door, stairs and roof now cycle together.
- Terrace point lamps increased from 18 to 26, with a slightly brighter luminous fixture face. Three additional point lamps illuminate the rooftop court. Their housings hang from the middle portal using real support rods.
- Dance clock runs at **0.35×** the previous speed. Added three relaxed guests, one per main terrace, with upright knees, low resting arms, tiny weight shifts and slow glances. Their standing clock is independent of the music tempo.
- The existing people checkbox now controls **six terrace dancers, three relaxed landing guests and six rooftop dancers**. Off remains the default; saved selection, evening/night gating, reduced motion and no autoplay are retained. All 15 share the existing five instanced batches.
- Added a raised 12.2 × 5.05 m rooftop dance court with neon borders and floor divisions; double roof perimeter traces; four guarded edges with two neon rows; three open neon portal frames; outlines on rooftop equipment and a roof-access stair-head building with a lit door. Upper-floor access is represented by the existing building door and new roof headhouse; exterior player navigation is unchanged.
- Six rooftop dancers occupy two roomy rows clear of equipment, guards and portal posts. Existing upward projectors remain unobstructed at the forward roof edge and retain the existing combined plaza/sky control.
- Added **Balcony · Neon Loop rooftop lounge** to the Room guide. The people menu describes the terrace/relaxed/rooftop counts and retains vertical mobile scrolling.

## Validation and evidence

- TypeScript/Vite production build passes, with existing large-bundle notices.
- `scripts/north-city-club-roof-check.mjs`: 15 focused checks covering exact changing color equality, actual emission colors, brighter lamps, population breakdown, slower deterministic tempo, relaxed low-arm movement, every guest's actual geometry support, all-pose clearances, real rooftop guards/neon, native rooftop guide, mobile menu, reduced motion and time-of-day transitions.
- Thirty seconds of vertex-level poses checks all 15 people. Minimum rooftop stage-edge clearance is about 0.70 m; equipment clearance about 1.90 m; main-terrace edge clearance about 0.12 m; stair-route clearance about 0.08 m; paired silhouette separation about 0.10 m. Planted shoes stay within the existing 12 mm deck-strip relief. Five seconds at the original 96 BPM advances the animation phase by 2.8 instead of the prior 8.
- The updated 18 party checks retain music-independent crowd/projection controls, actual upward mesh/light direction, visibility/reduced-motion freeze, persistence, mobile fit, fixed-length joints and exact-once resource cleanup. Existing nine stair and 26 club/audio checks cover the unchanged routes, architecture and interaction behavior.
- Actual scene captures: `output/north-city-club-roof/final/roof-party-night.png`, `club-and-roof-night.png`, `calmer-terrace-night.png`, `relaxed-landing-night.png`, `balcony-roof-night.png`, `roof-day.png` and `roof-crowd-menu-mobile.png`. The initial close idle camera was obscured by a landing beam; it was replaced with an unobstructed side view.
- Original installed web-game client: `output/north-city-club-roof/installed-client/`. Snapshot includes all 15 selectable guests, the roof layout and no error artifact; actual screenshot/text state inspected.
- Final build and all **68 checks pass**: 15 roof/crowd checks, 18 party regressions, nine stair regressions and 26 club/audio regressions, with no browser/WebGL errors. The final installed-client run exits successfully with `ready=true`, 15 selectable guests and no error artifact.

The club scene already used all three formal graded review rounds in earlier requests. This follow-up does not add a fourth scored round or claim the earlier score for the new roof. The [ungraded visual follow-up](neon-club-roof-visual-notes-2026-10-18.md) inspected the final rendered evidence and identified no further concrete visual correction.

Figures retain the established simple comic-game styling. Roof access is architectural rather than a new player route. Changes remain local and uncommitted.
