# IRON VEIL 5.0 — public hosting guide

This project can be built as a Docker service and placed behind a public HTTPS reverse proxy. It is **not deployed by this package**: you must create the host service, attach persistent storage, configure the domain/TLS and start the service.

## Required hosting setup

- A Node.js 18+ or Docker host with a public hostname.
- HTTPS for the game page and WSS for `/squad`.
- A persistent writable volume mounted at `/data` (or another path set as `DATA_DIR`).
- One server replica for the JSON-backed account store and in-memory match queues in this prototype.
- Reverse proxy WebSocket upgrade support for `/squad`.

## Docker

```bash
docker build -t iron-veil-5 .
docker volume create iron-veil-data
docker run -d --name iron-veil-5 --restart unless-stopped \
  -p 8787:8787 \
  -e PORT=8787 -e DATA_DIR=/data \
  -v iron-veil-data:/data \
  iron-veil-5
```

The container listens on port `8787`. Put it behind a TLS reverse proxy. Route normal HTTP requests and WebSocket `/squad` upgrades to the same service. Preserve the `Upgrade` and `Connection` headers. The browser uses `wss://` automatically when loaded over HTTPS.

For deployments using a platform dashboard, configure the same values: start command `npm start` (or use the Dockerfile), port `8787`, health check `/health`, and a persistent disk mounted at `/data` with `DATA_DIR=/data`. Do not assume the platform's default filesystem survives redeployments; verify persistence before creating real player accounts.

## Persistent data

`/data/accounts.json` contains account names, salted password hashes, hashed session-token records, callsigns, XP, ranked points and match records. Back up the volume regularly and restrict read/write access to the application process. Do not publish or commit this file.

## API and checks

- `GET /health` returns service version, account count and active room metadata.
- `GET /api/leaderboard` returns the top 25 ranked profiles.
- `POST /api/register`, `POST /api/login`, `GET /api/me`, `PATCH /api/profile` and `POST /api/logout` manage accounts.

After deployment, verify `https://YOUR-DOMAIN/health`, create a test account, sign in from two separate devices, and join the same queue. For a true 5v5 validation, use ten test accounts/devices or a load-test harness.

## Security and scale limitations

This release is a **single-process public-host prototype**, not a hardened global live service. Passwords are scrypt-hashed and session tokens are stored hashed in the account file, but there is no email verification, password reset, MFA, formal account recovery, WebSocket connection-rate control, anti-cheat telemetry, DDoS protection, regional fleet, shared distributed matchmaker, dedicated PostgreSQL/Redis layer or third-party security audit. The `/squad` WebSocket token is currently passed as a query parameter; use TLS and redact the `token` query parameter from proxy and application access logs.

Do not run multiple replicas with separate local JSON stores: players would see different accounts and queues. For multi-region/large-scale play, migrate account and ranked data to PostgreSQL, coordinate queues with Redis or a dedicated matchmaking service, and run server-authoritative match workers close to players. Review privacy, retention, abuse reporting, backups, incident response and local legal requirements before inviting the public.
