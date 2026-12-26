# IRON VEIL 8.1.2 — Character & Animation Upgrade

This milestone builds a rigged-character path for the Mission 01 squad and adds a camera-led helicopter insertion.

## Squad character assets

- Rook loads a rigged Infantry Soldier GLB from vinish.dev.
- Elena loads the separate Combat Medic GLB from vinish.dev.
- The publisher describes both models as game-ready, rigged GLB assets using a shared 17-bone humanoid skeleton. The model pages list Idle, Walk and Run animation clips.
- The loader normalizes each character to a target height, enables mesh shadows, creates a Three.js AnimationMixer and crossfades between available idle/walk/run clips.
- If a model cannot be fetched or prepared, the previous procedural squad model remains as a runtime fallback.
- The asset URLs are isolated in \`mission-environment.js\` under \`squadModelSpecs\`, so the files can later be vendored locally or replaced by custom photogrammetry-derived characters.

These are not photogrammetry scans and are not final hero-character art. They are an interim rigged asset set chosen to establish the skeleton, animation and companion integration pipeline while retaining mobile-friendly polygon counts.

## Squad movement

- Rook and Elena maintain a trailing formation relative to the player.
- Their movement uses smooth turn-to-travel direction and a simple local obstacle-avoidance step around mission colliders.
- Companion animation switches between idle, walk and run based on formation distance.
- The fallback actors retain procedural gait animation if remote models fail to load.

This is lightweight companion navigation, not a full navmesh or tactical squad command system.

## Helicopter insertion

- The helicopter approaches and descends to the insertion area.
- A multi-keyframe camera move establishes the valley, tracks the approach and transitions into the player's first-person camera.
- The opening squad dialogue begins after the camera handoff, allowing the insertion to play without dialogue UI covering the shot.
- Rotor animation continues after touchdown at a reduced speed.

## Model sources and attribution

- **Infantry Soldier** and **Combat Medic**, by **vinish.dev**.
- Source page: https://vinish.dev/free-3d-models/soldiers
- License: **Creative Commons Attribution 4.0 International (CC BY 4.0)** — https://creativecommons.org/licenses/by/4.0/
- Attribution line: "Infantry Soldier and Combat Medic 3D models by vinish.dev, licensed under CC BY 4.0."
- The models are loaded from the publisher's public GLB URLs at runtime in this prototype. A production release should vendor reviewed copies into the repository, retain the applicable license/attribution file and verify the publisher's current terms before shipping.

## Run and validate

From \`iron_veil_8\`:

\`\`\`bash
npm install
npm start
\`\`\`

Open http://localhost:8787. The project loads Three.js from jsDelivr and the prototype character files from the publisher's host, so an internet connection is required.

Run source checks with:

\`\`\`bash
npm run check:all
\`\`\`

## Still outstanding

- Photogrammetry / scan-derived hero models, custom faces, body/gear variants and final PBR texture sets.
- Dedicated combat clips such as aim, fire, reload, hit reaction, crouch, cover, vault and death. The current character assets expose the included idle/walk/run set; the loader is prepared to recognize additional common clip names when supplied.
- Weapon hand attachment and per-bone aim offsets.
- Authored disembark/boarding choreography, rotor-wash VFX and recorded rotor audio.
- Runtime browser playthrough, visual QA, multiplayer regression, Android device testing, performance profiling and APK/AAB build.

This is a source-level prototype milestone, not a claim of final commercial character art or a completed Android release.
