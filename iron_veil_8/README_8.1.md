# IRON VEIL 8.1 — Operation Ascension

This branch introduces the first campaign-mode foundation on top of the uploaded browser FPS prototype.

## Mission 01: FIRST CONTACT

- Campaign-first start screen for OPERATION ASCENSION — THE PRICE OF REVENGE.
- Squad introduction dialogue for Alex, Rook and Elena.
- Objective sequence: reach the communications installation, restore power, recover the transmission, survive the ambush, recover Rook's dog tags, and reach extraction.
- Interaction prompt supports the E key and an on-screen button.
- Mission debrief and replay entry point.
- Existing Team Deathmatch and Domination prototype entry points are retained separately.

## Run locally

- Node.js 18 or newer.
- Run npm install, then npm start.
- Open http://localhost:8787.

## Current limitations

This is an early playable campaign-flow prototype, not a finished cinematic campaign. The mission currently reuses the existing arena environment and procedural enemy models. Squad characters are dialogue identities rather than fully animated companion AI; the ambush uses the existing solo enemy AI. There is no authored helicopter cinematic, bespoke rain/audio package, full companion pathfinding, save/checkpoint system, or Android APK in this branch. The multiplayer server remains the existing single-process prototype; PostgreSQL and Redis are still scaffolding, not connected services.

## Validation status

The source changes have been reviewed through GitHub. A browser/device playtest and Android build have not yet been performed.
