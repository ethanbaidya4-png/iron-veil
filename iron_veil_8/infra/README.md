# IRON VEIL 8.0 infrastructure scaffold

This folder provides a PostgreSQL schema and Docker Compose services for PostgreSQL 16 and Redis 7. The current game server is still the 7.0 single-process prototype using local JSON persistence and in-memory matchmaking. Although `pg` and `ioredis` client libraries are included as dependencies, no production database or Redis adapter is wired into `server.js` yet. Do not expose either service publicly. Set secrets using a secret manager in deployment.

Before production: implement migrations, transaction-safe account/result writes, Redis queue leases and room ownership, regional authoritative workers, reconnect semantics, TLS/WSS, rate limits, monitoring, backups and load tests.
