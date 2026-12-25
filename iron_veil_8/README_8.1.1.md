# IRON VEIL 8.1.1 — Cinematic Mission Environment

This milestone extends the 8.1 campaign foundation with a dedicated Mission 01 environment module.

## Mission 01 environment

- A low-poly mountain-valley backdrop with layered ridgelines, a wet valley floor, rock shoulders and a remote communications compound.
- Relay hut, generator cabinet, server hut, antenna mast, fence posts, floodlights and reflective puddles.
- In-place animated rain streaks, low mist particles, exponential fog and periodic lightning flashes.
- A procedural low-poly utility helicopter that flies into the landing area while the opening briefing dialogue is shown; rotor and tail rotor animate.
- Squad operator meshes for Rook and Elena, with articulated limbs, name labels, idle/movement animation and follow positioning.
- Rook is removed from the visible squad after the scripted loss dialogue; Elena remains with the player.

## Enemy behaviour

- Enemies use distance and simple line-of-sight checks before engaging.
- Flanker and rifle roles use different approach and strafing patterns.
- Enemies reposition when approached closely and can seek nearby cover when their health is low.
- A short aim wind-up, muzzle flash and shot tracer make incoming fire easier to read.

## Run locally

- Install Node.js 18 or newer.
- From this folder, run npm install, then npm start.
- Open http://localhost:8787 in a modern desktop browser. Three.js is still loaded from a CDN, so internet access is required.
- Run npm run check:all for server and browser-source syntax checks.

## Current limitations

This remains a prototype environment made from procedural Three.js geometry, not commissioned final art. The helicopter is a procedural mesh and a scripted fly-in, not a fully simulated aircraft. Rook and Elena are simple procedural squad actors with follow movement, not full production rigs, facial animation, voice performances or robust navmesh/pathfinding. Enemy cover selection and line-of-sight are lightweight geometric approximations, not a full tactical behaviour tree. Weather audio is limited to a synthesized thunder rumble; there is no recorded storm or rotor sound pack. The mission does not yet have a dedicated checkpoint/save system, a full cinematic camera sequence, or production Android optimization.

## Validation status

GitHub source review and JavaScript syntax compilation have been performed for the updated inline game module and mission environment module. The repository includes a GitHub Actions validation workflow. A full browser playthrough, visual regression, multiplayer regression, physical Android test, performance profile and APK/AAB build have not yet been performed.

## Development safety

The work is on the feature/8.1.1-cinematic-mission-environment branch. The main branch and the existing 8.1 draft pull request have not been merged or modified by this milestone.
