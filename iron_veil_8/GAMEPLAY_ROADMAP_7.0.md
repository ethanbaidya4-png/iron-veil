# IRON VEIL 7.0 — build status

## Included in this prototype
- Two additional original procedural arena layouts: Citadel Complex and Metroplex (six selectable arenas total).
- Existing procedural operator rigs, first-person weapon model, weapon inspection/reload presentation and sprint/crouch/slide movement retained from 6.0.
- Server recognizes the two new map identifiers; account and match server remains the 6.0 single-process implementation.
- Capacitor configuration and Android build notes supplied as a wrapper scaffold.
- PostgreSQL schema and Docker Compose for PostgreSQL/Redis supplied as infrastructure scaffolding.

## Not yet implemented / not to be advertised as live
- Photorealistic custom scanned operator assets or a production full-body animation graph. Existing characters are procedural low-poly rigs.
- Hardpoint and Search & Destroy server rules. Existing server game modes remain Team Deathmatch and Domination.
- PostgreSQL integration, Redis-backed distributed matchmaking, dedicated regional game servers, or cloud deployment. The current server persists to local JSON and runs matchmaking in one process.
- Compiled/signed Android APK or AAB. Capacitor config is a starting point only.

## Release gates
1. Replace JSON account persistence with PostgreSQL migrations and tested transaction-safe account/match writes.
2. Move queues and room leases to Redis; deploy authoritative game workers in at least two regions.
3. Implement and load-test Hardpoint and Search & Destroy server-side objectives, round transitions, overtime and disconnect rules.
4. Replace procedural operators with licensed/original GLB assets and a rigged animation state machine; profile mobile GPU/CPU and memory.
5. Vendor Three.js locally, add offline asset caching, Android permissions and signing, then test on representative low/mid/high Android devices.
6. Add anti-cheat telemetry, TLS/WSS, abuse controls, privacy policy, backups and monitoring before public launch.
