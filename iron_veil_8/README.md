# IRON VEIL 8.1.5 — Stabilisation

**Game identity:** cinematic military FPS  
**Campaign:** OPERATION ASCENSION — THE PRICE OF REVENGE  
**Current campaign mission:** Mission 01 — FIRST CONTACT  
**Runtime:** browser-based Three.js prototype  
**Required Node.js:** 22 or newer

## Current feature status

### First-person gameplay
- First-person movement, camera look, collision and combat.
- Assault rifle, SMG and marksman rifle.
- Shooting, recoil, hit detection, reload, weapon switching, ADS and grenade use.
- Sprint, crouch and slide.
- Desktop mouse controls and browser touch controls.

### Campaign foundation
- Campaign-first menu and Mission 01 deployment.
- Cinematic helicopter insertion and opening squad dialogue.
- Mountain communications installation with mission objectives and interactions.
- Enemy ambush and squad support fire.
- Rook's loss sequence reveals a physical dog-tag pickup; the player must collect it before extraction unlocks.
- Extraction and debrief flow.

Mission 01 is a vertical-slice foundation. The complete campaign is not finished; Missions 02–05 remain planned work.

### Squad and environment
- Locally vendored, licensed rigged GLB models for Rook and Elena.
- Idle, walk and run animation clips with procedural presentation overlays.
- Procedural helicopter, terrain, structures, weather and material details.
- Asset credits and CC BY 4.0 attribution are in `assets/characters/CREDITS.md`.

### Multiplayer prototype
The project also retains Team Deathmatch, Domination, six prototype maps, a WebSocket 5v5 server, basic accounts/profiles and matchmaking. These systems are not a production live service.

## Install and run

From this directory:

```bash
npm install
npm run assets:vendor
npm start
```

Open [http://localhost:8787](http://localhost:8787).

The asset vendor validates existing local GLB files and retrieves a missing or invalid character model from its credited publisher. It downloads the 1K JPG CC0 PBR maps for Asphalt 01 and Concrete directly from Poly Haven into `assets/surfaces/`, plus Street Lamp 01 and the curated Kaldar street-prop kit as 1K glTF files with their referenced dependencies. Re-run `npm run assets:vendor` to restore these reproducible local assets. Keep the character attribution file with the models.

## Rendering engine and asset provenance

The game and the standalone Kaldar viewer load **Three.js 0.160.0** from the pinned npm dependency in `package.json`; neither entry point should load the engine from a public CDN. Install dependencies with `npm install` before starting the local server.

Imported creative assets are tracked in [`assets/ASSET_MANIFEST.json`](assets/ASSET_MANIFEST.json). Keep creator, source URL, exact license and any required attribution with every imported model, texture, animation, sound, font or HDRI. Character-model attribution remains in [`assets/characters/CREDITS.md`](assets/characters/CREDITS.md). Do not add assets with unknown provenance, and do not apply the project's code license to third-party art.

Run `npm run check:foundation` to verify the pinned engine version, local import maps and asset-register structure. This check validates the records in the repository; it does not independently certify a publisher's current license terms.

## Kaldar visual-quality preview

After `npm install`, open [`visual-quality-lab.html`](visual-quality-lab.html) locally or select **VISUAL QUALITY LAB** in the Kaldar blockout viewer. The preview isolates one Old Market street section so materials, facades, street furniture, practical lighting and wet-surface accents can be iterated without changing Mission 01 or the playable Kaldar environment.

The preview uses Poly Haven CC0 1K JPG color, OpenGL normal and roughness maps for Asphalt 01 and weathered Concrete. It demonstrates a real asset-based PBR pipeline alongside modular procedural storefront geometry; the buildings and props still need authored GLB replacements and a further art pass.

Run `npm run test:visual` to verify the scene, local Three.js delivery, PBR map bindings, lighting controls and screenshot capture in headless Chromium. The smoke test checks rendering code and scene structure, not subjective visual quality or real-device frame rate.

## External environment-model review

The visual-quality lab has a separate **STREET LAMP** review mode that loads Poly Haven's human-made, CC0 **Street Lamp 01** model (creator: Josh Dean) in 1K glTF format. The publisher lists it at approximately 3.9 m tall and 31k triangles, with metal and glass material response. Its 1K glTF file and every referenced buffer/texture are restored to `assets/environment/street_lamp_01/` by `npm run assets:vendor`.

**Review status:** the model is isolated in the visual lab and is not placed in playable Kaldar. The glTF has no gameplay collision, electrical light logic, navigation or interaction; those are separate systems. Open the lab and select **STREET LAMP: ON** to inspect it at measured scale.

The source, author, CC0 licence and integration boundary are recorded in `assets/ASSET_MANIFEST.json`. The browser test checks local glTF delivery, dependency loading, approximate dimensions, triangle count and screenshot capture.

## Kaldar street-prop kit review

Open [`street-prop-lab.html`](street-prop-lab.html) to inspect the first curated prop collection: a concrete road barrier, portable generator, electrical utility box, metal trash can, plastic and wooden crates, wicker basket and round wooden table. The gallery also contains authored concrete/steel bollard variants and a modular market-stall frame.

This is a separate art-review scene. None of these assets has been placed in playable Kaldar or used as gameplay collision/cover. Run `npm run test:props` to validate local model delivery, glTF parsing, geometry counts, category filters and browser request health. See [`docs/STREET_PROP_KIT.md`](docs/STREET_PROP_KIT.md) for the approval gate.

## Desktop controls

| Input | Action |
|---|---|
| WASD | Move |
| Mouse | Look |
| Hold left mouse button | Fire continuously |
| Hold right mouse button | Aim down sights |
| Release right mouse button | Return to hip-fire |
| R | Reload |
| Shift | Sprint |
| C / Ctrl | Crouch |
| V | Combat slide |
| Q | Switch weapon |
| G | Frag grenade |
| E | Interact |
| I | Inspect weapon |
| Esc | Pause |

## Browser validation

Run the source checks:

```bash
npm run check
```

Run the Chromium campaign-flow smoke test:

```bash
npx playwright install chromium
npm run test:browser
```

The automated test now covers Mission 01 objective prompts and E-key interactions, the Rook dog-tag pickup state, and the final debrief. It also checks insertion handoff, helicopter visibility, local squad assets, character bounds, aiming, firing while moving, squad support fire and browser errors. The test uses deterministic positioning and force-completes the hostile encounter after checking squad support fire.

**What this test does not prove:** it does not simulate natural player movement through the mission or naturally defeat all enemies, visually judge the quality of animations or art, test sound design, test mobile touch on a phone, or certify Android performance.

## Known limitations

- Rook and Elena's rifle handling still needs proper two-handed, asset-specific hand retargeting and animation polish.
- Current rigged models use a limited set of animation clips; production-quality combat, reload, hit and death animation work remains.
- The helicopter and much of the environment are procedural prototype geometry, not photogrammetry assets.
- The existing Mission 01 and live Kaldar scene still use mostly procedural/material-placeholder environment surfaces; the separate visual-quality preview is the first isolated test of the downloaded ambientCG PBR materials.
- No Android APK/AAB, physical-device performance certification or store release has been produced.
- Accounts are stored in a JSON file and matchmaking is process-local; PostgreSQL, distributed Redis matchmaking, regional servers, anti-cheat operations and production monitoring are not deployed.
- Mission checkpoints/save-state support and Missions 02–05 are not implemented.

## Development and QA

See [`README_8.1.5.md`](README_8.1.5.md) for this stabilisation milestone and [`docs/MISSION_01_MANUAL_QA.md`](docs/MISSION_01_MANUAL_QA.md) for the human playtest checklist.

Do not describe the game as commercially ready until the campaign, Android build, device QA, backend hardening and release preparation have passed their respective gates.
