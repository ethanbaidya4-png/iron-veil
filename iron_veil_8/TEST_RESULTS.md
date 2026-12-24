# IRON VEIL 5.0 — validation notes

Validated in the local build environment:

- `node --check server.js` passes.
- Extracted browser module passes `node --check`; HTML parser reports unique IDs.
- Account registration and sign-in work; passwords are stored as scrypt-derived hashes.
- Authenticated `/api/me`, callsign update, logout flow endpoints and public leaderboard endpoint are present; registration/login/profile/leaderboard were exercised by API smoke tests.
- An unauthenticated WebSocket upgrade is rejected.
- Ten authenticated ranked-queue clients join the same room and are balanced 5 BLUE / 5 RED.
- A short-duration validation harness exercised match-end account updates: XP, RP, match count and server-persisted account data changed as expected. Production match duration remains six minutes.
- Static access to `/data/accounts.json` returns HTTP 403.
- ZIP integrity is checked when the release archive is generated.

Not verified in this build environment: physical Android/iOS device gameplay, broad mobile-browser performance, public deployment, multi-region scale, penetration testing, and production anti-cheat. The game is still a prototype and its public host must be configured by the project owner.
