# Requirements · packaging candidate kiroween-review-08 (created for this run)

1. The candidate root holds only `README.md`, `LICENSE`, `.kiro/` and two app folders, `city-night-desk/` and `investigation-kiosk-playtest/`. Every app file is byte-identical to the working project's copy (56 files). The owner's private handoff stays outside, as a sibling file.
2. No recovery snapshots, old handoff notes, local launcher scripts, old prototypes, home-directory paths or personal data are included.
3. Third-party code (three.js r158) ships with its licence text in every vendored location.
4. Every test shipped in the candidate runs from its root, and the real results are recorded. A tool that depends on a folder that is not shipped is left out and disclosed (the standalone `tools/verify-replay.js`).
5. The replay module shared by the two kiosks is the same file in both folders. Its copied statements still match the integrated Mirror House caller.
6. No ignore file hides `.kiro/`.
7. The README's relative links point to files that exist.
8. Licensing (approved by the owner as GPL-3.0-only):
   - `LICENSE` is the unmodified GNU GPL version 3 text.
   - The README carries `SPDX-License-Identifier: GPL-3.0-only` for the original code in both app folders, version 3 only.
   - three.js stays under its own MIT notices, which are left untouched.
   - No copyright owner name is invented.
