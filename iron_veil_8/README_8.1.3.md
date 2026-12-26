# IRON VEIL 8.1.3 — Character Completion

This milestone completes the prototype character pipeline for the First Contact campaign slice.

## Squad character assets
- Rook and Elena load local GLB assets from `assets/characters` first.
- If a local asset is absent or fails to parse, the loader attempts the publisher-hosted URL, then keeps the procedural actor fallback.
- Models are normalized to a target height and driven by Three.js AnimationMixer.
- Available authored clips remain Idle, Walk and Run. Combat posture (aim, crouch, firing, reload and hit response) is layered procedurally over the rig; this does not invent missing source animation clips.
- A simple rifle prop is attached to the right-hand bone when the expected hand bone is found. The loader keeps a fallback mount if the rig has no matching hand node.

## Asset licensing and vendoring
- Infantry Soldier and Combat Medic by vinish.dev.
- Source: https://vinish.dev/free-3d-models/soldiers
- License listed by publisher: Creative Commons Attribution 4.0 International (CC BY 4.0).
- Required attribution is in `assets/characters/CREDITS.md`.
- Run `npm run assets:vendor` to download and validate both GLB files locally.
- The branch workflow `.github/workflows/vendor-character-assets.yml` downloads and commits the licensed binary files to this feature branch. The validation workflow also vendors them into the test workspace before the browser test.

## Character and combat behaviour
- Rook moves toward a flank position when campaign hostiles are active and can apply squad-support damage.
- Elena remains a close support companion and can provide limited field aid when Alex is critically hurt and she is nearby.
- Both companions use smooth follow/turn movement, choose idle/walk/run clips, and layer combat aim/crouch/fire/reload pose weights.
- Enemies now expose aim wind-up, limited magazines, reload timing, hit response and a short falling death transition rather than disappearing immediately.
- First-person aiming keeps the weapon visible and moves it toward an ADS presentation; fire kick is also blended into the weapon pose.

This remains a lightweight companion and enemy system. It is not a full tactical squad AI, navmesh, motion-capture combat graph or facial animation system.

## Cinematic insertion and browser test
- The 8.1.2 establishing camera move and helicopter approach/landing are retained.
- A browser debug snapshot reports insertion state, campaign dialogue and squad asset status.
- `npm run test:browser` launches the server and headless Chromium, deploys First Contact, waits through the helicopter insertion, verifies pointer-lock release for dialogue input, checks both squad GLBs and their rifle-hand attachments, triggers the ambush, confirms squad support fire, and saves a screenshot under `artifacts/`.
- GitHub Actions runs the syntax checks, vendors the assets, installs Chromium and performs this browser smoke test on the 8.1.3 branch/PR.

## Run locally
From `iron_veil_8`:

```bash
npm install
npm run assets:vendor
npm start
```

Open http://localhost:8787. Then run the automated browser test separately:

```bash
npx playwright install chromium
npm run test:browser
```

## Not included
- Photogrammetry-derived hero-character scans or custom face/gear sculpting.
- Dedicated authored combat mocap clips for aim/fire/reload/crouch/hit/death; current combat poses are rig overlays because publisher assets provide locomotion clips only.
- Final weapon-hand alignment QA for every animation/model variant.
- Recorded rotor/weapon audio, full disembark choreography, cinematic rotor wash or custom animation capture.
- Physical Android testing, GPU/performance profiling, multiplayer regression or APK/AAB production release.

This is a tested browser prototype milestone, not a claim of commercial-ready character art or a completed Android game.
