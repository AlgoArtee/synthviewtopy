# Original Data Mall residents join the visit cycle

The mall's original 42 gallery residents now leave at random times, spend 15–45 real minutes on the plaza, and return to their own browsing areas. Subsequent indoor stays last 2–3 real hours. They join the established 20 plaza visitors, giving the mall 62 distinct participants.

The same 42 instanced bodies, heights, clothing and skin colors render throughout each trip. There is no second outdoor copy. Browsing pauses while a resident is away, then resumes from their own gallery position after returning. The existing 106 standing/seated plaza and park identities remain intact.

## Circulation

- Initial departures are scattered across the next 90 minutes, with one early departure after 20–40 seconds. Later cycles alternate random indoor and plaza stays.
- Thirty gallery lift portals serve the three browsing areas on each of the ten floors. Two ground-level lobbies connect to the street doors. Lift doors use one extra instanced batch with 64 leaves.
- Residents walk into the lift cabin, remain concealed during the timed transfer, emerge in the ground lobby and walk through the existing automatic street doors. The reverse journey returns them to their gallery. The two original ground-lobby residents use the nearer street portal directly.
- Forty-two spaced plaza destinations avoid physical fixtures, the existing standing residents, walking circuits and the mall approach. Routes reserve clearance around these spaces.
- Shared lobby ownership queues the new residents with the existing 20 visitors. Waiting indoor visitors remain hidden until there is space to emerge. Outside the steps, residents release the lobby and can detour around crossing pedestrians.
- Gallery, cabin and street-step support is applied to the original rendered shoes. The new lift openings pass through actual glazing/background geometry.

## Timing and persistence

The `north-city-data-mall-residents-v1` save retains all 42 identities, destinations, deadlines, browsing locations and completed cycles. Existing plaza-visitor and Circuit Dive keys remain separate. Reload restores plaza residents at their saved destinations with their original return deadlines; interrupted transfers/travel resume from the relevant lobby or plaza. Reduced motion and hidden-tab handling pause travel. Changing scene-time presets preserves all real-hour deadlines.

## Verification

Final production build and **81 checks** pass:

- 20 actual-room resident-cycle checks: every one of the 42 reaches the plaza and completes a return to browsing; all original bodies are reused; plaza deadlines survive reload; return waiting, reduced motion, time presets, shared entrance spacing, feet, doors and phone layout pass.
- 27 existing mall visitor checks: the original 20 still enter, stay and return, with their identities, saved timing, physical doors, signs and supported steps retained.
- 23 Circuit Dive regression checks pass.
- 11 gallery movement checks pass, including 25,242 movement samples.

The resident-cycle captures observed at least 0.953 m separation between original mall residents and the other mall visitors, maximum shoe penetration below 0.000001 m, and zero street-door crossings before opening. Every original resident completed the first return cycle. Browser/WebGL/shader error lists are empty.

The installed original game client also passes with `ready=true`, 62 mall participants, all 42 original identities, a naturally starting lift departure and no error artifact. Final screenshots and JSON states were inspected.

Six final capture-review checks also pass. The stopped renderer's capture helper now waits for resize observers before drawing; the corrected phone canvas is verified nonblank. The updated phone entrance and upper-floor lift detail were visually inspected. All test browsers are closed.

Evidence: `output/north-city-mall-residents/final/`, `previous-mall-regression/`, `bar-regression/`, `gallery-regression/` and `client/`. The developer server remains at port 5178. Earlier local work is preserved; no new commit or push was requested.
