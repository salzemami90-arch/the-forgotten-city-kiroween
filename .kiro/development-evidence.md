# Development evidence: a retrospective written now (for kiroween-review-08)

Kiro wrote this note while packaging, after the work was done. It is not a historical Kiro spec. The stages were built from short briefs the owner supplied in chat. Those briefs are not native Kiro specs and are not reproduced here.

Each "before" below was checked against the working project's own recovery snapshots (`city-night-desk/_recovery/`). These are not shipped; the owner keeps them. Each "after" was checked against the shipped code. Paths are relative to this folder.

## The Night Desk moved to the Memory Room site (DESK-MEMORY-SPAN-07)
- **Before** (snapshot `pre-memory-span`): `js/world.js` POI `desk` was at `x:40.5, z:-71.6`, a booth north of the Haunted House.
- **After:** `city-night-desk/js/world.js` POI `desk` is `x:-10, z:-51.2`, the original Memory Room door (MEMR centre −10, −53.2).
  - The booth is built in `city-night-desk/js/carnival.js` `nightDesk()`.
  - E works within `DESK_R=1.8` m (`city-night-desk/js/story.js`).
- **The site was cleared for it:** the ferris wheel collider moved from `addBox(-8,-54,…)` to `addBox(-24,-54,…)` in `city-night-desk/js/world.js`.

## A return bridge you draw (DESK-MEMORY-SPAN-07)
- **Before** (snapshot `pre-memory-span`): `js/carnival.js` had no return span.
- **After:**
  - `city-night-desk/js/carnival.js` `returnStubs()` builds two broken stubs at z −52.
  - `C.buildReturn()` lays the drawn span and turns off `C.returnGates`, the colliders that closed the chasm lips.
  - The drawing and its gentle retries are in `city-night-desk/js/mend.js` `judge()`.
  - The Night Desk counter refuses entry until `Game.route.returnSpan` is set (`city-night-desk/js/story.js`).

## No remote entry to the desk (KIOSK-WALK-LIGHT-06)
- **Before** (snapshot `pre-walk-light`): `js/night.js` opened the desk with the N key or a HUD button.
- **After:** `city-night-desk/js/night.js` has no N key or button. The desk opens only from the counter interaction in `story.js`.

## Human until the light comes on (KIOSK-WALK-LIGHT-06)
- **Before** (snapshot `pre-walk-light`): `lantern/js/game.js` started with a hooded cloak over the skeleton (`sk.cloak.visible = true`). The cloak dropped during the cord scene.
- **After:**
  - `city-night-desk/lantern/index.html` loads the city's own player model, `../js/kit.js` (`Kit.avatar`).
  - `city-night-desk/lantern/js/game.js` shows it (`var hu = Kit.avatar(...)`) until `boneShown()`, which returns `S.lit > 0`. That is the tick the bulb first lights.
  - `__hh.snapshot().visual` reports which model is shown.

## Incidents captured from the real run (KIOSK-LIVE-NIGHT-04)
- **Arcade:** `city-night-desk/js/maze.js` `cabinetIncident()` and `incTick()`.
- **Mirror House:** `city-night-desk/mirror/js/game.js` `perfTick()`, using `FCReplay.recordSample`.
- **Haunted House:** `city-night-desk/lantern/js/game.js` `bellIncTick()`.
- **The run log:** `city-night-desk/js/night.js` collects them.
- **The desk:** `city-night-desk/desk/js/cases.js` `fromRun()` builds only the captured cases, and `posesAt()` drives both cameras with `frameAt` and `echoRead`.

## The chase score (KIOSK-CHASE-FINAL-05)
- `city-night-desk/lantern/js/game.js` `musicRisk()` feeds the ghosts' real suspicion into `city-night-desk/lantern/js/music.js` `M.setRisk()`.
- `M.state()` reports the risk, the smoothed level and the current layer.
