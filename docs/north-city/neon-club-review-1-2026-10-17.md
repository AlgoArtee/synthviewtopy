# Neon Loop Club visual review — round 1

Date: 2026-10-17  
Reviewer: independent visual review agent  
Required by: `src/apartments/AGENTS.md`  
Formal round: **1 of a maximum of 3**  
Overall score: **8.2 / 10**  
Acceptance threshold: **8 / 10**  
Result: **Accepted for stylized exterior visual quality**, with optional refinements below. The transient balcony-capture limitation was resolved within this same review round.

## Scope and evidence

This review inspected screenshots of the actual running scene supplied by the implementation agent. The requested target is a slightly larger, minimalist neo-noir club with a comic-book appearance in 3D, rather than photorealism. No code was edited and no other scene was launched for this review.

Reference inspected:

- `C:/Users/Admin/AppData/Local/Temp/codex-clipboard-9390ae63-5e42-402b-bf31-2853f31d5fa5.png`

Running-scene screenshots inspected:

- `F:/001_YouTopy/SynthViewTopy/output/north-city-neon-club/final/club-day.png`
- `F:/001_YouTopy/SynthViewTopy/output/north-city-neon-club/final/club-night.png`
- `F:/001_YouTopy/SynthViewTopy/output/north-city-neon-club/final/club-disco-78.png`
- `F:/001_YouTopy/SynthViewTopy/output/north-city-neon-club/final/balcony-club-night.png`
- `F:/001_YouTopy/SynthViewTopy/output/north-city-neon-club/final/club-panel-desktop.png`
- `F:/001_YouTopy/SynthViewTopy/output/north-city-neon-club/final/club-panel-mobile.png`

These are the current versions with saturated pink night neon and legible etched masonry. The corrected balcony, connected doorway neon, and final noir/pink panel styling were also inspected in a follow-up within this same round. The static screenshots support visual grading, but cannot prove animation timing, clicking, playback, persistence, or time-of-day restrictions. The implementation agent handles those interactions separately and reported that all 22 runtime checks passed, including an actual balcony sign click; that runtime result is not an independent finding of this visual review.

## Findings

### Form and dimensional coherence

The club reads as a substantial three-level masonry building among the plaza towers. Its visible side wall, roof ledges, projecting window sills, entry steps, and external fire escape establish depth clearly. The enlarged round sign remains integrated into the facade between two window columns. The tall double doors and entry canopy give it the intended theatrical venue scale. No obvious detached geometry, floating step, facade intersection, or obstructed entrance is visible in the inspected exterior views.

The enlarged club has a strong visual presence in the close exterior framing. In the corrected high balcony view it also remains a distinct, coherent building in the plaza, with the three-line sign still identifiable among the larger towers. A before image was not included in this review, so a numerical size increase is not independently established by these screenshots.

### Reference-inspired appearance and readability

The implementation retains the reference's central visual anchors: a large circular three-line sign, pink outlined doorway, dark brick facade, stark pale ledges, hatched glazing, small entrance posters, and a fire escape on the right. The controlled palette and simplified forms fit the user's requested minimalist interpretation. The architecture remains recognizably three-dimensional rather than looking like a single pasted image.

In daylight, the masonry and diagonal ink-like window marks are especially legible. At night, the bright pink sign and doorway are easy to locate, and enough brick and trim remain visible to preserve the building silhouette and facade structure. Lettering is readable from the exterior camera. The sign's filled lettering and clean black backing are more graphic and simplified than the reference's individually outlined tube letters, but are compatible with the requested minimalist treatment.

### Night colors and projected light

The night screenshot gives the sign and doorway a consistent saturated pink accent against the restrained dark city. The disco screenshot shows a different warm yellow sign/door color, colored triangular light fans, and broad yellow/green pools across the plaza. The final doorway has a visibly connected horizontal neon top in front of the canopy, completing its outline cleanly. The ground pools make the projection feature visually apparent while keeping the building recognizable. The two frames show distinct palette states; continuous looping is covered by the separate interaction checks.

The light fans are deliberately geometric, which suits the comic-book direction. They are slightly sheet-like where they cross the facade and plaza; softer edges would improve their sense of light traveling through air. This is an optional visual refinement, not a rejection-level defect for the chosen stylization.

### Desktop and mobile panel

Both panels have readable headings, clear music choices, visible selection states, a prominent Play control, separate volume and light sliders, and an explicit plaza-light checkbox. The final dark charcoal/plum backgrounds, pink borders, and pink slider accents connect the panel more closely to the club's noir/neon palette. The disabled light slider in the desktop view makes the off state understandable. The mobile screenshot keeps all controls inside the viewport without horizontal clipping, including the footer and close button. The full-width track choices and well-spaced controls provide a usable visual layout.

The native file chooser uses the browser's German localization inside otherwise English UI. This is visually less cohesive than the styled controls but remains understandable. It does not prevent use.

## Capture correction within round 1

The initial `balcony-club-night.png` showed a white bedroom and skyline with no club visible. The implementation agent identified a development hot reload resetting the room during capture and replaced it. The corrected final screenshot has now been visually inspected: it shows the plaza from a high balcony, with the complete club facade, readable neon sign, illuminated doorway, and colored light pools visible below. The capture limitation is resolved. This follow-up remains part of round 1 and does not create another graded review; the accepted **8.2 / 10** score is unchanged.

## Remaining optional refinements

- Soften the visible edges of the projected light fans slightly so they read more naturally as light while retaining the graphic geometry.
- Consider a small amount of subdued pink pavement sheen near the entrance. The current plaza is flatter and less reflective than the reference, although the user's minimalist direction does not require its detailed wet-ink reflections.

## Fixes required before acceptance

None for the inspected stylized exterior and panel visuals. The balcony capture was corrected, the doorway neon top was made visible, and the final panel styling was inspected within this same review round. No further formal graded review is required by this result. Functional verification remains documented separately from this visual assessment.
