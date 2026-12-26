# IRON VEIL

**IRON VEIL** is a cinematic military first-person shooter prototype built around the single-player campaign **OPERATION ASCENSION — THE PRICE OF REVENGE**.

## Current development status

- **Integrated game branch:** `main` contains the 8.1.4 campaign, environment, character and desktop-control milestones.
- **Current work:** `feature/8.1.5-stabilisation` adds documentation and broader Mission 01 campaign-flow validation.
- **Playable campaign foundation:** Mission 01 — **FIRST CONTACT**.
- **Campaign scope:** five missions are planned; Missions 02–05 are not implemented yet.
- **Game format:** browser-based Three.js prototype. There is no certified Android build or commercial release.

## Source

The game project is in [`iron_veil_8/`](iron_veil_8/).

Start with the [game setup and controls guide](iron_veil_8/README.md), the [8.1.5 milestone notes](iron_veil_8/README_8.1.5.md), and the [Mission 01 manual QA checklist](iron_veil_8/docs/MISSION_01_MANUAL_QA.md).

## Run locally

Requirements: Node.js 18 or newer.

From the `iron_veil_8` directory:

```bash
npm install
npm run assets:vendor
npm start
```

Then open [http://localhost:8787](http://localhost:8787).

## Validation

```bash
npm run check
npx playwright install chromium
npm run test:browser
```

The browser smoke test exercises insertion, squad loading, controls, objective prompts and E-key interactions, Rook's dog-tag pickup state, squad support and the final debrief. Test-only helpers position the player and force-complete the enemy encounter, so it does not prove natural player combat or replace a human playthrough or physical Android testing.

## Project limitations

IRON VEIL is still a development prototype. The campaign is incomplete, companion rifle handling and combat animation need further visual work, much of the environment and helicopter geometry is procedural, and Android packaging/device optimisation and production multiplayer infrastructure remain outstanding.

Third-party character asset credits and licence information are maintained in [`iron_veil_8/assets/characters/CREDITS.md`](iron_veil_8/assets/characters/CREDITS.md).
