# IRON VEIL 5.0 — Operator Warfare

A mobile-first browser FPS prototype with more detailed procedural operators, first-person weapon inspection and staged reload animations, server-backed accounts, persistent ranked records, rating-aware matchmaking, and an authoritative WebSocket 5v5 match server.

## Version 5.0 milestone

- **Operator presentation:** modular procedural soldier gear including helmet shell and rim, brow/visor, comms unit, antenna, plate carrier, chest pouches, side plates, backpack, belt, thigh armor, knee pads, boots, weapon sling, and team marker. Models are original procedural game assets, not photoreal scans or externally licensed characters.
- **Weapon handling:** press **INSPECT** or `I` to inspect the equipped weapon; magazine release, removal, replacement-magazine movement, support-hand movement, and return-to-ready animation during reload; ADS, recoil and weapon sway retained.
- **Accounts:** register and sign in from the main menu. Usernames are 3–16 letters/numbers/underscores; passwords are 8–72 characters. Passwords are salted and derived using Node.js scrypt. Opaque session tokens are stored hashed server-side and expire after 30 days.
- **Server-backed operator profiles:** callsign, XP, ranked points, wins, matches, kills and deaths are stored in `DATA_DIR/accounts.json`. The server updates account records after a match completes. `GET /api/me` returns the signed-in profile.
- **Ranked matchmaking:** ranked and casual queues are separate; ranked rooms use a rank-point band (350 RP initially, widening to 600 RP after 18 seconds). Queue tries to fill 10 slots and begins its countdown after 25 seconds if at least two players are present. Full 10-player queues start sooner.
- **Match server:** server-validated movement, collision, weapon cadence, ammo, hits, damage, eliminations, respawns, team scoring and objective scoring.
- **Leaderboard API:** `GET /api/leaderboard` returns the top 25 accounts.
- **Hosting scaffold:** Docker image, persistent data directory support, health endpoint and HTTPS/WSS reverse-proxy guide.

## Run locally

Requirements: Node.js 18 or newer. No npm packages are required.

Windows: double-click `start-local.bat`.

macOS/Linux:

```bash
./start-local.sh
```

Or run `npm start`. Open `http://localhost:8787`. Create an account in the main menu to join online matches. Solo training can be started without signing in.

## Controls

- Mobile: left virtual stick to move; drag the right side of the screen to aim; touch Fire, ADS, Reload, Inspect, Swap, Frag and Sprint.
- Desktop: WASD/arrows move, mouse aims, click shoots, `R` reload, `I` inspect weapon, `Q` swap weapon, `G` frag, Shift sprint, Escape pause.
- Play in landscape orientation on phones for the best layout.

## API

- `POST /api/register` with `{ "username", "password", "callsign" }`
- `POST /api/login` with `{ "username", "password" }`
- `GET /api/me` with `Authorization: Bearer <token>`
- `PATCH /api/profile` with `{ "callsign" }` and a bearer token
- `POST /api/logout` with a bearer token
- `GET /api/leaderboard`
- `GET /health`
- WebSocket `/squad` requires a valid account session token and supports private rooms plus casual/ranked queues.

## Public deployment

Read `DEPLOY_HOSTING.md`. A public release requires a reachable host, HTTPS/WSS reverse proxy and a persistent mounted data directory. The project is packaged for deployment but **has not been deployed to a public server by this build process**. A server address is not included.

## Important production limits

This remains a compact multiplayer prototype, not a commercial AAA live service. The account store is an atomic JSON file and the matchmaking rooms/queues live in one Node process. Use one server instance with a persistent volume for this build; do not scale horizontally or run multiple replicas against the JSON file. A production launch should migrate accounts and results to PostgreSQL, use Redis or a dedicated matchmaker for distributed queues, run multiple regional match workers, and add email/account recovery, stronger abuse controls, websocket rate limiting, anti-cheat telemetry, monitoring, backups, DDoS protection, load testing and a privacy/security review. WebSocket tokens are currently passed in the `/squad` query string; terminate TLS and configure proxy/access logs to redact that parameter. The client loads Three.js from a CDN. Character models and arenas are procedural low-poly assets; no native Android APK or high-resolution scanned character asset pack is included.
