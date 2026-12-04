# The Forgotten City · The Night Desk

A small haunted carnival you play in the browser. You walk the fairground at night through an arcade, a mirror house and a haunted house. At the end, at **The Night Desk**, you investigate three things the cameras caught during *your own* run.

This folder holds two separate, offline builds:

| Folder | What it is | Start here |
|---|---|---|
| [`city-night-desk/`](city-night-desk/) | The full game: the walkable city route, the Mirror House labyrinth, the Haunted House lantern maze and the integrated Night Desk | [`city-night-desk/index.html`](city-night-desk/index.html) |
| [`investigation-kiosk-playtest/`](investigation-kiosk-playtest/) | The standalone investigation kiosk, with three fixed practice tapes | [`investigation-kiosk-playtest/index.html`](investigation-kiosk-playtest/index.html) |

Everything is local. There is no server, no network, no login and no camera or microphone. The music and sound are synthesized in the browser with Web Audio.

## How to run
1. Open `city-night-desk/index.html` directly from disk (a `file://` page). It was tested in Safari on macOS. Press **Start**; that click also unlocks the sound.
2. To try the kiosk on its own, open `investigation-kiosk-playtest/index.html`.

The only third-party code is three.js r158 (minified). It is used only by the game: `city-night-desk/vendor/`, `city-night-desk/mirror/vendor/` and `city-night-desk/lantern/vendor/`, each with its licence text, `THREE-LICENSE.txt`. The standalone kiosk draws with the 2D canvas and needs no third-party code. See [Licence](#licence) below.

## Controls (city)
- **Move:** W A S D or the arrow keys; **Shift** to run.
- **Look:** drag with the mouse or a finger.
- **Use:** **E** on whatever is in front of you.
- **Map and journal:** **M**, once the arcade has given you the torn map.
- **Sound:** **U** or the Sound button toggles sound for every scene.

Each attraction lists its own controls on screen:
- **Mirror House:** tap **E** to take the wheeled mirror's frame. While holding it, ← / → turn and A / D slide. **R** records an echo, **Space** replays it. Hint, Show me how and Skip puzzle are buttons.
- **Haunted House:** W / S walk, A / D turn, **E** uses things, **F** opens or hoods the lantern, **H** gives a hint, **M** toggles music.
- **Night Desk:** drag the time lever, or use ← / → (with Shift for 1 s steps). **Space** plays and pauses, **1** and **2** switch cameras, **P** pins the moment on screen, and the stamp button submits the report.

## The route
1. **The Gate** and **The Arcade.** Collect three ticket fragments while a shadow hunts you. Then the rule flips: the cabinet's EXIT is a lie and the shadow guides you out. You get the torn map.
2. **Broken Bridge.** Draw the missing rail with the mouse and ride the cart across.
3. **The Mirror House.** Four tricks:
   - a curtain your reflection walks through
   - an echo that holds a crank
   - a wheeled mirror that aims a golden span
   - an echo that holds the span while you cross

   Then step outside.
4. **The Haunted House.** Ring the bell engraved HAUNTED and answer the screen (HELLO HAUNTED). Pull the light cord and become a skeleton. Carry a hooded lantern: its light turns your hand human but makes the ghost staff suspicious. Open the palm reader, take the brass key and leave by the exit.
5. **The return bridge.** Follow the trail west. At either broken stub, press **E** and draw the missing piece from one glowing end to the other. Then walk across. The Night Desk stays dark until this span is mended.
6. **The Night Desk.** A lit booth on the old Memory Room site in the middle of the city. Press **E** at its counter.

The top of the screen shows the next stop and the live straight-line distance in metres, for example `The Night Desk · 42 m`. There is no arrow. The parchment map shows all six stops and both bridges.

## The three cases
- **Second Bell (Haunted House porch):** the bell rang twice. Was the second ring a real press?
- **Empty Cabinet (Arcade):** machine 2 played its winning tune while you were at machine 1.
- **Wrong Door (Mirror House exit hall):** a striped-hat performer left the hall. Which door did they really use?

Each case has two synchronized cameras of the same moment. Pin one moment from each camera, choose a finding and stamp the report. Wrong or incomplete reports are returned with a short reason, without giving away the answer. Stamped reports become read-only and can be compared.

## The two kiosks
- **Inside the game (`city-night-desk/desk/`):**
  - The desk only offers incidents that really happened in the current run, with their real run times.
  - Each camera view is a *reconstruction* drawn from what was recorded (positions, presses, sounds and their times), not screen video.
  - A run starts when the page loads. Progress is kept while you walk the city and when you come back to the desk. Reloading the page starts a new, empty run.
- **Standalone (`investigation-kiosk-playtest/`):** three fixed, fictional practice recordings, not linked to any run. Progress lasts only while the page is open.

Both kiosks use the same small replay module, `js/replay-core.js`. Its statements were copied from the Mirror House echo recorder, and the file is byte-identical in both folders. Its real callers in the game:
- **Recording:** `city-night-desk/mirror/js/game.js` `perfTick()` calls `FCReplay.recordSample` every tick. It captures the striped-hat performer and the player for the Wrong Door case.
- **Playback:** the kiosks' `js/cases.js` `posesAt()` reads every track with `FCReplay.frameAt` and `FCReplay.echoRead`, so both cameras always show the same recorded frame.

## Tests (Node.js, no browser)
Run these from this folder:
```
node city-night-desk/desk/tools/test-live.js       # the desk's case rules, against node-only fixture facts
node city-night-desk/desk/tools/verify-replay.js   # replay-core statements vs city-night-desk/mirror/js/game.js
node investigation-kiosk-playtest/tools/test-logic.js  # the standalone's report rules, against its fixed practice tapes
```
- `test-live.js` uses deterministic **fixture facts** (`desk/tools/fixtures.js`), not a real run. The desk page never loads them.
- `verify-replay.js` compares the module's copied statements with the real caller, the integrated Mirror House (`city-night-desk/mirror/js/game.js`), and replays the same poses through both.
- `test-logic.js` checks the standalone's three practice cases: rejections, acceptance, rewind and camera continuity.
- Browser test pages: `city-night-desk/desk/tools/city-replay-consumer.html` and `investigation-kiosk-playtest/tools/city-replay-consumer.html` replay one recording through the module, both tick by tick and by clock. Open them from disk.
- A few tool comments still name `city-final/`, the earlier build the code came from. The paths the tools actually use all resolve inside this package.
- Testing hooks such as `?qa=1`, `__hh`, `__mh`, `__night` and `__kiosk` are read-only or drive the normal inputs. They exist for testing only.

Development shortcuts (press Start after loading): `index.html#bridge`, `#ride`, `#mirror`, `#mirror2`–`#mirror4`, `#haunted`, `#hauntedroom`, `#nightdesk`. `#nightdesk` starts just outside the Haunted House with the return bridge still broken. Because the earlier stages are skipped, it has no captured cases.

## How this was made
- **The project owner:** invented the game and its stages, chose what to keep, and playtested in Safari. The owner's stage briefs and independent QA reviews were prepared with help from ChatGPT and Codex.
- **Kiro (in Kiro IDE):** implemented the stages from those briefs. That covers the Mirror House labyrinth, the Haunted House lantern maze, the investigation kiosk, the integration into the city (incident capture, the run log, the Night Desk, the return bridge and booth) and the synthesized music. Kiro also wrote the Node checks above, this README and the `.kiro/` notes.
- **Older pieces:** the base 3D city, the arcade maze's first version and the original backstage haunted house (`city-night-desk/haunted/`, kept for recovery) come from earlier prototypes in the same project. They predate this work. Kiro built the walkable route, the cart ride and the later stages on top of them, and tuned the arcade shadow.

The [`.kiro/`](.kiro/) folder holds this packaging run's verification spec, a provenance note and a retrospective development-evidence note ([`.kiro/development-evidence.md`](.kiro/development-evidence.md)). All of it was written for this package.

## Licence
SPDX-License-Identifier: GPL-3.0-only

The original project code in both app folders, [`city-night-desk/`](city-night-desk/) and [`investigation-kiosk-playtest/`](investigation-kiosk-playtest/), is licensed under the GNU General Public License, **version 3 only**: not version 2, and not "any later version". The full licence text is in [`LICENSE`](LICENSE), unmodified.

This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public License for more details.

**Third-party code:** the bundled three.js r158 (`three.min.js` in `city-night-desk/vendor/`, `city-night-desk/mirror/vendor/` and `city-night-desk/lantern/vendor/`) is not covered by this notice. It stays under its own MIT licence, with its copyright notice kept unchanged in the `THREE-LICENSE.txt` beside each copy.
