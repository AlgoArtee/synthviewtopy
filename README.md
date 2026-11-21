# SynthViewTopy Lab Island

SynthViewTopy is an interactive Three.js spatial editor for the YouTopy Lab Island masterplan in `YT_LabIsland_Ideas1.png`. It turns the sketch into a navigable, procedural 3D island with editable research districts, six climate domes, transit rings, a coastal railway, an Alpine logistics port, a bridge, and a distant cyberpunk city. The scene can accept external meshes and export a named, Blender-ready GLB hierarchy.

## Current masterplan coverage

- 35 editable district programs covering every district/lab label in the sketch; each has a description-specific, widely spaced satellite campus, at least four themed objects, and a normalized street graph joining every building approach to the shared arterial system
- A district-scale dark-academia university with 14 configured, walk-accessible facilities; a gate and porter lodge; central and secondary courts; library, humanities, chapel, dining, science, residence, garden, canal, boathouse, and service zones; three furnished interiors; and optional discoveries
- 6 editable, fully populated biome domes at 2.15x their original dimensions: alpine, tundra, desert, savanna, temperate deciduous forest, and tropical rainforest; each has a distinct ecology set and named field laboratory
- 1 bridge connection centered between the Alpine and Tundra sectors, leading across the expanded sea to a long cyberpunk mainland skyline
- 1 industrial cold-chain port with four piers, three ships, and a direct freight road to Logistics
- 1 continuous double-track railway following the hexagonal coastline
- An exact pointy-top regular-hex island whose only district delimiters are five concentric ring roads and three continuous biome-to-biome roads, forming six radial spokes; no per-campus boundary overlays are rendered
- A cohesive road hierarchy: generic campuses use closed collectors, specialized campuses retain their authored circulation, obstacle-aware graded connectors meet adjacent ring arterials at the exact road datum, and every curb opens at its real junction
- A Design Studio catalog with 10 exterior building/landscape assets and 12 interior lab, office, furniture, and systems assets
- Procedural terrain, architecture, biome interiors, roads, landscape, labels, water, lighting, and atmosphere
- An illuminated anchor pier behind the Alpine dome, with stairs to a silver beach and a separate Synthetic Shore scene featuring MizuTopia surf and animated Cygnus X-1

The source wording is retained as `sourceLabel` where a display name was normalized. The three central labels are represented as closely grouped parts of the integrated core complex.

## Run locally

Use Node.js 20.19+ or 22.12+.

### Windows: double-click launchers

Double-click **Start SynthViewTopy.cmd** in the project folder. It installs the
locked dependencies on the first launch if needed, starts Vite in the background,
waits for the server to be ready, and opens [http://127.0.0.1:5178](http://127.0.0.1:5178).
Double-click **Stop SynthViewTopy.cmd** when finished. Closing the browser does
not stop the server. Starting again reopens the existing server. An older server
started with a loopback-only address is restarted automatically to enable LAN access.

The equivalent terminal commands on Windows are `npm start` and `npm stop`.
Use `powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/start-dev.ps1 -NoBrowser`
to start without opening a browser. Logs and the
managed process record are kept in `.runtime/` (ignored by Git). Stop checks the
process identity before terminating it. If port 5178 is occupied by a server
started separately, close that server first; the launcher will report the conflict.

### Open on another device on the same network

Start the app, then open one of the network URLs printed by the launcher or Vite
on a phone, tablet, or computer connected to the same Wi-Fi or Ethernet network.
For example, if the host PC's IPv4 address is `192.168.1.20`, open
`http://192.168.1.20:5178`. All scenes use that same address, such as
`http://192.168.1.20:5178/room.html?id=os-city-apartment`.
Production preview (`npm run preview`) uses port `5179` instead.
The app listens on all IPv4 interfaces; `127.0.0.1` still works on the host PC.
The network address may change when reconnecting, so use the current printed URL.

If Windows Firewall blocks access on a trusted **Private** network, run this
from the project folder in PowerShell **as Administrator** to allow only Node.js
on the app's two ports from the local subnet:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/enable-lan.ps1
```

The setup can be rerun safely, including after changing the Node.js install path.
Both devices must be able to communicate; guest Wi-Fi or access-point client
isolation can prevent connections. Keep the host PC awake and the server running.
Layouts and other saved browser data remain separate for each device and URL.

### Why opening index.html directly does not work

Double-clicking `index.html` opens a `file://` URL; it does not start a server.
This file is the source application shell. Its entry point is `src/main.ts`,
which imports the stylesheet, Three.js, and the rest of the app. Vite serves
these sources as browser-ready JavaScript and resolves their module and asset
URLs. Without Vite, the raw HTML can appear without styling or a working 3D scene.

All scene rendering and editing run in the browser. The local server serves and
transforms files; a separate application backend is not required for the current
features. Save data stays in the browser's storage for that URL, so use the same
`http://127.0.0.1:5178` address to keep accessing the same saved layouts.

The island menu separates automatic working saves from an explicit checkpoint:

- **Save checkpoint** replaces your protected checkpoint with the current layout and environment.
- **Restore checkpoint** restores that exact checkpoint after confirmation, even when newer autosaves exist. The restored layout also becomes the working save used on browser reload.
- **Reset to app defaults** clears working autosaves and recovery history after confirmation, then reloads the scene shipped with the app. Your checkpoint and imported files remain available.

Edits autosave automatically; the menu shows pending, saving, saved, or error status and the checkpoint date separately. Applying inspector edits, importing/exporting backups, and resetting a district do not replace the checkpoint. A checkpoint never automatically becomes the app's default scene. These saves are local to this browser and URL; export a project backup to keep a portable copy.

### Development terminal (Windows, macOS, Linux)

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:5178](http://127.0.0.1:5178), or use a printed Network URL on another device. The fixed port avoids colliding with other Vite projects that commonly use `5173`.
Keep the terminal open and press **Ctrl+C** to stop this foreground server.
Source changes reload automatically through Vite.

```bash
npm run build     # Type-check and create the production bundle in dist/
npm run preview   # Preview the production bundle locally
npm run test:streaming          # Verify balanced Explore/Walk rendering and inside-only interiors
npm run test:genomics           # Audit the five-building Genomics Labs District exterior package
npm run test:proteomics         # Audit the five-building Proteomics Labs District exterior package
npm run test:omics              # Audit the five-building Omics Labs District exterior package
npm run test:computational-biology # Audit the ten-building Computational Biology Labs District exterior package
npm run test:robotics           # Audit the ten-building Robotics Labs District exterior package
npm run test:residential-ever-hour # Audit the integrated 36-building residential and 23-building guest district
npm run test:entertainment       # Audit the 20-building Luminous Crescent entertainment district
npm run test:biochemistry       # Audit the ten-building Biochemistry Labs District exterior package
npm run test:inorganic-chemistry # Audit the fifteen-building Inorganic Chemistry Labs District exterior package
npm run test:particle-physics # Audit the fifteen-building Particle Physics Labs District exterior package
npm run test:astronomy-astrobiology # Audit the fifteen-building Astronomy / Astrobiology Labs District exterior package
npm run test:roads            # Audit all district graphs, arterial seams, obstacle clearance, curbs, and Plan HLOD roads
npm run test:district-walkability # Probe every district delimiter and current generic entrance in WALK
npm run export:unreal-bootstrap # Generate the one-way Unreal bootstrap manifest
```

Production preview uses [http://127.0.0.1:5179](http://127.0.0.1:5179) and is
stopped with Ctrl+C in its terminal. The files in `dist/` are compiled static
assets and can be hosted by a static HTTP server; they should also be opened
over HTTP rather than by double-clicking `dist/index.html`.

## Streamed browser preview and Unreal migration

The island first opens an interactive overview with district proxies, then
prepares exact geometry and GPU batches in the background. Selecting a district
prioritizes its construction. Walking, editing and saved environment controls
become available after the complete authored layout and saved assets hydrate;
save and export operations wait for that state. Full Island Detail continues to
prepare all 41 packages while the overview remains usable.

Browser integrations can await `window.labIsland.ready` before inspecting the
complete building registry or exporting. `ensurePackageReady(id)` waits for a
specific district or biome's exact geometry; GPU residency is reported separately
by `getStreamingSnapshot()`. `getLoadingSnapshot()` separates interactive and
complete readiness. Existing `onReady` callbacks retain their complete-ready
meaning; `onInteractiveReady` announces the earlier overview.

Run `npm run test:island-loading` for real-frame startup and transition measurements,
including cancellation and saved-layout reload. See
[island loading and rendering measurements](docs/island-performance-2026-10-26.md).

The browser is now explicitly a **sandbox editor and lightweight preview**.
Explore renders all 35 district and six biome exterior packages, with interiors
hidden, so the island remains a complete atmospheric 3D map. Walk keeps nearby
exteriors at full detail and replaces distant packages with atmospheric HLODs;
an authored interior is rendered only while the walker is inside its building.
Cerebrum Externum follows the same inside-only policy and is disposed as soon as
the walker leaves. The Debug panel reports resident packages and the interior
lifecycle.

Production content is owned exclusively by Unreal Editor. The browser exposes
a one-way, bootstrap-only manifest/GLB interface for the initial staged
migration; browser changes never merge back into production. The native C++
project, importer, streaming entrance component, SaveGame/interaction contract,
quality configuration, and Cerebrum vertical-slice definition are documented in
[`../YouTopiaProgrammabilis/README.md`](../YouTopiaProgrammabilis/README.md).

## Editor modes and controls

### North City and O’s City Apartment

Choose **Interiors → North City → O’s City Apartment**, or open
`/room.html?id=os-city-apartment`. The 8.55 × 8.55 m sleeping platform has a
full-wall city window, a holographic TV on the left wall and four oversized
pillows against the opposite wall. Two low pillows leave most of the window
clear. Seven smaller puffy cushions form a staggered front row opposite the TV,
with blue and magenta abstract cat line art. An oversized white down-filled duvet lies loosely gathered toward the TV,
with soft uneven folds and a hanging foot edge. The mattress and duvet fill the
alcove to its walls, including the return opposite the window; lower gathers
beneath the TV leave the complete screen clear.

The Room guide includes **Oversized cotton pillows**, **Filled white duvet** and
**Soft oversized duvet** views, plus **Blue and magenta cat cushions** and
**Full staggered cat cushion row**. Use **Space** at the bed’s
foot or the touch **Climb bed** control to climb up. The weather panel controls
clear, cloudy, rain, storm, snow and fog; **H** or the chevron beside the North City
back link collapses the panels. Room dimensions, evidence and realism reviews
are recorded in [the North City room contract](docs/north-city/room-layout.json).

The bathroom has a wall-hung smart toilet and an interactive soaking tub. Click
the tub or its water to **Fill tub**, **Stop**, **Drain tub**, or choose one of five
water colors or a custom color. The **Soaking tub · water & color** button opens
the same controls. The tap stops at full; your color is remembered, while reload
starts with an empty tub. The Room guide includes dedicated tub and toilet views.
The Halloween projection sits beside the lounge bookshelf.
[Bathroom changes and validation](docs/north-city/bathroom-water-2026-10-16.md).

Choose **Weather station → Holidays → Halloween** for apartment and balcony lanterns,
an expanded pumpkin plaza, costumed residents, and amber/violet Loop Club lighting.
**Play creepy sounds** starts the holiday wind/bell/ghost soundscape; the club's
**Play** button starts its seasonal **Haunted Loop** track in evening/night.
**None** restores everyday decorations and your previous club preferences.
[Halloween additions and validation](docs/north-city/halloween-festival-2026-10-31.md).

### Island menu and Lux Umbrarum Student Spaces

The **Island menu** starts closed. It contains the view modes, district Atlas,
scene information, environment, layers, rendering status and project tools in
one scrollable drawer. Choose a mode or district to close it, or press Escape.
Press `/` to open district search. Contextual editing tools remain available
when working in Edit mode.

Choose **Interiors → Lux Umbrarum Student Spaces** in the menu to open the student space
directory at `/apartments.html`, then **Liminette Student Room** to visit
`/liminette.html`. These pages also support direct navigation and browser
Back/Forward. The apartment loads independently from the island and includes
a library/study, lounge, sleeping area, kitchen and bathroom in a spacious
retro-futuristic dark academia interior.

Liminette's west library corner now follows the ivory reference photograph:
pale built-in bookshelves, brass television and illuminated vacuum-valve display,
a rolling ladder, a broad rounded cream sofa-bed with a huge cable-knit wool
blanket, patterned rug, globe sconces and one walnut-framed corner window.
The sofa sits about four metres from the screen. The existing writing and
astronomy desks keep their L-shaped arrangement. Editable Blender source,
generator and comparison notes are in
[the ivory library authoring folder](tools/blender/liminette-library/README.md).
Run `node scripts/liminette-library-smoke.mjs` to check loading, all viewpoints,
movement, collisions, phone layout, missing-asset recovery and resource disposal.

Drag to look, use **WASD** or **arrow keys** to walk, scroll or pinch to zoom,
and press **F** for fullscreen. Touch screens have directional walking buttons.
The **Room guide** offers viewpoints for each space and an entrance reset.
Walking respects the room walls and furniture. The room is at **Lux Umbrarum in
the Academic District**, with a continuous 3D courtyard beyond its arched
windows: college libraries, chapel, observatory, trees, city skyline and a
celestial pair. This is an authored outlook inspired by the supplied reference;
Lux Umbrarum has no exact building record in the current island masterplan.

Custom furniture meshes include tufted seating, stitched cushions, folded
bedding, carved joinery, hollow ceramics and shaped sanitaryware.
Locally stored CC0 scans supply walnut, parquet, leather, velvet, linen and
plaster. A room reflection probe, contact occlusion and cached soft shadows
ground the furnishings. No external asset service is contacted at runtime.
The 18 photographic maps total about 13 MiB; their authors, licenses and checksums
are recorded in [the asset sources](public/apartments/ASSET_SOURCES.md).

`npm run build` produces all four HTML entry pages. With the local server
running, `npm run test:apartments` checks navigation, menus, room movement,
viewpoints, window parallax and collision, material loading/failure recovery,
and responsive layouts.

The directory also contains **100 additional rooms** at
`/room.html?id=room-001` through `/room.html?id=room-100`. Each combines a
distinct aesthetic with Dark Academia, including Frutiger Aero, Art Deco,
Brutalism, Solarpunk and Japonisme. The rooms use twelve floor plans, different
material palettes, distinct sofa/chair/table/bed meshes, floor and wall treatments,
window dressings, shelving, ceilings, pendants and sculptural objects.
Every room retains study, library, lounge, sleeping, kitchen and washroom spaces.
The north façade, courtyard coordinates and exterior geometry are shared.

The **Lux Umbrarum Community Room** is a separate shared lounge at
`/room.html?id=lux-umbrarum-community-room`. Its Blender-authored interior follows
the supplied reference: a sunken ivory boucle conversation pit, oak coffee table,
music and constellation wall, circular window, library, brass botanical sculptures
and crystal chandeliers. Walking follows the two sets of steps into the pit.
The editable Blender scene, deterministic generator and embedded texture sources
are in [the community room authoring folder](tools/blender/lux-umbrarum-commons/README.md).
Run `node scripts/community-room-smoke.mjs` with the local server running to
check the GLB, viewpoints, stairs, collisions, mobile UI, loading failure and disposal.

The **Lux Umbrarum Pool Commons** at `/room.html?id=lux-umbrarum-pool-commons`
adds a wide classical indoor pool hall, with arched garden windows, inward-facing
pearl and platinum canvas loungers on all four sides, a flat coffered ceiling,
a live local-time brass clock with pressure, O₂ and CO₂ concentration dials, and
a mechanical diving platform with access steps. **WASD / arrows** move or swim,
**Space** jumps, and holding **C** dives. Use **Space** at the pool ladder to climb
out. Jumping from the board produces droplets, a splash crown and fading ripples. Two
long pearl reclining pods hang from platinum double-helix ceiling suspensions
and matching floor tethers. Source, generation and asset budgets are documented
in [the pool commons authoring folder](tools/blender/lux-umbrarum-pool/README.md).
Run `node scripts/pool-commons-smoke.mjs` for room-scoped checks and
`node scripts/pool-swimming-smoke.mjs` for keyboard/touch swimming and diving.
`node scripts/pool-instruments-smoke.mjs` checks the ceiling and live clock.

Every private apartment includes an advanced research workstation with a curved ultrawide
display, two auxiliary screens, a glass touch deck and titanium hardware, regardless
of the room's style. Design references, structural families and verification are
documented in [the design notes](docs/apartment-design-references.md).
Run `npm run test:apartment-diversity` for all rooms and refreshed visual previews.

Use **Edit name & description** on a directory card to rename a residence and
change its text. Edits persist on the current device and appear in the room
header. **Export names & descriptions** and **Import a copy** move those edits between
devices. **Restore generic text** resets an individual room. Stable room IDs,
styles and layouts are independent from these display edits. For project-wide
defaults and new designs, edit `src/apartments/roomCatalog.ts`; geometry lives in
`styledRoom.ts` and `styleInstallation.ts`.

All apartments now reuse **the exact Lab Island Cygnus artwork** through
`createIslandCygnus`, with the original star, lensed accretion disk, wind stream,
proportions and animation. The apartment adapter changes only sky placement to
clear the college roofs. See [the sky integration](docs/apartment-sky.md).
`npm run test:apartment-sky` compares the source and actual GPU artwork.
`npm run test:apartment-catalog` visits all 100 new rooms, fingerprints their
actual geometry and shared outlook, verifies disposal and metadata editing,
and generates real gallery thumbnails. Set `BASE_URL` to test a production
preview instead of the default development server.

### Synthetic Shore

Use **Synthetic Shore → Locate the Alpine pier** in the Atlas, then click the pier
in Explore. Approaching its island entrance in Walk also opens the shore. The
beach has glittering silver sand, rolling surf, a cyberpunk city on the right half
of the ocean horizon, and a simplified Lab Island vista behind you. Cygnus X-1
uses MizuTopia's animated companion star, stellar wind, accretion disk, and corona.

Walk with **WASD / arrow keys** and tap/hold **Space** for the same short/high
jumps as island Walk. The **Walk speed** field sets km/h; **Turbo** enables fast
traversal. Entry inherits the island's current speed settings. Click **Mouse look**
or the scene to lock the cursor; dragging also works. **Escape** first releases
mouse look or closes a venue interaction, then returns to the island.
Five viewpoint buttons reach the ocean, island, pier/stairs, beach club, or house.
Press **E** near the bar, DJ booth, or house for cocktails, music, doors and lights.
**Weather + water** controls time, weather, waves, speed, tint and reflections.
The beach shares Lab Island's curved outline, with surf along both sides and
across its joined ocean edge. Walk into the shallows to wade, then float and swim
when the water deepens. Hold **Ctrl / Q** to dive and **Space / E** to ascend;
underwater, look in the direction you want to swim and use **WASD / arrows**.
Releasing the controls holds your depth underwater. Returning to shallow water
resumes walking. The swimming status shows your mode and depth.
The club's roof-mounted sign leaves its ocean/city sightline open. In the main
island, Cygnus stays at a fixed distant northern sky bearing: look toward that
horizon in Explore or Walk to see it; looking down or away naturally hides it.
**Return to island** restores the island camera and navigation;
walking back along the pier also returns. The scene loads on demand, shares the
existing renderer, pauses island updates, and disposes its resources on exit.
Water reflections update at a bounded resolution and rate, while repeated
architecture is instanced. `npm run test:synthetic-shore` checks entry, movement,
viewpoints, resizing, return navigation, resource disposal, and browser errors.
`npm run test:synthetic-shore-movement` checks walking, jumping and mouse input;
`npm run test:synthetic-shore-swimming` checks water entry, diving, resurfacing,
and return to land. `test:synthetic-shore-surf` checks advancing/receding wash
around the curved coast; `test:synthetic-beach-layout` checks the shared outline.
`npm run test:island-cygnus-stability` checks sky stability and foreground occlusion.

The effects are adapted from the local `NatureSimTopy/MizuTopia` project. Original
effect provenance is recorded in `src/world/syntheticShore/README.md`.

### Island modes

| Mode | Purpose | Mouse controls | Shortcut |
| --- | --- | --- | --- |
| Explore | Orbit around the complete exterior 3D map and inspect districts | Drag to orbit, scroll to zoom, click to select | `1` |
| Plan | Read the sketch as a north-up overhead masterplan | Drag to pan, scroll to zoom, click to select | `2` |
| Edit | Move, rotate, and scale the selected district, dome, or imported mesh | Click to select, then drag the transform gizmo | `3` |
| Walk | Explore the island at human eye level with collision-aware movement | Click the viewport for mouse-look; use movement keys to walk | `4` |

Additional controls:

- Click a district in the Atlas to select it; double-click a model or Atlas item to focus the camera.
- In Edit mode, use `G` for Move, `R` for Rotate, and `S` for Scale.
- Selecting a district in Edit mode isolates that district for responsive authoring: other districts, biome proxies, terrain, roads, distant city geometry, and ocean rendering are temporarily hidden. The selected package keeps a complete editor-only annular wedge surface with bright inner, outer, and radial borders, so buildings can be moved against the exact district limits. Switching back to Explore, Plan, or Walk restores the complete island without changing any saved visibility settings.
- The Inspector exposes editable object names, independent floating scene labels, descriptions, numeric XYZ position, Y rotation, uniform scale, accent color, visibility, Focus, and Reset controls. Identity edits update the Atlas, search, labels, Academic building cards, project JSON, and GLB metadata while retaining each object's stable selection ID.
- Press `/` to focus Atlas search, `Escape` to clear selection, `Home` to return to the overview, and `F` to toggle fullscreen.
- Toggle the Architecture, Landscape, Labels, and Transit layer buttons independently.
- Switch between Blue hour and Daylight from the top bar.
- Explore and Edit preserve the exact camera view when switching. Walk starts on safe ground at the current viewed area and returning to Explore or Edit keeps the resulting Walk position and heading.

### Edit workspaces

- Choose **Edit → Landscape** to select, move, rotate, scale, recolor, add, import, or delete buildings and outdoor objects. Choose an asset card and press **Add asset** or `A`; remove the selected object with **Delete** or the `Delete` key.
- Choose **Edit → Interior Design**, select a district building or biome dome in the scene or Atlas, and choose **Enter Interior**. The editor opens a lit cutaway room tied to that object's transform and exposes a dedicated catalog of lab benches, safety cabinets, scientific instruments, workstations, furniture, storage, servers, airlocks, and utility systems. Dome interiors begin with five field-laboratory fixtures and remain extensible through the same catalog.
- Interior objects use the same transform Inspector and gizmo as exterior assets. Imported meshes are automatically fitted and parented to the active building while Interior Design is open.
- Choose **Exit Interior** to restore the island view. Authored interiors remain attached to their buildings and are included in project JSON and Blender-ready GLB exports.

### Walk mode

- Press `4` or choose **Walk**, then click the 3D viewport to capture the pointer for mouse-look. If pointer lock is unavailable or denied, Walk automatically switches to drag-based mouse look; move or drag on the viewport to turn the camera.
- Move with `W`, `A`, `S`, `D` or the arrow keys. Set the exact walking speed in km/h from the WALK panel.
- Press `Space` for a 0.55 m hop or hold it for a 1.6 m traversal jump. Airborne collision uses the character's actual feet height, so a sufficiently high jump can clear low walls and props while full-height architecture remains solid.
- Special object and entrance interactions are temporarily disabled; `E` does not open an interaction menu.
- Press `Escape` to release pointer lock and return the mouse to the interface.
- WALK is calibrated to a 1.7 m adult: the camera eye level is 0.162 world units (1.62 m), the configured km/h speed is converted exactly to world motion, and the dedicated 45° vertical field of view is restored to the overview lens when WALK ends. Navigable views cap horizontal FOV at 80° on wide screens.
- Terrain, roads, district plots, bridge approaches, and city ramps expose semantic walkable surfaces. Buildings, biome structures, and imported meshes participate in collision/obstacle checks, while ramps keep traversal grounded across elevation changes. Collision now uses each obstacle's transformed local footprint after a cheap world-bounds broad phase, so rotated plots and structural masses cannot project invisible AABB corners across adjacent ring or radial roads.
- The five concentric delimiter roads and six radial spokes remain continuously open through all 35 district cells. At the integrated core, the Dark Center podium is split into two visible wings around a ground-level covered civic passage instead of relying on a non-visual collision exemption.
- Local streets now form one island-wide hierarchy: building approaches feed district collectors or authored spines, graded obstacle-aware links reach the adjacent ring roads without steps or curb lines, and those rings connect directly to all six spokes. The same schematic remains visible in Plan and distant HLOD views.
- Every district has a lit entry door and a walkable foyer linked to its approach ramp. All 14 Academic District facilities have their own open arched doorway, walkable ground floor, and exterior path; Cerebrum Externum, Founders Dining Hall, and St Anselm Chapel are furnished in-place rather than loaded as disconnected scenes. Cerebrum Externum includes connected reading halls, stacks, an upper gallery, and the underground Cerebrum Occultum archive. Each climate dome has a glazed airlock corridor: follow its ramp, cross the glowing threshold, and continue onto the dome's interior ground.

## Entry and Logistics District

The city-facing north-east perimeter wedge now follows the supplied red-line program. The bridge alignment divides it into a warmer public Entry/Commercial half toward the Tundra Dome and an operational Logistics half extending west toward the Alpine Dome. Every authored building anchor and complete exterior footprint remains between the inner perimeter road, coast-side limit, and its assigned side of that bridge split.

- Entry contains the Bridgehead Tunnel and Island Gate, Welcome and Registration Hall, Meridian Transit Pavilion, Clearline Glassfront Cafe, Ringwalk Galleria Mall, The Catwalk Fashion Runway Club, Old Circuit Arcade, Bridgeview Arrival Hotel, Dock Market Hall, Island Showcase Pavilion, Beacon Picture House, East Quay Water-Taxi Pavilion, and Cityline Orientation Tower.
- Logistics contains Skydeck Parking House, Northfield Airport Terminal, Airfield Operations and Control Tower, Aircraft Maintenance Hangar One, Cargo Inspection and Transfer Depot, Cold-Chain Distribution Center, and Ground Fleet Maintenance Depot.
- The public road descends beneath the freight branch before opening into the oval Welcome plaza. One bridge-arrival backbone and a shortest-entrance pedestrian tree connect the commercial buildings without redundant crossings; the reflecting pool, quay promenade, and protected Alpine view corridor organize the public side.
- The short runway occupies the extreme northern edge with its approach over water. The terminal, tower, and hangar share one airside apron; cargo, cold-chain, and fleet buildings follow one controlled freight spine, joined through a single checkpoint. A planted acoustic berm and translucent security wall separate those yards from public streets.
- In **Edit**, all twenty program buildings have individual Atlas entries and direct façade selection. Each keeps its own Move/Rotate/Scale gizmo, transform state, Reset, Undo, and project persistence. The Inspector adds relative X/Y/Z scale fields for deliberate width, height, or depth elongation; attached road branches, normalized route metadata, runtime batches, and Plan/HLOD road schematics rebuild from the live entrance after a move, rotation, or scale change.
- These are exterior-only runtime programs. WALK routes and yards are grounded, while special object interactions remain disabled under the current global policy.

## Security District

The eastern outer-ring Security District is now the **Aegis Arc**, a dedicated exterior master plan of fifteen shield-like facilities arranged between the Secret Labs/bio-science interface, the Forensic/Cyberforensic boundary, and the Tundra/perimeter route.

- **Central core:** Porta Aegis, Praesidium Nexus, and Forum Meridian establish the credentialing threshold, command skyline, and emergency assembly square.
- **Perimeter:** Sentinel Crown, Strix Aviary, and Limes Forge provide the sensor-fusion landmark, autonomous aerial operations, and coast-integrated perimeter maintenance edge.
- **Operational belt:** Celeritas Response Arc, Cerberus Yard, Via Custos, and Aegis Proving Hall share a curved deployment and service boulevard.
- **Protected interfaces:** Janus Clean Gate and Silentium Bureau face the bio-science side; Scutum Blackglass, Custodia Vault, and Concordia Court face Forensics/Cyberforensics.
- Frost-white ceramic, charcoal basalt, brushed titanium, smoked electrochromic glass, pale-blue normal-state lighting, restrained amber emergency seams, black reflecting water, high-canopy trees, and low geometric planters define one district-wide language without visible fences or crude barricades.
- The main boulevard, operational arc, perimeter maintenance arc, and three radial service routes are grounded WALK surfaces. The complete district remains within its shared outer-ring road cell and participates in normal HLOD streaming, project persistence, selection, and GLB export. Interiors are intentionally deferred; Porta Aegis and Praesidium Nexus are the recommended first interior phase.

## Forensic / Cyberforensic Labs District

The eastern outer ring now contains a complete fifteen-facility forensic campus conceived as one persistent-signature system rather than a police or administrative compound.

- **Biological and material evidence:** Evidentia Nexus, Helix Trace Institute, Proteomic Residue Observatory, Microbiome Provenance Conservatory, Thanatoscan Monolith, Ridge Morphology Institute, Isotope Geolocation Spire, Nanotrace Materials Foundry, and Ecological Evidence Terraces progress from chain of custody through trace extraction and origin analysis.
- **Cyberforensic evidence:** Silicon Autopsy Foundry, Malware Ecology Containment Tower, Network Reconstruction Array, Veritas Prism, and Quantum Evidence Vault move from damaged hardware and adversarial code through distributed incident reconstruction, media authenticity, and long-term cryptographic provenance.
- **Convergence range:** the Cyber-Physical Reconstruction Range combines a crescent reconfigurable hangar, six sensor-calibration doors, configurable road and rail elements, a drone cage, water-damage basin, reconstruction gantries, and the rotating Forensic Eye.
- The curved **Evidence Line** is a grounded boulevard with split amber/cyan signature traces, embedded sample/hash markers, four controlled cross-links, an outer sealed service arc, exposed environmental sampling drains, and an exact approach to every facility.
- The elevated **Chainline** uses 71 opal transport-tube segments, eleven titanium pylons, and ten animated hermetic evidence capsules. Anthracite ceramic, black basalt, satin titanium, smoked glass, opal panels, conductive mesh, restricted copper detailing, low silver grass, monitored moss, trimmed trees, and shallow reflecting water establish the district-wide language.
- The complete exterior campus remains inside its outer-ring sector with non-overlapping facility envelopes and supports normal WALK grounding, HLOD streaming, project persistence, selection, deterministic animation, text-state inspection, and GLB export. Interiors remain intentionally deferred by the exterior brief.

## Genomics Labs District

The southern inner-ring Genomics Labs District is an exterior-only code landscape whose five buildings share volcanic basalt foundations, pearl-white genomic ceramic, brushed titanium, electrochromic glass, and restrained four-base spectral wayfinding.

- **The Pangenome Confluence / Atrium Variorum** branches three horizontal research ribbons across Haplotype Court, variant bubbles, overlapping bridges, a deep entrance incision, and a floating roof graph.
- **Helix Meridian** rises as three unequal read-length shafts above a vibration-isolated sequencing podium. Irregular metallic alignment bands, moiré blades, pore windows, upward read signals, and the instrument crown make it the district's vertical landmark.
- **Tessera Vitae** forms a low tissue-like field of exactly thirty pentagonal and hexagonal cell modules with heterogeneous facades, nuclei skylights, three layered section walls, vascular bridges, Coordinate Court, branching water, and a rotating calibration mast.
- **Fabrica Genomica** uses a heavy split basalt base, six exchangeable chromosome modules with displaced centromere bands, an elliptical gantry with four moving carriages, service tower, utility cylinders, controlled watercourse, and visitor pavilion.
- **The Variant Constellation** combines a twelve-facet waisted core, projecting variant panels and luminous regulatory links, an interrupted translucent research ring, twelve leaning pylons, three structural-variant bridges, and the Manhattan Colonnade of statistical peaks.
- The grounded **Base-Pair Promenade** carries four separating and recombining spectral traces, four district-interface links, and five exact building approaches. The complete 1,116-mesh campus stays within its inner-ring sector with zero facility-envelope overlaps and participates in HLOD streaming, persistence migration, selection, deterministic animation, text-state inspection, WALK navigation, and GLB export.

## Proteomics Labs District

The north-western inner-ring Proteomics Labs District is an exterior-only folded molecular landscape. Pearl technical ceramic, graphite and dark titanium, smoked glass, cyan-violet dichroic glazing, and restrained amber, magenta, and electric-blue modifications unify five deliberately different scientific silhouettes.

- **The Monocell Proteome Array** raises seven independently illuminated tapered laboratory blades from an oval microplate podium with 96 heterogeneous wells, capillary signals, modification capsules, electrospray crowns, recessed bridges, and a floating oval roof ring.
- **The Tissue Cartography Hall** folds two low tissue plates around the black Segmentation Passage. Its 144 heterogeneous cellular facade panels, luminous cell boundaries, false-colour roof map, microscope-aperture housings, and layered magnification entrance preserve the spatial-proteomics theme at every viewing height.
- **The Proteoform Resonance Basilica** wraps two dark folded shells around a full-height central void and tilted analytical ring. Forty appended facade modifications, exposed branching supports, reflection basins, and nested elliptical crown frames express intact proteoforms and native complexes.
- **The Interactome Constellation** assembles nine faceted nodes into a compact research settlement linked by sixteen bridges and cross-links. A suspended 96-disc interaction cloud, coloured hub joints, and responsive court markers make the network readable without a conventional monumental front.
- **The Amino-Pore Sequencing Veil** forms the Genomics-facing frontier from two long porous membrane walls, 240 independently lit pores, paired Primary Pore rings, an open sequencing canyon, and a rotated crystalline data prism carrying an irregular single-chain signal motif.
- The grounded **Polypeptide Walk** carries three molecular-backbone lights, four branching side-chain paths, and five exact approaches through 36 heterogeneous cell gardens and nine specimen-tree islands. The 1,494-element package stays inside its inner-ring sector with zero facility-envelope overlaps, uses 24 runtime draw calls and approximately 66,000 triangles, and participates in HLOD streaming, revision-12 persistence migration, selection, deterministic animation, deep text-state inspection, WALK navigation, and GLB export. Interiors remain intentionally deferred by the exterior specification.

## Omics Labs District

The western inner-ring Omics Labs District is an exterior-only integration landscape organized as **Map → Perturb → Expose → Measure Flux → Integrate**. Pale cellular ceramic, matte black titanium, responsive sampling mesh, stainless steel, mineral concrete, black electrochromic glass, and four restrained signal colors unify five deliberately different institutions.

- **The Atlas Loom** weaves three asymmetrical seven-storey tissue wings around a stainless coordinate-grid court. Two hundred seventy irregular cellular facade panels, six glass fissures, organelle screens, capillary water, an elevated crossing, and four breathing cryogenic towers turn spatial multi-omics into architecture.
- **The Perturbome Foundry** fixes twelve replaceable black research cartridges and ninety-six barcode fins to a silver exoskeleton. The triangular Null Gate, sterile logistics bays, decontamination couplers, calibration plaza, filtration stacks, and drone docks expose the machinery of causal screening.
- **The Exposome Exchange** forms a rising incomplete ring around seven monitored ecological bands. Twenty-four responsive veil segments, ninety-six collection plates, raised sensor walkways, seawater channels, climate terraces, and five tuning-fork atmospheric towers create a controlled leak between laboratory and environment.
- **The Flux Cathedral** raises a tilted hollow analytical ring above a vibration-isolated geological plinth. Ninety-six chromatographic fins, three intersecting trajectories, controlled apertures, reaction-basin contours, service monoliths, reference loops, and six crystalline cooling towers express unequal rates of molecular change.
- **The Convergence Vault** buries a stepped archive wedge beneath five chronological terraces and the black Chronome Needle. Sixty-four deliberately interrupted grooves, thirty-six validation bands, four utility towers, the perspective colonnade, Reference Garden, photovoltaic terraces, and thirty-two thermal strata fins express accumulation, uncertainty, and time.
- The grounded **Omic Continuum** changes from coordinate grids through barcode, porous, reaction, and chronological paving, with five exact approaches. A transparent elevated bundle exposes parallel temperature-controlled channels and ten autonomous cryogenic capsules between the institutions. The specialized district participates in HLOD streaming, revision-17 persistence migration, per-building selection/editing, deterministic operational animation, compact/deep text-state inspection, WALK navigation, and GLB export. Interiors remain intentionally deferred by the supplied exterior specification.

## Computational Biology Labs District

The outer-ring Computational Biology Labs District is a ten-building exterior campus organized as a continuous model-to-observation system. Black basalt, graphite and pale titanium, mineral ceramic, white UHPC, violet-black electrochromic glass, translucent photovoltaic glass, and restrained iridescent metal unify ten distinct scientific silhouettes.

- **Cellularis Nexus**, **Causa Array**, and **Proteus Fold** establish cell-state inference, causal intervention, and protein-folding research through displaced shells, a counterfactual slab void, twin folded towers, contact lattices, and validation landscapes.
- **Pangenome Meridian**, **Morphospace Atlas**, and **Regula Loom** translate graph genomes, tissue sections, and context-dependent regulation into five branching bars, six offset tissue plates, three veil towers, section breaks, enhancer bridges, and cellular relief.
- **Immunome Exchange**, **Kinetica Dynamics Array**, **Aion Evolution Engine**, and **Continuum BioTwin Observatory** complete the district with a crescent Recognition Court, trajectory ribbons, a phylogenetic canyon, eighteen Thermal Reef towers, nested biological-scale terraces, and the Systems Tower.
- The 32-metre **Inference Spine** carries three signal lines, five branching paths, a Cartesian grid, an 87-part courier track, six animated couriers, eighteen sensor masts, thirty-six validation domains, ten heat exchangers, and exact approaches to every building. The 1,887-mesh package stays within its outer-ring sector with zero facility-envelope overlaps and participates in HLOD streaming, revision-13 persistence migration, selection, deterministic animation, text-state inspection, WALK navigation, and GLB export. Interiors remain intentionally deferred by the exterior specification.

## Electronics / Micro-Electronics Labs District

The north-western middle-ring Electronics / Micro-Electronics Labs District is an exterior-only semiconductor ecosystem organized around the pale **Signal Spine**. Graphite ceramic, pale technical porcelain, titanium, oxidized copper, black glass, restrained iridescent coatings, and translucent fluoropolymer define a precise research arc between expressive soft/photonic systems and protected logic, cryogenic, power, and metrology programs.

- **Fabrica Ångström** stacks dark n-type and pale p-type logic volumes across a razor dielectric seam, with eight structural gate loops, dense forksheet fins, backside copper power channels, a continuous observation strip, and aligned cleanroom plant.
- **The Interposer Exchange** assembles eight heterogeneous chiplet blocks above a copper-routed substrate podium, linked by ribbed data bridges and a wall of independently illuminated glass microbumps.
- **Lumen Weave Institute** forms an incomplete optical ring from two iridescent glass wings, etched waveguide pulses, resonator frames, a continuous pearlescent ribbon, calibration domes, and black optical pools.
- **Kelvin Null Center** separates three nested thermal shells with cold diagnostic gaps, heavy expansion rings, vacuum-jacketed umbilicals, helium-recovery vessels, radiator fins, and concentric frost-controlled paving.
- **Synaptic Stack Laboratory** raises a graphite matrix tower from three oxide-red dendritic wings; slow electrochromic memory fields, branching rain canopy, cooling plates, and event-like light nodes express retained architectural state.
- **The Spin-Orbit Vault** places a ferrite core behind two incomplete magnetic-domain walls, with fixed moiré fins, alternating radial roof fields, tangential access, magnetometer masts, and slowly reorienting plaza stones.
- **Aegis Power Bastion** encloses a rail-served high-voltage test canyon between two finned heat-sink blocks, exposing shielded copper busbars, ceramic buttresses, retractable Faraday screens, radiator towers, and grounded artificial-tree masts.
- **The Terahertz Metrology Spire** changes from square to octagonal section beneath phased-array rings and a needle radome, above three anechoic courts, a surveyed calibration line, movable antenna facets, and twisting waveguide bridges.
- **The Adaptive Skin Pavilion** folds a translucent responsive membrane over pearlescent soft-edged volumes, conductive inner meshes, branching frames, fibre canopies, warm-water trials, and protected printed sensor ribbons.
- **Sensorium Hive** surrounds an open calibration field with twelve hexagonal and circular modality volumes for pressure, capacitive, optical, piezoelectric, acoustic, thermal, and antenna systems, below cable-borne sensor carriers and irregular microclimate needles.
- Five thin power, data, timing, cooling, and optical traces run through the grounded Signal Spine and terminate at ten thin bond-pad plazas. Offset glass undercroft cuts reveal moving utility carriers without interrupting WALK; a separate backside power-delivery arc and automated material-transfer arc remain non-public. The 1,756-mesh, approximately 176,500-triangle package stays inside its middle-ring cell with zero facility overlaps and supports streaming, revision-27 persistence migration, selection, compact/deep text state, deterministic animation, WALK navigation, and GLB export. Interiors remain intentionally deferred by the exterior specification.

## Scientific Art and Marketing District

The northwestern outer-middle research arc is now one continuous translation district where scientific work becomes images, objects, experiences, narratives, and identities before reaching public audiences. A curved **Spectrum Spine** joins the inward-facing Scientific Art laboratories to the outward-facing Marketing institutions through Prism Forum, Translation Garden, and the deliberately adaptable Unfinished Promenade. Black titanium, low-iron glass, pearlescent ceramic, brushed aluminum, translucent photovoltaics, dichroic films, and pale geopolymer unify the two halves without erasing their different characters.

- The Scientific Art crescent contains eight distinct institutes: the finned **Parallax Institute**, shell-and-robot **Morphogenesis Fabrication Hall**, seven-pod **Chromaflux Bioart Conservatory**, five-volume **Resonance Foundry**, prism-towered **Lumen Observatory**, six-slide **Atlas of Invisible Worlds**, weathering-strip **Archive of Future Materials**, and nearly lightless **Null Field Gallery**.
- The Marketing crescent contains seven outward-facing civic-production institutions: wave-screened **Signal House**, radial-canopy **Launch Array**, modular **Narrative Engine Media Foundry**, responsive-cell **Audience Dynamics Observatory**, reconfigurable **Prototype Identity Works**, ring-crowned **Beacon Exchange Tower**, and colonnaded **Evidence Commons**.
- Directional light bands, limited abstract media surfaces, exact approaches, restrained operational animation, and grounded public routes preserve the specified low-light research-island identity. The 1,514-mesh, approximately 163,650-triangle package stays inside its shared sector with zero facility-envelope overlaps and supports HLOD streaming, revision-28 persistence migration, per-building selection, compact/deep text state, WALK navigation, and GLB export. Interiors remain intentionally deferred by the exterior specification.

## Luxury / Entertainment District — The Luminous Crescent

The northwestern outer-ring entertainment arc is a compressed experimental night city organized around the curved, walkable **Lumen Boulevard** and three open-air **Halo Walk** bridge spans. Champagne titanium, black ceramic, polished stone, low-iron glass, wet-look basalt, reflecting water, kinetic metal screens, and integrated structural neon remain refined by day and vivid after dark.

- The loud outer-northern skyline contains **Pulse Cathedral**, **Halo Nine**, **Probability Palace**, **Chrono Carousel**, and ocean-facing **Tidal Glass**. Acoustic buttresses, landscape buffers, shielded light, and the outer-road setback keep their scale and motion away from accommodation and ecological edges.
- The Scientific Art / Marketing transition contains **The Aurelia Crown**, **The Helix Table**, **Eclipse Cabaret**, **Aurora Grand Cinema**, **The Prismarium**, and **Synesthesia Hall**. Their floating halos, helical promenade, mechanical crescent, aurora fins, suspended cube, and responsive waveform facade turn scientific optics, media, materials, and performance into civic spectacle.
- The quieter inner edge contains **Ember & Ice**, **The Orion Room**, **Velvet Circuit**, **Zero-G Ballroom**, and **Dream Arcade**, using warm downward-directed lighting, acoustic landscaping, reflective basins, kinetic curtains, gyroscopic rings, and visible capsule circulation beside Ever Hour and Residential routes.
- The Tropical Dome transition contains **Horizon Screen Gardens**, **Meridian Pool Palace**, **Neon Grotto Aquaclub**, and **The Phantom Menagerie**, where open terraces, transparent aquatic vaults, volcanic lagoon shells, mist, luminous wetlands, vegetation, and speculative biome cells dissolve the hard neon city into artificial ecology.
- All twenty buildings have distinct authored exterior roots, integrated signs, short boulevard approaches, stable selection/edit metadata, revision-29 persistence migration, compact/deep text state, streaming animation profiles, WALK collision, and GLB export. The focused audit covers 1,143 meshes, approximately 233,440 source triangles, all signature-system counts, 24 walkable routes, zero facility-envelope overlaps, zero sector violations, and grounded human-scale navigation. Interiors remain intentionally deferred by the supplied exterior-only specification.

## Financial / Funding / Convention District

The island's northern outer edge is now a three-zone institutional landscape that moves from precise finance through civic funding to the open scale of international convention grounds. Black basalt, pale engineered stone, brushed titanium, bronze, satin ceramic, low-iron glass, controlled white light, and restrained cyan, violet, and red-orange signals establish a shared exterior language.

- **Capital Crescent** contains the three-ledger-slab **Aequitas Exchange**, offset **Meridian Research Bank**, crystalline **Venture Prism**, fissured **Patron Constellation Hall**, and disc-crowned **Chronos Futures Observatory**.
- **Funding Spine** connects the paired spiral wings of **Helix Grant House**, double-skin **Patent Lantern**, leaning **Black Swan Risk Tower**, terraced **Impact Ledger**, encryption-matrix **Clearing Vault**, and repaired-seam **Arbitration Basilica**.
- **Confluence Grounds** expands into the equal-fin **Sovereign Science Fund Forum**, vast crescent **Astra Confluence Convention Centre**, six reconfigurable **Modular Congress Yards**, and torsion-form **Delegate Spire**.
- Three grounded promenades, fifteen exact approaches, a direct convention transit line, an enclosed moving walkway, formal groves, rain gardens, integrated signage, and sparse operational animation bind the zones together. The focused audit covers all 15 facilities, 1,508 meshes, approximately 259,200 source triangles, 19 walkable routes, zero facility-envelope overlaps, zero sector violations, and grounded human-scale navigation. The package supports streaming, revision-30 persistence migration, per-building selection, compact/deep text state, WALK collision, and GLB export. Interiors remain intentionally deferred by the supplied exterior specification.

## Corporate Core — The Black Ring

The island's innermost administrative ring now contains twenty inward-facing black institutions arranged clockwise around the preserved central Black Megabuilding. Basalt, obsidian, black titanium, carbon composite, electrochromic glass, and rare pale accents keep the district deliberately light-absorbing, while cyan, ultraviolet, magenta, amber, green, and red neon identify institutional function rather than decorate the architecture.

- The financial and governance arc moves from **Null Exchange**, **Obsidian Reserve**, **Black Ledger Authority**, **Quantum Clearing House**, and **Black Index Bureau** into **Vanta Venture Spire**, **Covenant Capital House**, **Patronage Engine**, **Legacy Endowment**, and **Silent Patent Auction**.
- The risk, law, convention, and consensus arc continues through **Umbra Underwriting Hall**, **Catastrophe Bond Tower**, **Arbitration Basilica**, **Event Horizon Convention Centre**, **Mourningstar Plenary Hall**, **Eclipse Expo Galleries**, **Funding Crucible**, **Last Prospectus Media House**, **Nocturne Delegation Tower**, and **Crown of Consensus**.
- The concentric **Compliance Walk** and **Procession Loop**, twenty exact inward approaches, sealed central gates, inward-facing seating, floating declarations, and six grounded cyan/magenta light pavilions make the full ring legible while leaving the preserved central Black Megabuilding untouched. Each 16.4 m-wide pavilion rests on the plaza and contains one round table, four inward-facing chairs, collision-aware furniture, three human-scale upper emitter panels and columns, six smooth transparent light-current ribbons, and only 28 dim holographic points. Subtle emissive edges provide definition without a local point-light pool. The obsolete central campus buildings and generated roads remain retired, the island's three arterial axes stop outside the Black Ring, the stray outer-ring connector is explicitly suppressed so no black road crosses the central plaza, and there are no building-to-center skybridges. A high-output night network adds 80 promenade pylons and lanterns, 60 compliance shards, 120 facade lights, 40 rooftop emitters, 16 local point lights, and twenty building-aligned stadium-light rigs. Each rig has a titanium stanchion, three visible floodlight heads, and a broad shadowless spotlight aimed into the plaza; these plaza spotlights remain active in Explore even when **Full Island Detail** is enabled. The standalone toolbar **Atmosphere** menu controls time, weather, season, and the persistent 0-200% Corporate plaza-light strength; the Masterplan directory now retains only rendering controls. The focused audit covers all 20 facilities, 22 walkable routes, 20 stanchions/spotlights, distinct signature systems, grounded human-scale navigation, the six light pavilions, the isolated central plaza, and explicit central-preservation checks. The package supports streaming, revision-32 persistence migration, per-building selection, compact/deep text state, deterministic neon and kinetic animation, WALK collision, and GLB export. Interiors remain intentionally deferred by the supplied exterior specification.

## Robotics Labs District

The western middle-ring Robotics Labs District is a ten-building exterior machine-test environment organized along the **Kinematic Walk**. Pale ceramic composite, graphite photovoltaic glass, dark titanium, service alloy, copper field structures, adaptive membranes, biohybrid fluoropolymer, and scarred concrete unify ten intentionally different silhouettes without gears, android statues, robot-head buildings, or ornamental motion.

- **Corpus Nexus** stacks seven rotated research slabs around an inclined central spine and articulated exoskeleton; **Tactus Hall** stretches a responsive 120-tile skin above twenty-four articulated canopy supports; and **Myomer Pavilion** gathers five translucent membrane lobes beneath variable-stiffness arches and an artificial-muscle colonnade.
- **Murmuration Array** distributes six equal docking towers and ninety-six apertures around the open swarm volume; **Symbiont Conservatory** nests three cultivated pavilions below a branching environmental shell; and **Magnetotaxis Vault** monumentalizes invisible microscale control with six copper-banded field arches and four acoustic pylons.
- **Avatar Spine** links paired leaning towers with three tension bridges and the functional Echo Armature; **Terminus Range** arranges four scarred armoured hangars around the Failure Canyon; **Autopoiesis Yard** remains an open, unfinished construction system beneath two fabrication gantries; and **Palingenesis Works** divides its annulus into twelve mismatched, repairable modules served by Parts Trees and a circular maintenance frame.
- The grounded **Kinematic Walk** is flanked by two autonomous-machine lanes, two induction strips, forty-eight machine-readable fiducials, ten robot-height traffic signals, eight recessed human refuges, six circulating carriers, and exact approaches to every facility. Exterior motion is limited to testing, calibration, logistics, maintenance, sensing, or structural response. The specialized package participates in HLOD streaming, revision-18 persistence migration, per-building selection/editing, compact/deep text-state inspection, WALK navigation, and GLB export. Interiors remain intentionally deferred by the supplied exterior specification.

## Residential Scientists and Ever Hour Districts

The western **Residential Scientists District** and adjacent **Ever Hour Hotel / Guest Scientists District** now form one exterior-only live-work continuum. Twenty original permanent residential, civic, wellness, childcare, food, clinic, and bookable-workshop facilities plus sixteen huge scientist-apartment ensembles transition into twenty-three guest hotels, conference spaces, micro-laboratories, pools, recovery, dining, retail, and scientific-supply buildings.

- The residential half is an organic cyberpunk-neon neighborhood. The original R01-R20 silhouettes retain their domestic and civic functions beneath fully opaque dark alloy, ceramic, indigo, cyan, opaline, photovoltaic, and holographic-panel surfaces; their cyan/magenta/violet rails, facade bands, and address fins keep the established palette without see-through building masses. Only reflecting pools and rain channels remain translucent. R21-R27 occupy the outer-crescent, southern-perimeter, and Continuum-edge contours as 90-122 m apartment stacks. R28-R36 form a staggered 72-102 m scientist-housing cluster in the highlighted northwestern pocket inside the canonical Residential boundary, with communal skybridges, inhabited balcony signals, elevated gardens, photovoltaic fins, and prismatic crowns. The Environmental Science perimeter belt contains no Residential buildings or roads.
- Ever Hour remains visibly awake through basalt, bronze glass, opaline laboratory lanterns, controlled booking/status strips, all-hour food and retail, Chronogarden, Rain Court, Redshift Grove, Bench Garden, and active laboratory/service interfaces toward Robotics. At its civic middle, the 132-metre **The Ever Hour** flagship hotel rises as four monumental room towers around the public crossing, joined by sky lobbies beneath an astronomical time crown and illuminated name facade.
- The slim shared **Continuum Walk** closes at the district seam and changes shelter language from planted pergolas, stone colonnades, and timber-glass canopies to enclosed hotel bridges, photovoltaic laboratory roofs, and dark metal mall arcades. Fifteen Residential and nine Ever Hour neighborhood lanes branch into calm, cornered spines, alternating crosswalks, contour-following neon promenades, a green-pocket residential weave, and three small corner courts; all 59 facilities use deterministic placement, and 58 retain organic stagger and rotation while the central flagship holds the exact civic midpoint. Every facility has a short approach instead of a full-span straight connector, and the Continuum plus its cornered crosswalk remain open through The Ever Hour's ground-level passages. Three walking-time lines, a southern service lane, an eastern laboratory lane, and ten public landscapes maintain the specified public/service and light/noise gradients.
- Both authored sectors participate in full-island GPU batching, revision-24 persistence migration, stable per-building selection metadata, compact/deep text-state inspection, WALK collision, Plan presentation, and GLB export. Interiors remain intentionally deferred by the exterior specification.

## Particle Physics Labs District

The south-eastern perimeter Particle Physics Labs District is a fifteen-building, surface-only exterior campus organized as a physical visualization of event tracks, detector layers, probability fields, symmetry breaking, interference, and curved spacetime. It deliberately contains no accelerator, beam hall, magnet hall, or accelerator-access structure.

- The central interaction zone joins the twelve-sector **Conventus Orbis** convention ring and open Interaction Court with the floating Higgs cube **Scalaris**, braided **Chromodynamic Court**, moire-screened neutrino institute **Oscilla**, and subtly mismatched twin towers of **The Asymmetry House**.
- The computational and operational arc places **Chronos Relay**, **The Event Loom**, and **The Lattice Citadel** on curved data routes leading to **The Signal Coast Archive**, whose basalt storm barrier, wave canopy, twin sentinels, and exposed data conduits form the fortified Data Coast.
- The low-signal garden groups incomplete black-ring **Noctis**, cruciform **Symmetria**, and the six isolated volumes beneath **The Quantum Silence Pavilion** with sparse landscaping and embedded fibre-optic points.
- The northern theory ridge progresses from crystalline **Amplituhedron House** through the seven displaced regimes of **The Renormalization Tower** to the dark-to-pale expansion of **Genesis Spiral**.
- Event Track Promenade, Theory Ridge Path, Data Coast Service Road, Probability Field Spine, four curved operational links, and fifteen exact approaches form 23 grounded routes. Shared primitive geometry, instanced facade/landscape fields, low-segment curves, HLOD/full-island batching, selective animation, and sparse linear lighting keep the district performance-conscious while preserving every building's authored silhouette. Interiors remain intentionally deferred by the exterior specification.

## Industrial District Labs

The southern perimeter Industrial District is a fifteen-facility production landscape arranged around the Production Meridian. Blackened steel, basalt, soot-stained ceramic, white process vessels, amber guidance light, and exposed pipe-and-conveyor infrastructure distinguish it from the neighboring research campuses.

- **Shift Meridian**, **Continuous Works**, **Black Kiln**, **Vacuum Casting Cathedral**, and **Metamaterial Loomworks** form the logistics, continuous-production, induction, vacuum-casting, and precision-fabrication front.
- **Cryogenic Forming Plant**, **Additive Megafabrication Yard**, **Autonomous Microfactory Hive**, **Biogenic Materials Foundry**, and **Machine Genesis Hall** expose their forming ports, gantry printers, cellular production units, bioreactors, machine datum grids, and calibration doors to the main works route.
- **Destructive Testing Monolith**, **Platform Zero**, **Thermal Recovery & Process Power Station**, **Closed-Loop Reclamation Works**, and **Building Ø** complete the heavy-test, rail-logistics, energy-recovery, reclamation, and classified perimeter sequence.
- Production Meridian, the credential route, seawall loop, five crossings, fifteen exact approaches, seven enclosed conveyors, eighteen pipe-rack spans, and Platform Zero's rail fan form the district circulation and process skyline. The previous automatic industrial building is preserved as a relocated **Legacy Automatic Works Annex**, while its coastal railway connection remains in its canonical alignment. The authored package participates in HLOD streaming, revision-16 persistence migration, selection, deterministic process animation, deep text-state inspection, WALK navigation, and GLB export.

## Astronomy / Astrobiology Labs District

The south-western outer-middle ring is a fifteen-building dark-sky campus whose scientific gradient progresses from precision astronomy, time-domain observations, multi-messenger coordination, radio cosmology, space weather, metrology, and planetary defense toward biosignatures, ocean worlds, origins of life, protected samples, extremophiles, alternative biochemistry, and planet-forming disks.

- **The Coronagraph Crown**, **The Chronos Array**, **Concordance Spire**, **Hydrogen Horizon House**, and **The Heliomagnetic Bastion** establish the precision-observation edge with aperture petals, robotic telescope capsules, braided messenger shafts, a calibration antenna field, and structural magnetic-field arches.
- **The Parallax Foundry**, **Asterion Shield**, **The Noctis Signal Vault**, **The Aether Spectrum Gardens**, and **The Cryocean Institute** form the engineering, planetary-defense, anomalous-signal, exoplanet-atmosphere, and ocean-world transition through an isolated metrology spine, impact court, conductive cage, atmospheric shells, and pressure-split ice plates.
- **Genesis Ventworks**, **The Aegis Exomaterial Sanctuary**, **The Extremis Analog Ecologies Campus**, **The Chirality Ark**, and **The Protostellar Loom** complete the astrobiology arc with mineral chimneys, nested contamination shells, five environmental pods, opposed molecular crescents, and asymmetric planet-forming spiral arms.
- The black-basalt **Ecliptic Walk**, five crossings, **Orrery Court**, Dark-Sky Service Route, orbital inlays, and fifteen exact approaches form 21 grounded routes. The 1,433-mesh, approximately 143,000-triangle package has zero facility-envelope overlaps or sector violations, uses shielded red maintenance lighting, and participates in HLOD streaming, revision-14 persistence migration, text-state inspection, WALK navigation, selection, and GLB export. Interiors remain intentionally deferred by the supplied exterior specification.

## Inorganic Chemistry Labs District

The eastern outer-ring Inorganic Chemistry Labs District is a fifteen-building exterior campus whose basalt, ceramic, metal, salt-glass, and selective-emission palette turns mineral lattices and inorganic process systems into architecture.

- The Crystal Genome Foundry, Monatomic Catalyst Spire, Halide Ion Citadel, Breathing Framework Ark, and Solar-Fuels Leafworks establish the discovery, catalysis, solid-electrolyte, porous-framework, and photoelectrochemical research front.
- The Nitrogen Triple-Bond Forge, F-Block Containment Monastery, Lanthanide Cascade Refinery, Polyoxometalate Basilica, and Quantum Oxide Terraces translate mechanochemistry, restricted f-element work, rare-earth recovery, metal-oxide clusters, and epitaxial quantum materials into distinct process forms.
- The Megabar Diamond-Anvil Tower, Molten-Salt Thermal Keep, Biomineral Hybrid Conservatory, Carbon Mineralization Ramparts, and Valence Nexus and Coordination Crown complete the pressure, thermal, bioinorganic, mineral-storage, and coordination-chemistry program.
- Valence Avenue, the Stoichiometric Loop, Crystal Axis, F-Block Passage, four service links, and fifteen exact approaches form 23 grounded WALK routes. The 1,530-mesh package stays inside its outer-ring sector with zero facility-envelope overlaps and participates in HLOD streaming, project persistence, deterministic exterior animation, selection, text-state inspection, and GLB export. Interiors are intentionally deferred by the exterior specification.

## Biochemistry Labs District

The east-southeastern Biochemistry Labs District is a ten-building exterior narrative organized along the curving **Reaction Gradient**. Pale molecular architecture at the inner Genomics/Molecular Biology edge becomes progressively darker, heavier, and more mechanical toward Organic and Inorganic Chemistry.

- **Aminoform Foundry** folds three architectural protein chains around a binding-pocket entrance, residue-contact fins, engineered active sites, a suspended ligand, and high molecular-bond bridge.
- **Cryostratum** layers three vitrified specimen shells inside a black-water vibration moat, beneath a floating canopy and ringed cryogenic capsule tower with visible storage vessels and exhausts.
- **Metabolome Atlas** stacks five displaced tissue-section terraces around the Flux Field, analytical pixels, a reflective skybridge, and three instrument-like service towers.
- **Vesica Genesis** connects seven budding translucent protocells through six molecular-pore bridges above a signalling pool and disc approach.
- **Evozyme Loop** exposes four design-build-test-learn circuits, modular facades, skylight rings, four transfer towers, eight autonomous sample carriers, and a kinetic feedback portal.
- **Coacervum** merges five condensate masses beneath a rain-and-mist canopy beside a droplet basin, phase-separated satellites, drifting metallic condensates, and dissolving-ring observation mast.
- **Glycan Cipher** rises as a smoke-glass trunk wrapped by ten sugar-ring exoskeleton tiers, with five hierarchical branches, terminal glycan modules, and branching crown.
- **Proteostasis Citadel** holds an ordering cylindrical chamber inside two monumental chaperone rings, radial bridges, regulated louvers, and three folding/sorting/recycling wings.
- **Chronocatalysis Spire** separates two prismatic reaction-coordinate halves with a mirrored slit, logarithmic time bands and optical fins, state bridges, and a suspended transition crystal.
- **Ferrum Vita Forge** forms the dark industrial edge with a ribbed cathedral hall, four cell-free cascade stages, exposed cofactor pipes, three polyhedral metallocluster towers, catalytic entrance, and energy-recovery skyline.
- Three molecular flux traces, four district-interface links, one outer utility spine, eight reaction plazas, ten exact approaches, 30 sequence fields, six microfluidic channels, and 14 environmental samplers complete the district. The 1,287-mesh package has zero facility-envelope overlaps or sector violations and supports grounded WALK traversal, deterministic night systems, HLOD streaming, revision-8 persistence migration, text-state inspection, selection, and GLB export. Interiors remain intentionally deferred by the exterior specification.

## Molecular Biology Labs District

The Molecular Biology Labs District is a ten-facility exterior campus organized around the **Molecular Meridian**, with a skyline that progresses from low molecular landscapes through integrated mid-rise complexes to three vertical research landmarks.

- **Low molecular landscapes:** the seven translucent protocells of the Protosphere Complex, the braided Molecular Automata Loom, and the glacier-covered Cryptobiosis Vault.
- **Integrated complexes:** Genesis Forge's paired transcription wings, Asterion's three extraterrestrial-environment wings and tilted analysis disc, the host-and-organelle Symbiogenesis Arc, and the five-wing Morphogen Exchange.
- **Vertical landmarks:** Xenocodon Bastion's chiral containment monoliths, the chromatin-wrapped Palimpsest Tower, and the Darwin Engine's twelve evolving strata.
- The Molecular Meridian, paired interaction arcs, triplet branches, five plazas, and ten exact approaches form one grounded WALK network. Seventeen embedded information-light lines and 24 sensor landscapes communicate the district's scientific systems without conventional signage.
- The complete campus remains inside its middle-ring sector and supports normal selection, HLOD streaming, project persistence, deterministic animation, text-state inspection, and GLB export. Interiors are intentionally deferred by the exterior masterplan.

## Academic District instructions

Select **Academic District — Libraries & Theoretical Labs** in the Atlas, then use Explore or Walk to follow the leaf-strewn processional path through the Blackwood gate. Academic paths are rough earth/gravel dressings only 6 cm above terrain, with consistent 4.2 m secondary walks and a 5.8 m ceremonial avenue; the former raised steel-grey slabs and 3.4 m Great Hall plinth are gone. One connected network links the live thresholds of all fourteen facilities through six named routes: Processional Avenue, West Service Walk, Library Walk, Science Walk, South Transverse Walk, and East Canal Walk. Disconnected entrance stubs, the central five-spoke starburst, decorative lawn crosses, and the long diagonal chapel strip have been removed. The Processional Avenue now makes a broad symmetrical crescent around the monumental fountain before returning to the Great Hall axis. The gate is laid out to frame the central clock tower; Old Science Court, Chapel Close, Marlowe Courts, and the Blackwater Canal branch from the central quadrangles.

- In **Edit**, all fourteen named facilities appear as individual **Academic building** entries in the Atlas. Select a façade or its Atlas entry to identify the building and attach its own gizmo; name, scene label, description, position, rotation, scale, visibility, collision, colors, patterns, reset, Undo, save/reload, interior design, and GLB export operate on that facility without selecting the whole district. Nearby facility labels appear only in Edit to keep Explore and Walk uncluttered.

- Academic entrance cards, bells, reading-room light toggles, campus-map actions, gate controls, and other special object interactions are temporarily disabled in Walk. Ordinary movement, collision, exterior exploration, and automatic inside-building interior visibility remain active.
- The main gate still follows its time-of-day presentation, but its manual interaction is disabled with the other special object actions.
- The processional avenue connects the gate to four broad worn-stone Great Hall steps, an open Gothic arch, and a continuous walkable interior. Its fountain-safe crescent, tree rows, and deliberate canopy gaps retain the clock-tower sightline while keeping the gate, steps, entrances, and monument clear. Thirty-two human-scale vintage benches with aged-oak slats and cast-iron scroll ends are distributed through parks, courts, the canal edge, and the open avenue.
- The former **Gaslight Reading Courts** plaza now contains **The Well of Infinite Knowledge**: a 14 × 11.6 m asymmetrical polygonal basin and 10.8 m vertical composition of black stone, cantilevered planes, radial measurement channels, floating ceremonial platforms, an original standing Seshat, a structural infinity loop with restrained amber inlay, and a broken astrolabe-like ring. Dark mirror water, thin controlled sheets, drainage, scientific engravings, patina, mineral traces, moss, and rain-darkened materials keep its contemporary geometry tied to the historic campus.
- The Well's archival controls and inspection cameras remain authored but are hidden and inactive while special interactions are disabled.
- Save checkpoint / Restore checkpoint preserves the Well's scene, water, light, engraving, material, restoration, cutaway, grid, ring, exact camera projection, and quality choices. Three fountain quality tiers share instanced channels, markers, platforms, engraved details, and water elements with close-detail culling and three statue LODs; generated resources and quality-specific shadow targets are disposed or reallocated before a static scene rebuild.
- A tall, visually permeable Collegiate Gothic boundary follows the complete Academic sector: the inner ring-road arc, both biodome avenues, and the coastal railway edge. Its 708 instanced bays use crested carved-stone piers, blackened iron bars, pointed arches, quatrefoils, and botanical motifs. The existing Blackwood gate remains the main inward entrance; ivy-clad brass-signed garden openings and their earth paths now overlap the Tundra and Desert radial arterial surfaces exactly, and an always-open monumental gate continues the canal bridge path to the rear railway.
- The 79-tree historic arboretum uses all 15 requested species in setting-specific groups: ancient English oaks and horse chestnuts occupy quadrangles; lindens and London planes line the ceremonial avenue; copper beeches frame libraries and administration; English yews, Irish yews, holly, and hawthorn shelter the chapel and graveyard; cedars of Lebanon stand inside the professors' garden; Scots pines surround Halley Observatory; willows and alders follow the canal and damp ground; European beeches form boundary groves and secluded walks; and rowans soften the Marlowe residential courts.
- Every logical tree retains editable procedural controls for structural variant, age, canopy density, leaf retention, moss, restrained ivy, deadwood, lean, and wind exposure. Veteran specimens can combine thick irregular trunks, exposed roots, pruning scars, hollow sections, dead secondary limbs, asymmetric crowns, and layered bark without forcing younger or historically introduced species into implausibly ancient forms.
- Campus audio is muted by default. Use **Audio muted** in the bottom layer bar to opt into low-volume synthesized wind, rain, controlled fountain flow, mechanical pump hum, restrained ring resonance, and bell audio; no loud audio autoplays.
- The Weather selector in the standalone toolbar **Atmosphere** menu includes four district presets: **Late-autumn after rain**, **Overcast afternoon**, **Rainy dusk**, and **Foggy night**. Each coordinates sky, fog, precipitation, time of day, and restrained warm windows. Autumn trees use a dedicated seven-tone dark-green, olive, copper, russet, ochre, grey-brown, and muted-gold palette with full, thinning, and nearly bare crowns. Wet leaf collections accumulate around walls, drains, benches, exposed roots, cloisters, and residence bicycle racks instead of appearing as one uniform carpet.
- Canopies and secondary branches move subtly with deterministic, asynchronous phases. Wind response is species-specific and exposure-aware: flexible willows and rowans move more than veteran oaks, while yews, holly, cedar, and Scots pine remain comparatively restrained.
- Choose **Low**, **Medium**, or **High** in Graphics. Low limits pixel ratio and disables shadows, Medium keeps a balanced presentation, and High restores the maximum pixel ratio plus the single sun shadow. Expensive live updates pause while the tab is hidden.
- Arboretum trunks, branches, crown lobes, roots, defects, moss, ivy, and leaf deposits share instanced procedural kits and switch between near, mid, and far LOD tiers. WALK collision uses compact per-trunk barrier segments rather than district-spanning instanced-mesh bounds, so paths and entrances remain usable. GLB export temporarily selects the near-detail tree representation so Blender receives the authored trunks, branches, roots, and defects rather than the camera's last runtime LOD.
- Use **Debug** in the layer bar to show Academic District collision volumes in green, scene light positions in cyan, and live mesh/geometry/triangle/draw-call/texture statistics. Debug helpers are presentation-only and excluded from GLB export.

The building/history configuration is [src/data/academicCampus.ts](src/data/academicCampus.ts). `location` values use campus axes rather than world compass coordinates: the first value runs tangentially across the district wedge and the second runs radially from the island centre toward the canal. Editing a record updates the model, campus map, entrance card, and text snapshot together.

### Academic component hierarchy

```text
Academic District
├─ Main Entrance — gatehouses, porter lodge, notice board, iron leaves, open avenue
├─ Gothic Boundary — crested stone piers, permeable iron tracery, biodome gardens, railway gate
├─ Central Quadrangles — old lawn, entrance-linked walks, cloisters, scholar statue, reading courts
├─ Scholarship — Cerebrum Externum, Wren, Humanities, Theoretical Sciences, lecture hall, archive
├─ Ceremonial — clock-towered Great Hall, chapel/graveyard, dining hall/kitchen chimneys
├─ Old Science Court — Halley Observatory, Faraday building, instruments and inscriptions
├─ Residential — Marlowe ranges, small courts, bicycles and secluded laundry
├─ Well of Infinite Knowledge — Seshat, infinity loop, astrolabe ring, channels, platforms, cutaway and LOD
├─ Arboretum — 15 historic species, editable veteran defects, species wind, near/mid/far LOD
├─ Landscape — lawns, clipped hedges, ivy, wet fallen leaves, canal, bridge, reeds, boathouse
├─ Service — boiler court, delivery alley, coal/service doors, crates, pipes and sheds
└─ Hidden Discoveries — archive door, Rook Alley, lit basement/map room, blocked tunnel, raven
```

The principal optimization choices are shared unit geometries and cached procedural materials; cullable instanced Gothic fence bays, tree kits, leaf litter, windows, columns, ivy, vintage benches, and fountain repeats; spatial near/mid/far arboretum and monument LOD; emissive windows instead of one real-time light per room; tightly limited shadow-casting lights; precise authored fence, wall, trunk, basin, and plinth segments instead of aggregate decorative-mesh collision; and presentation-only debug/audio systems. Seeded albedo/height patterns give limestone staggered ashlar courses, damp streaks, pits, and lichen; brick gets mortar, soot, and efflorescence; slate gets overlapping chipped rows; oak and arboretum bark families get layered grain and relief; and the earth paths tile at a stable physical scale without downloaded textures.

## Import meshes

Choose **Import**, select the island location where the building should stand, and then choose the GLB, GLTF, OBJ, or STL file. A cyan/magenta marker previews and confirms the placement; press `Escape` or cancel the file picker to abort. Dragged exterior files use the same click-to-place step. Multiple files can be imported in one pass and are arranged around the selected point. Imports made while an Interior Design room is active retain the room-scale placement workflow.

| Format | Behavior |
| --- | --- |
| `.glb` | Preferred self-contained format; hierarchy and PBR materials are retained where supported. |
| `.gltf` | Supported. Drag the `.gltf` and any referenced `.bin`/texture sidecar files together so relative references can be resolved in the browser. |
| `.obj` | Geometry is imported; a separate MTL workflow is not currently provided. |
| `.stl` | Geometry receives a neutral physical material and generated vertex normals. |

An imported asset is centered on X/Z and grounded from the bottom of its bounding box. In Landscape it is fitted to roughly 8 world units and added near the current selection; inside Interior Design it is fitted to furniture scale and parented to the active building. Imported assets can be selected, transformed, hidden, reset, deleted, included in the next GLB export, and treated as obstacles in Walk mode. Importing is local to the browser; files are not uploaded.

## Export GLB and open it in Blender

### Production export (complete island, separate GLBs)

Click **Production** for the Blender handoff. Choose a parent folder when the
browser asks; SynthViewTopy creates a timestamped `YouTopy_Production_*` folder.
On browsers without folder-write support, the same folder tree is delivered as
one ZIP download.

Production export temporarily forces all 35 district and six biome detail
packages resident, mounts the complete Cerebrum Externum interior, selects the
highest authored export detail, and writes separate GLBs for:

- island terrain and the Blender PBR ocean;
- transit/coastal railway, Alpine logistics port, cyber-city bridge, and city;
- every district (one GLB per district) and every climate dome (one GLB per dome);
- imported/Design Studio assets, editable interiors, and global lighting when present.

The package also contains `00_PRODUCTION_MANIFEST.json`, the matching editable
project state, `README_BLENDER.txt`, and `import_youtopy_production.py`. Run the
Python script with `blender --python import_youtopy_production.py`, or import all
GLBs through **File > Import > glTF 2.0**. Component roots are already baked to
metres and world-positioned, so do not recenter or apply an additional scale in
Blender. Runtime streaming visibility is restored when export finishes or fails.

### Quick single-file export

1. Click **Export scene**. The browser downloads `YouTopy_Lab_Island.glb`.
2. In Blender, choose **File > Import > glTF 2.0** and select that file.
3. Use the Outliner to work with the named `LAB_ISLAND__BLENDER_EXPORT` hierarchy and its district architecture, terrain/biomes, transit/bridge, cyberpunk city, and imported-asset collections.
4. The design scale is **1 world unit = 10 metres**. glTF/Blender will initially interpret one exported unit as one metre; for real-world dimensions, scale the imported root hierarchy uniformly by `10`, then use **Object > Apply > Scale**.
5. Save as `.blend`, or use Blender's exporters to continue into other DCC and engine formats.

Only visible objects under the export root are written to GLB. Hidden districts/assets are intentionally omitted. The export adds a Blender-compatible PBR ocean fallback and directional sun; editor labels, selection bounds, transform gizmos, and the live shader sky/water presentation layers are not included.

### Editable project JSON

Hold **Shift** while clicking **Export scene** to download `YouTopy_Lab_Island.project.json` instead of GLB. This JSON records all definitions and current object transforms, visibility, accent colors, editor mode, weather/time/season state, camera position, the Well's interactive state, scale metadata, and source-sketch metadata. It is useful for versioning or a future round-trip editor workflow; the current UI exports this JSON but does not yet import it.

## Architecture

| Location | Responsibility |
| --- | --- |
| `index.html` | Application shell, Atlas, Inspector, mode switch, layer controls, and import/export actions |
| `src/main.ts` | UI bindings, keyboard controls, Inspector synchronization, import/export workflow, and app startup |
| `src/config/island.ts` | Shared island radius, plan projection, regular-hex/biome coordinates, ring-road radii, surface height, and Walk dimensions/speeds |
| `src/data/districts.ts` | Declarative masterplan: IDs, labels, rings, positions, footprints, heights, archetypes, palettes, and descriptions for all 35 districts and 6 domes |
| `src/data/districtCampusPlans.ts` | Description-specific facility, object, and biome-ecology programs used by the procedural population layer |
| `src/data/academicCampus.ts` | Editable Academic District building names, dates, histories, locations, interior flags, hidden details, and weather preset catalog |
| `src/data/academicFountain.ts` | Editable Well title, dedication, exact dimensions, scientific symbols, materials, scenes, cameras, restoration modes, quality tiers, water behavior, and interactions |
| `src/world/IslandWorld.ts` | Three.js scene lifecycle, camera/selection/edit/walk mode coordination, layers, day/night, mesh loaders, GLB exporter, and project JSON exporter |
| `src/world/WalkController.ts` | Pointer-lock mouse-look, keyboard movement, grounding, semantic surface sampling, collision checks, and inspect interaction |
| `src/world/editorAssets.ts` | Exterior/interior Design Studio catalog, GLB-safe procedural asset meshes, and reusable cutaway room shells |
| `src/world/procedural.ts` | Seeded procedural district and biome geometry/material generation |
| `src/world/securityDistrict.ts` | Fifteen-facility Aegis Arc exterior, curved security roads, embedded lighting, plazas, transparent landscaping, and district metadata |
| `src/world/molecularBiologyDistrict.ts` | Ten-facility molecular-biology exterior, Molecular Meridian circulation, interaction plazas, information-light network, sensor landscapes, and deterministic scientific animation |
| `src/world/inorganicChemistryLabsDistrict.ts` | Fifteen-facility mineral-and-lattice Inorganic Chemistry exterior, Valence Avenue circulation, selective node lighting, process machinery, and deterministic scientific animation |
| `src/world/industrialLabsDistrict.ts` | Fifteen-facility Industrial production landscape, Production Meridian, rail fan, pipe and conveyor skyline, deterministic process animation, and relocated legacy annex |
| `src/world/particlePhysicsLabsDistrict.ts` | Fifteen-facility Particle Physics exterior, central convention ring, event-track circulation, low-signal garden, northern theory ridge, fortified Data Coast, and deterministic data pulses |
| `src/world/residentialEverHourDistrict.ts` | Integrated 36-building opaque cyberpunk-neon Residential Scientists and 23-building Ever Hour exteriors, including sixteen scientist-apartment ensembles and The Ever Hour flagship hotel, with organic deterministic placement, a slim Continuum Walk, cornered neighborhood lanes, a green-pocket weave, ten public landscapes, separated service lanes, and operating/light/noise gradients |
| `src/world/entertainmentDistrict.ts` | Twenty-building Luminous Crescent exterior, four protected intensity/ecology bands, Lumen Boulevard, open-air Halo Walk, integrated architectural signage, reflecting water, luminous landscape, and deterministic light/kinetic systems |
| `src/world/financialFundingDistrict.ts` | Fifteen-building Financial/Funding/Convention exterior, three-zone masterplan, grounded promenades and approaches, direct convention transit, enclosed moving walkway, institutional landscaping, integrated signage, and restrained operational animation |
| `src/world/computationalBiologyLabsDistrict.ts` | Ten-facility Computational Biology exterior, Inference Spine circulation, validation landscapes, scale transitions, and deterministic scientific signals |
| `src/world/academicDistrict.ts` | Reusable Gothic building shells, furnished interiors, gate, quadrangles, garden, canal, service areas, hidden discoveries, semantic access, and optimization metadata |
| `src/world/academicFountain.ts` | Modular Well of Infinite Knowledge geometry, Seshat/infinity/ring sculpture, procedural materials, water animation, camera/scene modes, LOD, collision, restoration, debug, state, and resource disposal |
| `src/world/academicSurfaceTextures.ts` | Cached deterministic limestone, brick, slate, oak, and leaf-strewn path albedo/height patterns |
| `src/world/academicAudio.ts` | Opt-in synthesized campus wind, rain, fountain flow, pump hum, ring resonance, and chapel-bell audio graph |
| `src/world/environment.ts` | Island shell, landscape, ocean/sky presentation, transit rings, bridge, and cyberpunk skyline |
| `src/style.css` | Responsive editor interface and scene-label styling |

For masterplan changes, start in `src/data/districts.ts`. Definitions are stable, named records rather than baked geometry, so positions, footprints, heights, labels, colors, and archetypes remain easy to revise. The five annular bands align to six shared road-bounded wedges; rings with seven named programs let two asymmetric campuses share one cell without introducing another visible delimiter. `src/data/districtCampusPlans.ts` assigns every program its own facilities and objects, while `src/world/procedural.ts` distributes them asymmetrically across each district cell. `src/world/districtRoadNetwork.ts` then normalizes authored streets, closes generic collector loops, and plans obstacle-aware graded handoffs to the ring arterials. The Academic District remains a reusable multi-mesh collegiate-Gothic kit with precise WALK collision segments and semantic access routes.

## Coordinates and scale

- Origin: the central megabuilding/core
- `+X`: east; `-X`: west
- `+Y`: up
- `+Z`: south; `-Z`: north
- Scale: 1 world unit = 10 metres
- Island: exact pointy-top regular hex with circumradius 552 world units
- North-to-south height: 1,104 world units = 11,040 metres
- East-to-west width: `sqrt(3) x 552` world units, approximately 956 units = 9,560 metres
- District source projection: the original sketch coordinates are unwarped with `X x 1.2` and `Z x 1.8`
- Biome dome centers: exact pointy-hex directions at radius 456 world units
- District ring-road radii: 84, 126, 177, 240, and 309 world units
- Original sketch boundary radii: 14, 21, 29.5, 40, and 51.5 world units before the 6x masterplan expansion
- Three continuous radial roads connect opposite biome domes through the origin, producing the six visible spoke boundaries used with the concentric roads

The two North City holograms have original Asian feminine portraits with independent blinking and gentle head turns, nods and tilts. Their long spectral dresses continue to flow in the wind. Reduced-motion mode freezes the animation. Review and motion previews are documented in `docs/north-city/revision-10-reviews.md`.

North City hologram faces now follow the supplied photographic portrait, with detailed swept-back hair, real blinking and gentle head motion. Revision 11 realism review: 8.3/10 after two rounds; provenance and limitations are in [the revision record](docs/north-city/revision-11-reviews.md).


O’s City Apartment now has one uninterrupted panorama beside a left tilt-and-turn window. Use **Left city window** for Closed, Fully open or Kippöffnung; press **H** to show or hide apartment controls. The operating sash sits above fixed lower glazing to clear the bed. The west TV is centred along the square bed, and 24 city interior variants mix warm/cool light, dark rooms, blinds and occasional neon. [Revision 13 review and verification](docs/north-city/revision-13-brief.json): independent realism accepted at 8.3/10 in one round. The 100-image Snapshots archive remains the earlier revision-12 capture.

O’s City Apartment offers all eight island weather modes, including four **Dark Academia** presets, plus overcast and snow. Choose **Sound for this weather** below **Left city window**: 70 distinct local recordings provide at least ten choices per weather, with each selection remembered independently. Open or tilt the window to hear the city; closing fades it to silence. **Use your own sound** accepts audio up to 25 MB and saves it privately in this browser, with a session-only fallback when storage is unavailable. [Weather, audio behavior, credits and verification](docs/north-city/weather-audio-library.md).


O’s City Apartment has full rounded wall pillows supported on fitted sheet, with compressed bases and a duvet that ends at their fronts. The original hollow side profile and detached corner traces are corrected. [Focused bedding research, reviews and validation](docs/north-city/revision-15-reviews.md): independent scores8.4→8.7→8.8/10 across the three permitted rounds. The final8.8 is below the requested9/10; seam grooves, pointed lower toes and the fitted duvet outline remain documented visual limits.


O’s City Apartment now has seven smaller puffy cat cushions in front of and between the four large pillows opposite the TV. Original blue/magenta abstract cat prints echo the city lights; plain cotton backs and compressed bases retain depth. The duvet ends in front of the added row. [Focused revision16 review and checks](docs/north-city/revision-16-reviews.md): independent8.8/10 accepted against8; no whole-room9 claim.

The island and North City apartment offer independent **Season**, **Time of Day**, and **Weather** choices: all 160 combinations remain available, including winter rain and summer snow. In the apartment, Season is above Time of day in the right-hand controls; press **H** if those controls are hidden. The apartment remembers all three selections. Seasonal lighting follows a shared speculative temperate northern-coast baseline for year 1,000,000 AD. Apartments and Synthetic Shore share the natural walking lens. [Behavior, research and validation](docs/environment-camera-2026-10-15.md).
