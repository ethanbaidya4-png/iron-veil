# IRON VEIL 8.0 — scope and implementation status

## Included now
- 7.0 playable browser FPS and six procedural arenas retained.
- PostgreSQL account/statistics/match schema and Docker Compose for PostgreSQL + Redis.
- Node PostgreSQL/Redis client dependencies for the next integration stage.
- Capacitor Android wrapper configuration and release checklist.

## Still required (not implemented in this build)
- Custom high-detail rigged soldier assets and production full-body animation state machine; current operators remain procedural prototype models.
- Hardpoint and Search & Destroy game rules, objective/round state replication and UI; current live modes remain Team Deathmatch and Domination.
- PostgreSQL-backed account persistence and Redis-backed distributed matchmaking; current server remains JSON/in-memory.
- Hosted regional dedicated servers, operational anti-cheat, production security and real public matchmaking deployment.
- Compiled/signed Android APK/AAB and physical-device optimization.

## Release gates
1. Commission original rigged GLB operator/weapon assets and animation clips with clear commercial licenses.
2. Implement Hardpoint rotation/scoring and Search & Destroy round/bomb state server-authoritatively, with reconnect and overtime tests.
3. Replace JSON store with PostgreSQL migrations and transactions; add Redis queue/room leases and distributed match workers.
4. Deploy TLS/WSS regional servers; add telemetry, anti-cheat, rate limiting, backups, privacy controls and load tests.
5. Vendor web dependencies, build signed Android artifacts and profile on representative devices.
