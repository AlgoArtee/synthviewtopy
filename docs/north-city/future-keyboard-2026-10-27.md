# Symbol keyboard and future-service bank

The projected keyboard retains the 105-key German ISO positions, QWERTZ letters, Ä/Ö/Ü/ß, punctuation and F-key codes. German/standard word legends on modifiers, navigation, Enter, space, system keys and the number pad are replaced by consistent vector symbols. The ten Japanese-inspired keys now show Japanese glyphs without romaji captions. Names remain available in hover/tap identification and room metadata.

Sixteen additional keys form a new pictogram row. These are fictional service legends for the room's worldbuilding, with descriptions of their imagined functions; interaction identifies the key rather than making external purchases, bookings or real agent launches.

| Key | Pictogram / imagined function |
| --- | --- |
| Agent swarm | Robot and linked nodes; spawn specialist AI helpers. |
| Mandatory Market | Amber shopping bag with an eye; employer-imposed commerce and compliance offers. |
| Hover-cab dispatch | Roof-beacon cab; request pickup at the building dock. |
| Drone courier | Quadcopter; rooftop delivery and parcel pickup. |
| Privacy shroud | Slashed eye/shield; conceal biometric telemetry. |
| Memory vault | Locked archive cylinder; store memory capsules. |
| Neural link | Head with a chip; pair a cognitive interface. |
| Spatial workspace | Framed wireframe cube; unfold augmented work surfaces. |
| Climate bubble | Cloud and air currents; personal microclimate. |
| Live translation | Speech bubbles; translated speech/signage overlays. |
| Credit wallet | Wallet and token; civic credits and corporate allowances. |
| Telepresence | Avatar in a portal; remote holographic visits. |
| Clinic drone | Medical cross and beacons; in-world clinic support. |
| Orbital uplink | Ringed planet/arrow; satellite and off-world channels. |
| Dream recorder | Crescent and stream; capture nocturnal ideas. |
| Emergency disconnect | Rose power/octagon; sever remote and neural links. |

The total is 131 keys. A single 3840 × 1472 texture uses 16× anisotropy and hand-drawn vector pictograms. The 1.06 × 0.38 m projection stays 4.5 mm above the desk, with 45 mm front and 225 mm touchpad clearances. Hover identification respects opaque scene geometry and only casts the more expensive scene ray over the two special rows. Touch identification remains visible after finger lift and clears on the next interaction. Owned tooltip listeners/DOM are removed with the room.

Validation: production build passes. Actual overhead/chair-eye/workstation and native-texture captures were inspected. Mouse hover identifies agent swarm/orbital uplink, touch identifies Mandatory Market/hover-cab/Japanese keys, and an ordinary letter clears the description. The initial touch pointer-leave dismissal was corrected before final capture. No browser/WebGL errors. The installed game client's screenshot/state was inspected: ready=true, environmentPending=false, symbolic modifiers and 105 + 10 + 16 = 131 keys reported, with no client error artifact. All test browsers closed. No new formal scene grading for this projection/legend refinement.

Evidence: `output/north-city-future-keyboard/final/` and `client/`.
