# IRON VEIL 8.1.4 — Controls & World Realism

This is the next review build for the **Operation Ascension: First Contact** campaign slice.

## Desktop controls

- **WASD** — move
- **Mouse** — look (click the game to capture the pointer)
- **Left mouse button (hold)** — fire continuously
- **Right mouse button (hold)** — aim down sights; release to return to hip-fire
- **R** — reload
- **Shift** — sprint
- **C / Ctrl** — crouch
- **V** — combat slide
- **Q** — switch weapon
- **G** — frag grenade
- **E** — interact
- **I** — inspect weapon
- **Esc** — pause

Mobile touch controls remain available through the on-screen movement, aim, fire, reload and action buttons.

## 8.1.4 review changes

- Connect desktop mouse buttons to combat input: hold LMB to shoot; hold RMB to aim; releasing either button clears that input.
- Add a stronger 4x optic presentation and animated ADS camera/weapon transition.
- Reduce the companion target heights to human-scale values and make their rifle props more visible at the support-hand/weapon-ready position.
- Keep the transport helicopter at the landing zone after the cinematic insertion so it can be seen when the player turns around.
- Rebuild the helicopter silhouette with a rounded fuselage, cockpit glazing, cabin windows, engine housing, tail boom, tail fin, skids and animated rotors.
- Add small locally generated tileable surface maps for ground, concrete, rock and metal. These are generated at runtime on a small canvas and do not require remote texture downloads.

## Run locally

From this `iron_veil_8` folder:

```bash
npm install
npm run assets:vendor
npm start
```

Open [http://localhost:8787](http://localhost:8787).

To run the automated Chromium mission smoke test:

```bash
npx playwright install chromium
npm run test:browser
```

## Art and performance status

The terrain/environment surface maps are procedural material details, not scanned PBR texture packs. The helicopter is a more rounded procedural model, not a licensed photogrammetry asset. The two squad characters remain the separately licensed rigged GLB models described in `assets/characters/CREDITS.md`; they are not custom photogrammetry scans. The companion rifle placement and combat animations still need manual in-browser visual review.

This remains a browser prototype milestone. It is not a finished commercial art pass, an Android performance certification, or a production APK/AAB release.
