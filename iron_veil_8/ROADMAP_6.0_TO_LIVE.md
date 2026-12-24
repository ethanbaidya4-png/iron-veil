# From prototype to public live service

## Implemented in this package
- Browser-first FPS client and procedural operator presentation.
- Weapon inspect/reload actions and synthesized effects.
- Sprint, crouch and combat-slide controls.
- Four existing arenas and two existing modes.
- Authenticated accounts, server-held ranked results and 5v5 WebSocket queues.

## Still required for the requested full release
1. **Character art/animation:** commission or create original rigged high-detail operator and weapon assets; add retargeted idle, walk, sprint, crouch, slide, vault, reload and hit reactions. The current procedural rig is a placeholder.
2. **Large maps/modes:** build streamed modular maps with server-matched collision; implement and test modes such as Hardpoint and Search & Destroy with authoritative objective state, round flow and reconnect handling.
3. **Audio:** replace synthesized tones with original recorded/created weapon reports, tails, reload Foley, footsteps, surfaces, occlusion and spatial mixing.
4. **Cloud accounts:** migrate JSON accounts to PostgreSQL with migrations, transactions, unique constraints, backups and tested restore. Add email verification, password reset, MFA options and account deletion/export flows.
5. **Public matchmaking:** Redis-backed queue tickets, rating bands, region/latency selection, server allocation, reconnect grace, party support and operational dashboards.
6. **Dedicated hosting:** deploy multiple authoritative match workers in regions, HTTPS/WSS edge routing, autoscaling, DDoS protection, telemetry, crash reporting and incident response.
7. **Release validation:** Android device matrix, touch ergonomics, performance budgets, battery/thermal tests, accessibility, privacy review, penetration test and load test.

## Deployment warning
The included Node server is single-process and stores account/session data in JSON. Use one instance with persistent disk for controlled prototype tests only. Do not run multiple replicas against separate local stores and do not advertise it as production-scale public matchmaking. The public server is not deployed by this package.
