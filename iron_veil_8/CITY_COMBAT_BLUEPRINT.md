# IRON VEIL — KALDAR CITY COMBAT MAP BLUEPRINT

**Working title:** KALDAR — Upper Valley Municipal District  
**Map codename:** CITY-01 / URBAN ASCENT  
**Status:** Design + blockout specification; not yet integrated into the playable game  
**Target:** Standalone campaign district with a combat-mode-compatible route/objective layout  
**Branch:** `feature/city-combat-map-blueprint`  
**Baseline:** `feature/8.1.6-combat-proportion-fix` at `6f41a515eeb29b8c3`

---

## 1. Design goal

Build a believable high-altitude Himalayan border city that is memorable as a place first and a combat space second. It must support close, medium and occasional long engagements without becoming a straight shooting gallery, a maze of dead ends, or a grid of interchangeable streets.

The map is a **three-route hybrid**:

- **West / Market route:** dense storefronts, covered arcade, bus depot and service yards.
- **Centre / Civic route:** municipal headquarters, civic plaza and power infrastructure.
- **East / Residential route:** apartments, clinic, service lanes and a multi-level parking deck.

Two east-west cross streets connect the routes. Smaller alleys create short cuts, but must rejoin the network rather than trap the player. A pedestrian civic plaza interrupts the central avenue and creates a recognizable central combat space.

### Non-goals for the first pass

- No multiplayer networking, matchmaking or final competitive rules.
- No detailed interiors, destructible buildings, procedural civilians or final art.
- No full-city rooftop traversal.
- No merging into the main game branch until the blockout has been tested.
- The existing Mission 01 relay environment remains untouched.

## 2. Scale and coordinate system

All dimensions are metres.

| Setting | Value |
|---|---:|
| Full planning boundary | 320 × 320 m |
| Playable ground footprint | 300 × 300 m |
| Playable X bounds | -150 to +150 |
| Playable Z bounds | -150 to +150 |
| World origin | Centre of Civic Plaza (0, 0) |
| North | -Z |
| South | +Z |
| West | -X |
| East | +X |
| Ground datum | Y = 0 |

Use the game's existing Three.js world scale. Do not rescale the player, weapons or movement to fit the map. Road and doorway dimensions must be checked against the existing player collider before finalizing.

## 3. Ground-level macro layout

Nine districts occupy a 3 × 3 planning grid. Their planning bounds include the buildings and yards; the streets between them remain public space.

| Row | West district | Central district | East district |
|---|---|---|---|
| North (Z -150 to -76) | Old Market | Municipal HQ | Apartment Quarter |
| Middle (Z -64 to +64) | Bus Depot | Civic Plaza | Clinic Quarter |
| South (Z +76 to +150) | Warehouse Yard | Power Yard | Parking Deck |

A 12 m transition strip remains between the north/south district bounds and the east-west cross streets. The exact kerb and sidewalk lines are defined in `docs/CITY_LEVEL_01_GROUND_BLOCKOUT.md`.

### Primary routes

| Route | Alignment | Width | Role |
|---|---|---:|---|
| West / Market Street | X = -92 | 12 m | Close-to-medium route through shops, depot and loading yards |
| Central Avenue | X = 0 | 16 m | Main civic route; split around the pedestrian plaza |
| East / Residential Street | X = +92 | 12 m | Winding residential route with clinic and parking access |
| North Cross Street | Z = -70 | 10 m | Connects all three routes behind the north districts |
| South Cross Street | Z = +70 | 10 m | Connects all three routes behind the south districts |\n| Plaza end connectors | Z = -35 and +35 | 8 m | Join Central Avenue to both bypass lanes and close the civic-plaza loop |

### Civic Plaza interruption

Civic Plaza occupies X = -34 to +34 and Z = -31 to +31. It is pedestrian-only. Central Avenue terminates at the north and south edges of the plaza. Two 8 m bypass lanes run along X = -43 and X = +43 between Z = -35 and Z = +35. Two 8 m east-west connectors at Z = -35 and Z = +35 join both bypass lanes to the north and south ends of Central Avenue. This creates a continuous loop around the open objective, while preserving an uninterrupted pedestrian plaza.

### Alleys

- Two 5.5 m service alleys run behind the west-side blocks.
- Two 5.5 m service alleys run behind the east-side blocks.
- Alley openings must be visible from a street or identifiable with signage/lighting.
- No alley may end in an inaccessible pocket. A deliberate dead-end combat pocket must have at least one side exit and a clear tactical purpose.
- Alley connections are secondary choices, not the only route to an objective.

The machine-readable Level 0 layout keeps every building footprint inside its assigned district; road, sidewalk and objective-clearance checks are part of the blockout validation.\n\n## 4. District briefs

### D01 — Old Market (north-west)

**Identity:** weathered stone-and-plaster storefronts, metal shutters, fabric awnings, market arcade, small produce stalls and a compact courtyard.

**Core structures:**
- Covered market arcade: footprint 42 × 24 m, 2 storeys, ground-floor public route.
- Shop row: footprint 48 × 18 m, 1–2 storeys, multiple shuttered fronts.
- Courtyard: approximately 18 × 22 m, with two street connections.

**Gameplay:** close-range rooms and covered passages, with occasional medium-length street openings. Keep the market arcade traversable from at least two ends.

### D02 — Municipal HQ (north-centre)

**Identity:** concrete civic building, weathered official signage, radio mast, records annex, generator/service entrance.

**Core structures:**
- Municipal HQ: 38 × 28 m, 2 storeys.
- Records/radio annex: 26 × 18 m, 1–2 storeys.
- Small secured forecourt with multiple entrances.

**Gameplay:** campaign intelligence objective. Provide a readable public entrance and a separate service entrance. Interior traversal is a later vertical pass.

### D03 — Apartment Quarter (north-east)

**Identity:** 2–3 storey residential blocks, balconies, exterior stairs, laundry lines, shops at street level and narrow shared courtyards.

**Core structures:**
- Two apartment blocks, approximately 27 × 28 m and 42 × 30 m.
- One shared courtyard, two street exits.

**Gameplay:** short-to-medium engagements. Only selected stairwells and upper-floor rooms become playable; do not make every apartment accessible.

### D04 — Bus Depot (middle-west)

**Identity:** bus terminal hall, covered loading canopy, bus bays, ticket window, maintenance shed and a fenced vehicle yard.

**Core structures:**
- Terminal hall: 38 × 24 m.
- Loading canopy: 42 × 14 m.
- Maintenance shed: 22 × 16 m.
- Three bus-bay cover islands.

**Gameplay:** medium-range yard broken by parked vehicles, canopy columns and terminal walls. Buses are cover, not indestructible maze walls; preserve walkable gaps and readable exits.

### D05 — Civic Plaza (centre)

**Identity:** 68 × 62 m pedestrian landmark space with a dry fountain, clock/monument element, planters, low retaining walls and damaged street furniture.

**Gameplay:** the map's principal open combat space. Break uninterrupted sightlines with low cover islands and offset kiosks. Never fill the plaza with random props: the landmark and objective must remain visually legible from the approaches.

### D06 — Clinic Quarter (middle-east)

**Identity:** small municipal clinic, treatment wing, ambulance lay-by, courtyard and service lane.

**Core structures:**
- Clinic: 38 × 30 m, 2 storeys.
- Annex: 24 × 18 m, 1 storey.
- Courtyard/ambulance lay-by with two entrances.

**Gameplay:** close-to-medium engagements with an interior/exterior transition. The clinic objective should not be visible from the north/south spawn areas.

### D07 — Warehouse Yard (south-west)

**Identity:** logistics warehouse, loading dock, small office, fenced storage yard, stacked pallets and a side vehicle gate.

**Core structures:**
- Warehouse: 42 × 30 m, 1–2 storeys.
- Loading dock: 18 × 8 m.
- Side office: 14 × 12 m.
- Open vehicle yard.

**Gameplay:** medium-range cover movement. Stack pallets and containers in deliberate groups with walkable lanes, not a random maze.

### D08 — Power Yard (south-centre)

**Identity:** compact transformer/substation yard, utility control cabin, cable gantry, security fence and a visible service gate.

**Core structures:**
- Utility yard: 40 × 32 m.
- Control cabin: 16 × 12 m.
- Transformer/switchgear props inside a fenced footprint.

**Gameplay:** campaign power-restoration objective. The fence must have a visible entrance and must not create an unescapable enclosure.

### D09 — Parking Deck (south-east)

**Identity:** two-level concrete parking structure with one open ramp, stair core, partial perimeter walls and parked civilian vehicles.

**Core structures:**
- Deck footprint: 48 × 38 m.
- Ground level plus one playable upper deck in the later vertical pass.
- One ramp and one protected stair connection.

**Gameplay:** a single deliberate elevated route. Upper-deck visibility must be controlled so it does not dominate the whole map.

## 5. Combat-mode foundation

Three objective spaces are placed far enough apart to create route choices:

| Objective | Position (X, Z) | District | Purpose |
|---|---:|---|---|
| A — Market | (-118, -91) | Old Market courtyard | Tight urban control point |
| B — Civic | (0, 0) | Civic Plaza | Central landmark/control point |
| C — Clinic | (+118, +25) | Clinic Quarter courtyard | Courtyard/interior control point |

Campaign-only objectives:
- Restore power: Power Yard exterior approach, approx. (-25, +94).
- Recover communications record: Municipal HQ exterior approach, approx. (+29, -94).
- Campaign entry: south gate, approx. (0, +144).
- Campaign extraction: north gate, approx. (0, -144).

Competitive spawn concepts:
- North team staging: north edge behind a hard visual screen.
- South team staging: south edge behind a hard visual screen.
- No direct spawn-to-spawn sightline.
- No spawn should have a direct shot into an objective capture volume.
- Spawn exits must offer at least two route choices within the first 25–35 m.

These are design locations only. The current project is a single-player prototype and does not yet implement competitive multiplayer.

## 6. Engagement and fairness targets

These are playtest goals, not claims about achieved balance.

- Approximately 50% close engagement spaces (0–15 m), 35% medium (15–35 m), and 15% longer (35–60 m).
- Avoid unbroken urban sightlines exceeding 60 m unless the space is an intentional landmark set-piece with multiple hard breaks.
- Every major objective should have at least two approach routes.
- Every exposed crossing should have readable cover before and after it.
- Avoid cover that creates pixel gaps or accidental head-glitch positions.
- Do not place climbable props beside a boundary if they allow out-of-map traversal.
- Each raised position must have a counter-route or a protected way to leave.
- Do not make visual clutter so dense that enemies, squad members and objective markers disappear.

## 7. Vertical map levels

The city will be built in distinct vertical passes. The ground network is the first deliverable.

| Pass | Contents | Status |
|---|---|---|
| Ground / Level 0 | Terrain, roads, sidewalks, district footprints, yards, plaza, ground cover and navigation | **Starting now** |
| Level 1 | Selected interiors and first-floor rooms: market arcade, municipal HQ, clinic, depot hall | Planned |
| Level 2 | Parking deck upper floor, selected rooftops, one pedestrian connector, stair/elevator access | Planned |
| Art pass | Photoreal PBR materials, signs, cables, street furniture, vehicles, lights, weather, debris | Planned after blockout |
| Combat pass | Enemy/squad navigation, spawn safety, objective rules, cover tuning and encounter pacing | Planned after path testing |

## 8. Build order and acceptance gates

### Gate 0 — Design lock
- Freeze coordinate system, roads, district footprints and objective locations.
- Keep this spec versioned on a separate branch.

### Gate 1 — Ground greybox
- Build only road slabs, sidewalks, collision-safe building masses, plaza and yard boundaries.
- No high-detail textures.
- Confirm all nine districts are recognizable from silhouette and layout.
- Confirm the three main routes and two cross streets are connected.

### Gate 2 — Traversal test
- Verify each objective has at least two independent approaches.
- Verify no blocked alleys, trapped yards or broken street connections.
- Walk the main campaign route with the actual player collider.

### Gate 3 — Combat test
- Capture all main junctions from player eye height.
- Measure exposed sightlines and cover spacing.
- Test both campaign flow and the A/B/C objective layout with bots before adding fine art.

### Gate 4 — Vertical levels
- Add interiors and selected upper floors only after ground navigation is stable.

### Gate 5 — Art and performance
- Add final assets and effects after visual and gameplay blockout approval.
- Test desktop browser and physical Android separately. Headless browser success is not Android performance evidence.

## 9. Implementation boundary

This blueprint is a design asset on an isolated branch. It does not alter `mission-environment.js`, Mission 01, forest code, character assets, the default branch, or existing pull requests. The first implementation should be a separate city environment module and a debug/test route so the team can inspect the city without changing the existing campaign flow.

## 11. Existing player-controller compatibility gate

The current stable campaign baseline (`feature/8.1.6-combat-proportion-fix`) has a legacy movement boundary and collision selection that must be changed before Kaldar can become a walkable mission:

- `canMove(x,z)` currently rejects positions beyond approximately ±27.8 m on either axis. Kaldar uses a ±150 m map boundary, so the existing limit cannot be reused.
- The existing movement function selects `missionEnvironment.colliders` only for the `signal` map; other maps use the legacy `solids` list. Kaldar needs its own city collider set and explicit map-specific boundary.
- The existing collision test adds 0.48 m of clearance around rectangular blockers. Keep that player clearance in mind when building doorway and alley collision boxes.
- Current controller targets are 5.15 m/s normal movement, 8.8 m/s sprint, 3.05 m/s crouch and 12.2 m/s slide. Camera height targets are 1.68 m standing, 1.22 m crouched and 1.02 m sliding.

**Integration requirement:** before calling this a playable city, add map-specific bounds of X/Z = -150..+150, route collision through a dedicated Kaldar collider list, and verify standing, crouched, sprinting and sliding movement through all three routes, yards, doorways and spawn/extraction boundaries. Squad navigation and enemy navigation need the same city bounds. The current Level 0 preview does not perform these player-collision tests.

## 10. Research references

- Epic Games — [Project Setup and Level Blockout](https://dev.epicgames.com/documentation/en-us/unreal-engine/designer-01-project-setup-and-level-blockout-in-unreal-engine)
- The Level Design Book — [Blockout](https://book.leveldesignbook.com/process/blockout)
- The Level Design Book — [Process](https://book.leveldesignbook.com/process)
- Felix Antoine Gosselin — [Watchtower multiplayer level case study](https://felixantoinegosselin.com/portfolio/watchtower)

The references inform the iterative blockout/playtest approach. The map dimensions, districts and coordinates above are original IRON VEIL design proposals.
