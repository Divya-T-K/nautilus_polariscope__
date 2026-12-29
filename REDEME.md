# Nautilus Polariscope — Level 1 Playthrough & Verification

## Overview
- **Level 1**: `Intro: Two-Node Polariscope` (`960×540` logical canvas, `pressureRate: 0` — no active crushing depth gradients).
- **Goal**: Rotate both rigs' cross-filters to `45°` (`baseAngle: 1` during `EXPANSION`), then mark the revealed stress line on the transparent bridge.

## Verified Playthrough (from fresh load)

| Step | Input | Observed Result |
| --- | --- | --- |
| 1. Fresh Load & Start | Click **INITIATE DIVE** | Overlay closes, `SECTOR 1 / 4`, `BRIDGES 0 / 1`, `DEPTH PRESSURE INACTIVE`, `TIME 0.0s`. First-interaction hint `"Click rig to rotate cross-filter 45°"` renders above Rig 0. |
| 2. Incorrect Action (Near Miss / Premature Mark) | Click `(338, 270)` (2px outside Rig 0's `radius: 26`) or press `M` while unaligned | No rig rotates; `markRevealedBridge()` returns `false`. Bridge remains `idle` (`marked: false`). |
| 3. Restart | Click **RETRY** or press `R` | `resetSector()` restores Rig 0 to `0°`, Rig 1 to `90°`, `bridge.aligned: false`, `bridge.marked: false`, `TIME 0.0s`, `PHASE EXPANSION`. |
| 4. Winning Sequence | Click Rig 0 once (`0° → 45°`); click Rig 1 three times (`90° → 135° → 0° → 45°`); click bridge midpoint (or press `M`) | Bridge stress lines highlight `#72ffe3` (`aligned: true`), midpoint turns gold (`#ffd76e`), then `#72ffe3` checkmark (`marked: true`). Hint clears, HUD freezes, and `TRENCH ROUTE SECURED` overlay displays elapsed time. |

## Blockers
- None found in `game.js` (`node --check game.js` exited with code `0`).
