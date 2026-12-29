# Nautilus Polariscope — Static Release

## Playable Objective
Coordinate chamber-ballast polariscope actions across abyssal trench vents to rotate cross-filters, highlight photoelastic stress lines in transparent bridges, and mark each stabilized bridge as ambient temperature cycles between **Expansion** and **Contraction** phases.

## Controls
- **Click rig** or **Space / E / Enter**: Rotate selected rig's cross-filter by `45°`
- **Click bridge midpoint** or **M**: Mark revealed stress lines on an aligned bridge
- **← / →** or **A / D**: Cycle rig selection
- **R** or **RETRY**: Reset the current stage
- **SOUND: ON / OFF**: Toggle Web Audio cues (visual equivalents remain active)

## Winning Steps
1. **Level 1 (`Intro: Two-Node Polariscope`)**:
   - Rotate Rig 0 (`0° → 45°`) and Rig 1 (`90° → 45°`) to align the bridge's stress lines (`#72ffe3`).
   - Click the bridge midpoint (or press `M`) to mark it, then click **NEXT: LEVEL 2**.
2. **Level 2 (`Hadopelagic Gate`)**:
   - Align and mark all 7 bridges before crushing depth gradients reach `100%`.
   - During **Contraction**, connected rigs must be **orthogonal** (`90°` apart) rather than identical.
   - Watch for **WARNING: DEPTH SURGE IMMINENT** (`2.5s`) before each **CRUSHING DEPTH SURGE ACTIVE** (`3.0s`, `2.2×` pressure rate).

## AI Assistance & Team Changes
- Built with AI assistance for HTML5 Canvas rendering, state machine (`idle | selected | completed`), Web Audio synthesis, and Level 1/2 progression.
- No debug overlays are present; all assets load via relative paths (`index.html`, `style.css`, `game.js`).

## Open Issues
- Live Chrome DevTools verification could not be automated because `DevToolsActivePort` (remote debugging) is not enabled on this machine.
## HTML,css,js used in nautilus polariscope