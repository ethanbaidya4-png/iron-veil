# IRON VEIL 8.0 — Commercial transition prototype

This release packages the existing playable 7.0 browser FPS plus infrastructure and Android release scaffolding. It is not a completed commercial game or public online service.

## Run locally
- Install Node.js 18+ (20+ recommended for Android tooling).
- Run `npm install` then `npm start`.
- Open `http://localhost:8787`.

## Infrastructure scaffold
See `infra/README.md`. PostgreSQL and Redis are not yet connected to the current game server.

## Android
See `ANDROID_RELEASE_CHECKLIST.md`. No APK is included.

## Feature status
Current playable modes: Team Deathmatch and Domination. Hardpoint and Search & Destroy, custom production character assets, distributed matchmaking and hosted regional servers remain future implementation work. See `GAMEPLAY_ROADMAP_8.0.md`.
