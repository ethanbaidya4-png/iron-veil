# IRON VEIL 6.0 — Operator Movement Update

IRON VEIL 6.0 is an incremental upgrade of the 5.0 browser FPS prototype. It preserves the account API, server-backed ranked records, WebSocket 5v5 matchmaking, existing four arenas and Team Deathmatch/Domination modes.

## New in 6.0

- Crouch stance: mobile CROUCH button; desktop `C` toggle or hold `Ctrl`.
- Combat slide: mobile SLIDE button; desktop `V`; short forward burst with stamina cost and lower camera/weapon pose.
- Sprint/crouch/slide camera and weapon presentation transitions.
- Updated service version to 6.0.0.
- Existing weapon inspection, staged reload animation, procedural weapon audio, ranked accounts and matchmaking remain available.

## Run locally

1. Install Node.js 18 or newer.
2. Extract the project folder.
3. Run `npm start` (or `start-local.bat` on Windows).
4. Open `http://localhost:8787`.
5. For LAN play, open the host computer's LAN IP on other devices on the same Wi-Fi.

Three.js is loaded from a CDN, so the browser needs internet access for the game renderer.

## Current scope and honest limitations

This is still a browser-based prototype, not a finished AAA game. The operator bodies are procedural low-poly rigs rather than custom scanned/high-detail production characters. Slide and crouch currently affect the local player's movement/camera presentation; authoritative replicated stance animation and server-side movement-mode validation are future work. Sound effects are synthesized in-browser rather than recorded studio assets. Existing arenas are compact prototype spaces, not large-scale streaming maps. The current two multiplayer modes remain TDM and Domination.

The account store remains a single-process JSON store on a persistent volume. It is not a cloud database or multi-region account service. The included public-hosting configuration is a deployment scaffold; no public server is provisioned by this ZIP. For production, migrate accounts/rankings to PostgreSQL, use Redis or a dedicated matchmaker for queue coordination, add regional authoritative match workers, WebSocket rate limiting, anti-cheat telemetry, account recovery, backups, moderation and security review.
