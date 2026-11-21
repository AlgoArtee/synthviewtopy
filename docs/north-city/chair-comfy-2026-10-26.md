# Woven chair cushions, comfort pillows and suspension panels

The chair upholstery now has a subtle visible 1.5 mm interlaced weave with registered albedo, thread relief and roughness. All cushions use metre-based UVs. Fitted seam welts and two rows of individually spaced lockstitches replace the old continuous purple outlines on the seat, backrest, headrest, arm pads and footrest. Rounded-face sampling keeps the seams close to the cushion surfaces, and the backrest border clears the identity badge.

Small oatmeal neck and lavender waist pillows sit in front of the existing structural supports. Their closed cloth shells have plump fronts, compressed backs, pinched corners, shallow tucks, cotton edge binding and stitched borders. Compressing the backs removes the floating appearance seen in the first profile capture. They follow the headrest and lumbar adjustment groups. The neck pillow has a visible retention band; both remain behind the seated user's view.

Both outer armrest supports carry chamfered futuristic panels with layered glass, titanium bezels, etched circuit routes, vents, recessed fasteners, identity plaques and small RGB indicators. The panels follow the telescoping post height independently of the sliding/rotating arm pads. Their lights share the chair's rainbow/fixed/off controls. They participate in the existing chair picking and actual desk-clearance checks; no extra real-time lights were added.

Validation:

- Production build passes; no new browser, WebGL or client errors.
- All 26 chair interaction/resource checks and 24 seated-mode checks pass, including lighting, saved settings, support motion, touch/keyboard interaction, seated camera attachment and safe standing.
- All 64 workstation poses remain clear: four unsafe requests pause, with desk/player pause-and-resume, rocking/lock and 2 mm caster-floor clearance passing.
- The finite default model has 89 mesh draws and about 203,840 triangles. Exactly-once disposal covers 89 geometries, 15 materials, 4 shared textures, 3 instance buffers and the owned colliders.
- Actual running-room full/detail/profile/reclined, woven-stitching, suspension-panel and seated captures were inspected. The installed game client reports ready, environment loaded, a safe unseated start and the new features in text state.

Evidence: `output/north-city-chair-comfy/final/`, `seating/`, `client-final/` and the shared `output/north-city-gaming-chair/preflight/`. One menu-check run was interrupted by a development live reload during a text-state edit; the clean final run passes all 26 checks. Its diagnostic screenshot is retained under `diagnostic-live-reload/`. All test browsers closed. This is a targeted prop-detail follow-up, with no new formal apartment grading round.
