# North City bathroom and Halloween update

Implemented the requested toilet redesign, interactive bathwater, and Halloween projection clearance. Changes are local in the existing apartment.

## Behavior

- The toilet has a continuous hollow ceramic bowl, separate open seat, raised hinged lid, concealed wall attachment, wash nozzle, side controls, and a dual flush plate. The seat is 0.48 m above the floor. Its silhouette and installation details were informed by the official [Duravit SensoWash Starck f reference](https://www.duravit.com/en-en/products/all-series/sensowash-starck-f/); the procedural model is an original design. The fixture controls are visual details.
- Clicking the empty tub or its water opens an accessible dialog. The apartment controls also provide **Soaking tub · water & color**. Fill, stop, drain, and reversing direction work at partial levels. Filling takes 12 seconds from empty and draining takes 10 seconds from full. The tap stops at full, with water below the overflow and rim. The surface follows the inner vessel dimensions and has gentle ripples and a visible filling stream.
- Five presets (Clear blue, Lagoon, Rose, Lavender, Amber) and a custom color picker update the water immediately. Color persists in local storage; reload starts empty with the tap off. Denied storage does not prevent live use. Reduced motion freezes surface ripples while retaining fill and drain behavior.
- Escape or Close dismisses the dialog and returns focus to the room. Walking is suppressed while the dialog is open. Dragging the scene does not trigger an object click. The panel fits a 390 × 844 viewport and has an opaque background for readability.
- The Halloween title and moon moved beside the bookshelf, and nearby bats moved above or away from the books. The title's bounds have 0.365 m lateral clearance from the shelf. Dedicated Room guide viewpoints make the tub, toilet, and relocated projection easy to inspect.

## Validation

`npm run build` passes (TypeScript and Vite). The existing large-chunk warning remains.

`scripts/north-city-bathroom-check.mjs` passes all 28 checks with zero browser errors in isolated native-GPU Edge. Coverage includes real scene clicks, gradual fill, stop/hold, automatic completion, custom and preset colors, drainage and reversal, live dialog updates at full/empty, reduced motion, drag discrimination, mobile fit, focus return, radio picking regression, finite geometry, shelf clearance, storage failure, and reload behavior.

Final test report and inspected screenshots: `output/north-city-bathroom/complete/`. Run with:

```powershell
$env:CITY_OUTPUT='output/north-city-bathroom/complete'
node --experimental-loader ./scripts/playwright-resolver.mjs scripts/north-city-bathroom-check.mjs
```

An independent reviewer inspected running-room screenshots and the manufacturer reference: **8.1/10, accepted in round 1**. See [the preserved review](bathroom-review-1-2026-10-15.md). After review, the panel background was made opaque and its full/empty notification edge case was fixed; the fixture geometry is unchanged from the accepted captures.

The original installed web-game client also checks startup and movement in native-GPU Chrome. Its captures and text state are saved in `output/north-city-bathroom/client-final/`.

## Visual limits

The ceramic uses the apartment's soft, clean shading; seat edges remain somewhat thick. Bathwater is stylized tinted water with simple surface refraction, rather than a fluid simulation. These remaining limits and the original screenshots are documented in the review.
