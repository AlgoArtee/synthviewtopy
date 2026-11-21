# Halloween festival — 2026-10-31

Halloween now carries through O's updated apartment, Circuit Market and Neon Loop Club. Enable it in **Weather station → Holidays → Halloween**. Time, weather and season remain as selected.

- Apartment: a miniature lantern on the fixed bookshelf replaces the desk pumpkin, keeping both laptop placements clear. Added an east reading-wall web/bat, doorway ghost and 36 amber/violet bulbs on the balcony's fixed outer rails. The café workstation, sliding bathroom door, folding wall table, pillows and movable chairs retain their controls and space.
- Plaza: twelve ribbed jack-o-lanterns supported on processor casings, four ghost projections, eighteen bat silhouettes, two raised festoons with 84 lights, and a festival sign. Static scenery uses six merged draw calls and no extra point lights.
- People: witches with pointed hats, pumpkin helmets, skeleton masks/ribs and vampires with collars/capes. Instanced attachments follow the real head and torso matrices of walking, standing, seated and club residents. Hidden venue visitors also hide attachments. Everyday coat colors return with Holidays → None.
- Club: six lanterns, two light strings, bat silhouettes and an entrance-lintel banner; amber sign/roof lighting, violet accents and projections. Halloween temporarily enables dancers and plaza/sky projections. Changing to None restores the previous crowd, projection intensity and music choices without writing seasonal overrides over those preferences.
- Sound: **Play creepy sounds** in the holiday controls starts the original synthesized wind, inharmonic bells, spectral glides and distant machinery. Volume and Stop are independent of the lounge radio. **Haunted Loop**, a new 104 BPM dark electro track with detuned glides and bells, is selected in the club during Halloween; use the club's Play control. Audio runs locally, has no downloads and never starts on reload. Switching tabs stops playback; daytime also stops club music.

Reduced motion freezes the existing holiday holograms and club motion while leaving the decorations visible. The new static lanterns do not flash.

Validation: final production build passes. All 24 Halloween runtime checks and all 20 existing club party regression checks pass without browser or WebGL errors. Checks cover native audio playback and signal, volume/Stop, finite synthesized samples and smooth loop endpoints, hidden costume matrices, exactly-once disposal, entrance-banner clearance, mobile layout, saved state, reduced motion, day/night behavior and restoration of previous preferences. The installed game client also reaches `ready=true`, `environmentPending=false`, with Halloween/plaza/costume/club state active and no error artifact. Test browsers were closed.

Initial runtime verification caught incompatible indexed/nonindexed decoration geometries; all static festival pieces now use a consistent format before merging. Screenshot inspection caught a banner covering part of the doorway, an entrance lantern in its passage and roof lanterns below the slab datum. The final banner clears the entrance, lanterns sit outside the passage and roof props use the actual 15.64 m roof support height.

Independent formal visual review round 1 accepted the scene at **8.2/10**, with no blocking findings. The detailed record is [halloween-festival-review-1-2026-10-31.md](halloween-festival-review-1-2026-10-31.md). Remaining visual limits are dark outer-plaza coat details, graphic hologram silhouettes and small banner subtitles at wide-view distances.

Evidence: `output/north-city-halloween/{final,club-regression,client}/`. Main check: `scripts/north-city-halloween-festival-check.mjs`; existing regression: `scripts/north-city-club-party-check.mjs`. No outstanding requested work.
