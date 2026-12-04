# Provenance (written for this package)

The project had **no `.kiro` folder** before this package, and no Kiro specs, hooks or steering from earlier work were found. Everything in this `.kiro/` folder was created during the packaging run:
- `steering/packaging-verification.md`: the rules used for this package
- `specs/kiroween-review-08/`: the requirements, the tasks with their real results, and the SHA-256 list of the app files
- `development-evidence.md`: a retrospective, written now, of the before/after implementation evidence with file and function anchors

## How the game was built (from what is in the code)
- **The owner:** invented the game and its stages, chose what to keep, and playtested in Safari. The owner's stage briefs and independent QA reviews were prepared with help from ChatGPT and Codex; their bug reports drove the fixes.
- **Kiro (in Kiro IDE):** implemented the stages in the working project, and the code comments carry each stage's name as a marker. Markers found in this package include:
  - MH-HINT, MH-LATE-GUIDANCE and CURTAIN-ECHO (Mirror House)
  - FIRST-CHALK, TWO-CHANCES, KIOSK-CHASE-FINAL-05 and KIOSK-WALK-LIGHT-06 (Haunted House)
  - KIOSK-THREE-CASES and KIOSK-ENGLISH-HINT (standalone kiosk)
  - FINAL-CITY, KIOSK-LIVE-NIGHT-04 and DESK-MEMORY-SPAN-07 (the integrated city, the Night Desk and the return bridge)
- **Shared replay code:** `js/replay-core.js` is a copy of statements from the Mirror House echo recorder; its header gives the line references. In the game it records with `FCReplay.recordSample`, called from `city-night-desk/mirror/js/game.js` `perfTick()`. It plays back with `FCReplay.frameAt` and `FCReplay.echoRead`, called from the kiosks' `js/cases.js` `posesAt()`.
- **Kiro also wrote:** the Node checks, the README and these `.kiro` notes. No share of the work is given as a percentage.

The stage briefs were supplied by the owner in chat. They were not native Kiro specs, are not reproduced here, and are not claimed as Kiro's work.
