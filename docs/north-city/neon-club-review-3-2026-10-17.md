# Neon Loop Club visual review — round 3

Date: 2026-10-17  
Reviewer: independent visual review agent  
Required by: `src/apartments/AGENTS.md`  
Formal round: **3 of 3 — final allowed graded round for this club scene**  
Previous scores: round 1 **8.2 / 10**; round 2 **8.4 / 10**, both accepted  
Current overall score: **8.5 / 10**  
Acceptance threshold: **8 / 10**  
Result: **Accepted for the requested stair lighting, optional terrace dancers, upward projection, and their menu presentation.**

## Scope and evidence

This final round evaluates the user's additions: lights/neon along the stairs, a menu option for dancing people on the stair terraces, and light projection upward as well as across the plaza. It also checks that these additions preserve the connected stair structure accepted in round 2 and the established minimalist comic-book noir appearance in 3D.

Actual running-scene captures inspected:

- `F:/001_YouTopy/SynthViewTopy/output/north-city-club-party/final/stair-lights-evening.png`
- `F:/001_YouTopy/SynthViewTopy/output/north-city-club-party/final/dancers-close-night.png`
- `F:/001_YouTopy/SynthViewTopy/output/north-city-club-party/final/balcony-upward-beams.png`
- `F:/001_YouTopy/SynthViewTopy/output/north-city-club-party/final/club-party-night.png`
- `F:/001_YouTopy/SynthViewTopy/output/north-city-club-party/final/club-party-panel-desktop.png`
- `F:/001_YouTopy/SynthViewTopy/output/north-city-club-party/final/club-party-panel-mobile.png`

Comparison evidence:

- Original user reference: `C:/Users/Admin/AppData/Local/Temp/codex-clipboard-9390ae63-5e42-402b-bf31-2853f31d5fa5.png`
- Accepted round-2 record: `F:/001_YouTopy/SynthViewTopy/docs/north-city/neon-club-review-2-2026-10-17.md`
- Previously inspected round-2 actual scene captures under `F:/001_YouTopy/SynthViewTopy/output/north-city-club-stairs/final/`, particularly `stairs-day.png`, `terrace-close.png`, `club-day.png`, `stairs-night.png`, and `balcony-night.png`.

No new scene was launched and no product code was edited for this review. The score is based on actual captured appearance. Static images establish poses and visible placement; they cannot independently prove continuous animation, sweeping motion, default toggle values, evening/night gating, reduced-motion behavior, or runtime collision margins. Those remain separate functional checks.

## Findings

### Stair lighting and retained structure

The new lighting visibly traces the route through the stair tower. Illuminated step noses separate individual treads; colored handrails lead into the turn landings; brighter terrace-edge strips distinguish the level gathering decks. The cyan evening treatment and pink night treatment retain sufficient contrast against the black railings to make the structure easier to follow than the darker round-2 night view.

The lights follow the existing steelwork rather than obscuring its shape. The stair flights still meet their turn decks, the exposed edges remain guarded, and the solid service facade and terrace doors remain visible behind the assembly. The larger platforms continue to read as usable open terraces. The broad front view keeps the main sign and entrance readable; the known partial sign overlap in the close oblique stair camera remains a minor composition tradeoff.

Three white wall lamps now establish pools of light near the terrace doors. The close night image shows their useful effect on the etched masonry and dancers. This addresses round 2's optional concern about upper-terrace darkness while retaining the dark steel silhouette.

### Terrace people and visual grounding

The evening overview shows six figures arranged as two people per principal terrace. Their bent elbows, raised arms, and differing poses read as dancing rather than a row of identical standing silhouettes. The close night view makes the articulated limbs clear. The visible feet meet the terrace surface, the bodies remain upright, and the people fit inside the guarded platforms. There is no obvious floating figure, limb crossing a railing, or body lodged in a stair gate in these captures.

The figures occupy the wall-side gathering area, leaving the stair arrival and turn route visually identifiable. Two people on each large terrace leave plausible free space around them. The broad front image naturally hides portions of some figures behind the dense black railings, while the evening overview and close image establish that they are there and visibly separate.

These are intentionally simple low-poly people with featureless faces and angular joints. At close range they resemble articulated stylized figures, not realistic humans. Their level of detail is consistent with the existing plaza population and the graphic scene. More detailed characters are not required for acceptance of this requested style.

### Upward projection

Colored roof-originating light cones visibly rise above the club into the skyline, in addition to the colored plaza projection below. `club-party-night.png` establishes the roof sources in context with the illuminated sign, stair tower, and ground pools; `balcony-upward-beams.png` gives the clearest view of their upward direction and long reach. The upward beams do not look like downward plaza beams accidentally pointing through the building.

The graphic cones have relatively hard edges, and some overlap in the balcony view. This is the same geometric light language as the existing plaza fans, so it is coherent with the comic-book presentation. Slightly softer outer edges could make the beams feel more atmospheric, but the requested upward projection is already unmistakable.

### Menu readability on desktop and mobile

Both panels clearly separate the music choices, stair-terrace option, and disco-light control. The dancing checkbox explicitly says "Dancing people on the stair terraces," with a short explanation that six people dance while steps and turns stay clear. The combined projection checkbox explicitly includes both the plaza and upward direction, and its intensity slider remains labeled with a visible percentage. The dancing option therefore reads as independent of the light-projection option.

The desktop panel is readable and retains the established charcoal/plum and pink styling. On mobile, the title, close button, music choices, playback control, volume, dancing toggle, projection toggle, and light intensity all fit horizontally without clipped labels. The footer is below the visible mobile capture, but the core controls are visible. The background settings panel in the desktop screenshot is blurred; it adds some visual busyness behind the modal without preventing use of the foreground controls.

The native file chooser continues to use German browser text inside the otherwise English panel. As noted in round 1, this is a small visual consistency limitation rather than a usability blocker.

### Coherent comic-noir presentation

The dark masonry, black steel, ink-like white edges, hatched windows, oversized circular sign, and outlined doorway preserve the original reference's core visual anchors. The extra colored lines and roof beams make the club more active at evening/night, as requested, while its main facade remains legible and three-dimensional. The lighting is decorative and graphic rather than photorealistic, which fits the stated style target.

## Changes demonstrated since round 2

- Added clearly visible neon/lighting to stair handrails, step noses, and terrace rims.
- Added wall lighting that reveals people and masonry on each principal terrace.
- Populated the principal terraces with six visibly separate dancing-pose people, two per terrace.
- Added a distinct menu checkbox for those people.
- Added visible roof-to-sky projection alongside the existing plaza light effect.
- Updated the projection label and panel copy to describe both the square and skyline.
- Retained the accepted connected stairs, guarded terraces, supports, and continuous facade.

The implementation agent reports separate focused checks for native animation, supported feet, constant bone lengths, clearance margins, the independent dancer toggle, upward mesh direction, zero light intensity, mobile panel operation, evening/night gating, and reduced-motion handling. These are reported runtime results and are not being counted as independent screenshot findings or used as a substitute for this visual grade.

## Remaining limitations and optional refinements

- The people remain simple, featureless low-poly figures, with angular poses most apparent in close views. This is consistent with the surrounding stylized population.
- Beam cones retain hard, graphic outer edges. A modest softening could improve atmosphere while preserving the geometric effect.
- The close oblique stair view still partially overlaps the sign with a forward landing; the broad club view remains clear.
- Some terrace occupants are partly concealed by railings from the broad front camera. The supplied close and oblique views establish their readable placement.

## Final graded result

No rejection-level visual defect is present in the supplied captures. The requested stair neon, optional terrace crowd, upward light projection, and menu controls are visibly complete and preserve the accepted structure and style. **Round 3 passes at 8.5 / 10.**

This is the final allowed graded review for this club scene. The remaining observations are documented above; no additional formal graded round is initiated or required by this accepted result.
