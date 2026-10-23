# Neon Loop Club visual review — round 2

Date: 2026-10-17  
Reviewer: independent visual review agent  
Required by: `src/apartments/AGENTS.md`  
Formal round: **2 of a maximum of 3 for this club scene**  
Prior result: round 1, **8.2 / 10**, accepted for the initial noir club exterior  
Current overall score: **8.4 / 10**  
Acceptance threshold: **8 / 10**  
Result: **Accepted for the revised stair structure, terraces, and continuous building exterior.**

## Scope and evidence

This round addresses the user's correction that the old stairs appeared impossible and that the building disappeared behind them. The requested improvement is a logically connected exterior stair system, larger intermediate platforms with guardrails and room to dance, and a continuous building behind the stairs. The visual target remains the minimalist neo-noir comic-book style in 3D. The review does not assume a request for dancing characters.

The following actual running-scene images were inspected:

- `F:/001_YouTopy/SynthViewTopy/output/north-city-club-stairs/final/stairs-day.png`
- `F:/001_YouTopy/SynthViewTopy/output/north-city-club-stairs/final/terrace-close.png`
- `F:/001_YouTopy/SynthViewTopy/output/north-city-club-stairs/final/club-day.png`
- `F:/001_YouTopy/SynthViewTopy/output/north-city-club-stairs/final/balcony-day.png`
- `F:/001_YouTopy/SynthViewTopy/output/north-city-club-stairs/final/stairs-night.png`
- `F:/001_YouTopy/SynthViewTopy/output/north-city-club-stairs/final/balcony-night.png`

Comparison references inspected:

- Old issue crop: `C:/Users/Admin/AppData/Local/Temp/codex-clipboard-fbde43bc-edd8-48bf-a3a7-c8f126d790cf.png`
- Original noir reference: `C:/Users/Admin/AppData/Local/Temp/codex-clipboard-9390ae63-5e42-402b-bf31-2853f31d5fa5.png`

No product code was edited and no additional scene was launched. This score is based on the visible running-scene evidence, independently of the implementation's geometry tests.

## Findings

### Stair connections and structural logic

The new stair assembly has a readable switchback arrangement. Flights meet horizontal turn decks instead of the old crop's tightly pinched, difficult-to-follow connections. Individual treads have a consistent rhythm and the pitches look walkable rather than ladder-like. The close daylight image shows how a flight arrives at a terrace, how the next flight changes direction, and how the rails follow those routes. The open passage at the stair arrival is distinguishable from the surrounding guarded edges.

The ground-level approach, intermediate reversals, and upper service-terrace destination now form a coherent circulation system. Visible upright columns continue down to base plates in the plaza; diagonal braces and substantial deck edges give the larger landings a credible supported appearance. No obvious floating flight, stair ending in empty air, unsupported isolated landing, or visibly impossible turn remains in the supplied views.

These are visual findings, not a structural-engineering assessment or a substitute for collision and headroom checks.

### Larger terraces and free space

The principal wall-side terraces are substantially broader than the old small fire-escape shelves. Their visible open floor areas read as usable places to gather or dance, rather than being consumed entirely by the stair runs. Rails and dense vertical balusters clearly bound the exposed edges. Service doors open onto those decks, giving the platforms a purpose and a believable connection to the club.

The main terrace edges, stair arrival points, and separate outer turn decks are readable in `terrace-close.png` and `stairs-day.png`. The floor striping makes each horizontal platform distinct from its sloped neighboring flight. Furnishing or additional characters are not needed to establish the requested free dancing space.

### Continuous building behind the stairs

The facade now remains visibly solid behind the complete stair tower. Brickwork, window panels, service doors, floor trim, and the right-hand building corner continue behind the assembly from ground to the upper terrace. The close and wider daylight views make it clear that this is an exterior structure attached to a complete building, rather than stairs bordering a missing or cut-away wall. The corrected service facade resolves the user's reported disappearance problem in the inspected views.

### Noir style and overall composition

Dark steel, white ink-like edge highlights, hatched glass, and etched masonry fit the established stylized club. The visual language stays close to the reference's black fire escape against a detailed masonry facade. The new structure is necessarily more prominent than the original narrow stair because it incorporates substantial gathering terraces, but its repeated flights and platforms have a coherent rhythm.

The usual `club-day.png` camera preserves a clear three-line Neon Loop Club sign and front entrance. In the close oblique stair views, a forward turn landing overlaps part of the sign, especially the middle word. This is a minor view-dependent composition tradeoff rather than an unreadable default presentation. The facade extension and stair assembly also remain comprehensible from the high balcony in daylight.

### Night presentation

The pink sign and outlined entrance remain the focal points, while the dark stair tower retains a visible silhouette. Light picks out enough tread and railing edges in the close night shot to preserve its broad switchback structure. The plaza projections visibly extend around the tower's base and reinforce the club's night activity.

The upper stairs become quite dark and visually dense in the distant balcony night view. This is consistent with the noir palette, but a very subdued fixed edge or service light on the terrace entrances would help distant route readability without making the fire escape compete with the sign. This is an optional refinement; the daylight and close night evidence already establish the structural connections.

## Fixes demonstrated in this round

- Replaced the old difficult-to-follow stair arrangement with continuous switchback flights and intermediate turn decks.
- Enlarged the principal platforms into clear usable terraces and added guardrails along their exposed edges.
- Added visible columns, deck frames, and braces that make the larger structure read as supported.
- Continued the solid service facade behind the full stair assembly, including doors at the terrace levels.
- Preserved the club's main sign, doorway, etched masonry, and comic-book noir treatment.

The implementation agent reports six flights with twelve 0.175 m rises and 0.28 m treads each, three 21.175 square-metre main terraces at 4.2 / 8.4 / 12.6 m, intermediate turn decks, at least 4.02 m headroom, full facade backing, and nine passing focused geometry checks. These numerical results are supplied by the implementation agent and are kept separate from this visual grade; they were not independently measured during this screenshot review.

## Remaining optional refinements

- Consider very low-intensity service lighting at the upper terrace doors or landings to improve readability from the distant night balcony.
- If a close stair-focused camera becomes a normal user view, slightly adjust that camera to reduce the forward landing's overlap with the central sign. The usual club view already keeps the sign clear.

## Fixes required before visual acceptance

None. The supplied images resolve the user's concrete concerns about stair logic, platform size and guarding, and missing building structure. Round 2 passes at **8.4 / 10**. No third formal graded review is required by this result.
