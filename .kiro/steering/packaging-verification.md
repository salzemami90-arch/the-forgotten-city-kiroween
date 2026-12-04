---
inclusion: always
---
# Packaging verification (created for kiroween-review-08)

This steering was written for this packaging run. The project had no `.kiro` folder before.

When packaging or reviewing this folder:
- Never edit game source here. The two app folders must be byte-identical copies of `city-night-desk/` and `investigation-kiosk-playtest/` from the working project. Check with SHA-256, file by file.
- Leave out recovery snapshots (`_recovery/`), private handoff notes, local launchers, old prototypes, tools that need folders not shipped, and anything containing a home path. The owner's handoff lives outside the candidate.
- Run the Node checks listed in `specs/kiroween-review-08/tasks.md` from this folder's root, and record the real output. If a check cannot run in this layout, say so; never mark it passed.
- Keep three.js `THREE-LICENSE.txt` next to every `three.min.js`.
- The licence is the owner's decision. The owner approved GPL-3.0-only (version 3 only) for the original code. `LICENSE` must stay the unmodified GNU text, and third-party notices must stay as shipped.
- Do not create links, publish, or run git.
