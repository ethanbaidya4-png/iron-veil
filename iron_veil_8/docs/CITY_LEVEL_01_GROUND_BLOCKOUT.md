# CITY-01 — LEVEL 0 GROUND BLOCKOUT SPECIFICATION

**Map:** KALDAR — Upper Valley Municipal District  
**Pass:** Ground / Level 0 only  
**Status:** First build slice; dimensions are design targets until checked against player collision and movement  
**Coordinate system:** metres; north = -Z, south = +Z, west = -X, east = +X  
**Origin:** Civic Plaza centre (0, 0)

---

## 1. What this pass must deliver

A walkable, collision-tested city skeleton. This pass is successful only when a player can traverse the city, understand the three routes, reach every district, and see the major landmarks. It is not meant to look finished.

**Build now:** terrain base, five road corridors, sidewalks, crossings, nine district footprints, shell buildings, bus yard, power yard, plaza, parking-deck footprint, perimeter walls and basic cover.

**Do not build now:** detailed interiors, climbable roofs, second floors, destructible props, final PBR materials, crowds, traffic simulation or multiplayer systems.

## 2. Coordinate grid and district bounds

All bounds are inclusive planning ranges. Leave a 2–4 m service/sidewalk setback between building shells and road kerbs unless a building is intentionally built to the street line.

| ID | District | X min..max | Z min..max |
|---|---|---:|---:|
| D01 | Old Market | -150..-46 | -150..-76 |
| D02 | Municipal HQ | -46..+46 | -150..-76 |
| D03 | Apartment Quarter | +46..+150 | -150..-76 |
| D04 | Bus Depot | -150..-46 | -64..+64 |
| D05 | Civic Plaza | -46..+46 | -64..+64 |
| D06 | Clinic Quarter | +46..+150 | -64..+64 |
| D07 | Warehouse Yard | -150..-46 | +76..+150 |
| D08 | Power Yard | -46..+46 | +76..+150 |
| D09 | Parking Deck | +46..+150 | +76..+150 |

The cross streets at Z=-70 and Z=+70 create the gaps between district rows. Do not fill those gaps with building footprints.

## 3. Street geometry

### 3.1 North–south routes

| Segment | Centreline | Width | Extent |
|---|---|---:|---|
| West / Market Street | X=-92 | 12 m | Z=-150..+150 |
| East / Residential Street | X=+92 | 12 m | Z=-150..+150 |
| Central Avenue — north | X=0 | 16 m | Z=-150..-35 |
| Central Avenue — south | X=0 | 16 m | Z=+35..+150 |
| Plaza west bypass | X=-43 | 8 m | Z=-34..+34 |
| Plaza east bypass | X=+43 | 8 m | Z=-34..+34 |\n| Plaza north connector | Z=-35 | 8 m | X=-43..+43; joins both bypasses to north avenue; outer north sidewalk only |\n| Plaza south connector | Z=+35 | 8 m | X=-43..+43; joins both bypasses to south avenue; outer south sidewalk only |

Central Avenue must not cut through the centre of Civic Plaza. The two side bypasses run at X=-43 and X=+43. Add an 8 m connector across X=-43..+43 at each plaza end (Z=-35 and Z=+35). The north connector ties both bypasses into the north Central Avenue segment; the south connector ties them into the south segment. This must form a continuous, testable loop around the pedestrian objective.

### 3.2 East–west connectors

| Segment | Centreline | Width | Extent |
|---|---|---:|---|
| North Cross Street | Z=-70 | 10 m | X=-150..+150 |
| South Cross Street | Z=+70 | 10 m | X=-150..+150 |
| West market/service link | Z=-18 | 5.5 m | X=-150..-48 |
| East clinic/service link | Z=-18 | 5.5 m | X=+48..+150 |
| West depot/service link | Z=+18 | 5.5 m | X=-150..-48 |
| East residential/service link | Z=+18 | 5.5 m | X=+48..+150 |

These alleys sit behind the district frontages. They are not extra full-width roads. Use paving changes, drainage channels and wall setbacks to communicate their secondary status.

### 3.3 Sidewalks and crossings

- Main streets: 2.5–3 m sidewalks on each side.
- Cross streets: 2–2.5 m sidewalks.
- Alleys: no continuous raised sidewalk; use a 0.5–1 m edge/doorstep zone where space allows.
- Mark four pedestrian crossing locations at the major route intersections. Do not paint every road crossing.
- Keep kerbs low enough for the actual player collision and vehicle props.
- Use ramps at any sidewalk corner where the player can cross; avoid invisible collision lips.

## 4. Building shell schedule

The centre positions and footprints below are initial greybox placements. A footprint is width along X × depth along Z.

| Asset ID | District | Centre (X,Z) | Footprint | Height target | Shell |
|---|---|---:|---:|---:|---|
| MKT-01 Market arcade | D01 | (-123,-111) | 40 × 24 m | 9 m | 2 storeys |
| MKT-02 Shop row | D01 | (-64,-111) | 36 × 18 m | 6–8 m | 1–2 storeys |
| MKT-03 Courtyard kiosk | D01 | (-119,-82) | 10 × 8 m | 3.5 m | Single storey |
| HQ-01 Municipal HQ | D02 | (+29,-112) | 32 × 28 m | 11 m | 2 storeys |
| HQ-02 Records annex | D02 | (-25,-112) | 26 × 18 m | 7 m | 1–2 storeys |
| APT-01 Apartment west | D03 | (+61,-111) | 27 × 28 m | 10 m | 3 storeys, shell only |
| APT-02 Apartment east | D03 | (+123,-111) | 38 × 30 m | 12 m | 3 storeys, shell only |
| DEP-01 Terminal hall | D04 | (-120,0) | 38 × 24 m | 7 m | Single storey |
| DEP-02 Loading canopy | D04 | (-66,0) | 26 × 14 m | 5 m | Open-sided |
| DEP-03 Maintenance shed | D04 | (-120,+43) | 22 × 16 m | 5 m | Single storey |
| PLA-01 Civic landmark | D05 | (0,0) | Plaza 68 × 62 m | Props below 2.2 m initially | Open |
| CLI-01 Clinic | D06 | (+120,0) | 38 × 30 m | 8.5 m | 2 storeys |
| CLI-02 Clinic annex | D06 | (+64,+35) | 20 × 18 m | 4.5 m | Single storey |
| WH-01 Warehouse | D07 | (-123,+112) | 40 × 30 m | 7 m | 1–2 storeys |
| WH-02 Side office | D07 | (-61,+112) | 14 × 12 m | 4 m | Single storey |
| PWR-01 Control cabin | D08 | (-25,+112) | 16 × 12 m | 4 m | Single storey |
| PWR-02 Switchgear footprint | D08 | (+25,+112) | 20 × 24 m | 3–5 m | Equipment shells |
| PK-01 Parking deck | D09 | (+123,+112) | 38 × 38 m | 6 m | Ground-level shell now; upper deck later |

Check all footprints against road, sidewalk and setback geometry in the greybox. If any footprint overlaps a road, adjust the building placement first; do not silently narrow the street.

## 5. Civic Plaza layout

Plaza boundary: X=-34..+34, Z=-31..+31 (68 × 62 m).

Place these greybox objects:
- Dry fountain/monument footprint: 10 × 8 m, centred near (0,-2).
- Four low planter/stone-wall islands, each 6–9 m long and no higher than 1.1 m.
- Two small kiosk shells, approximately 5 × 4 m, offset from the centreline.
- One clock/monument landmark, total height target 8–10 m; its base must not obstruct the objective marker.
- Two wide pedestrian entries from north/south and one side entry from each bypass lane.

The plaza must have at least three visible exits. No solid prop may create a hidden single-entry pocket.

## 6. Cover and prop blockout

Greybox the cover before decorative detail.

- Market: stall counters, shutter recesses, low walls, parked scooter/bike placeholders and two delivery vehicles.
- Depot: three bus placeholders aligned to bays, canopy columns and two low concrete islands.
- Plaza: four low planters, dry fountain, one kiosk pair and two damaged street-furniture groups.
- Clinic: ambulance placeholder, courtyard wall sections and a covered entrance.
- Warehouse: pallet stacks, two cargo-container placeholders and a loading-dock lip.
- Power yard: fence segments, one gate opening, transformer/switchgear shells and cable-gantry posts.
- Parking: concrete perimeter walls and one ramp placeholder; no playable upper floor in this pass.

Do not scatter cover uniformly. Every cover object must have a clear reason: protect a crossing, shape a route, establish a landmark or support a specific encounter. Avoid thin decorative objects being treated as bulletproof cover.

## 7. Route and navigation checks

Before art:
1. Walk south spawn to Power Yard.
2. Walk Power Yard to Bus Depot.
3. Walk Bus Depot to Civic Plaza using the west route.
4. Reach Civic Plaza by the central route and both bypasses.
5. Reach Clinic by the east route.
6. Move from Clinic to Municipal HQ through the north connector.
7. Reach north extraction from at least two routes.
8. Verify every alley has a through-route or a deliberate side exit.

For each objective A/B/C, verify at least two routes that differ for a meaningful part of the journey. A route does not count as independent if it rejoins the same narrow choke immediately before the objective.

## 8. Sightline audit

Capture from player eye height at:
- Each spawn exit.
- Each major four-way junction.
- Each objective approach.
- Both ends of Central Avenue.
- Plaza north, south, east and west entries.
- Market arcade entrances.
- Bus depot vehicle yard.
- Clinic courtyard.
- Parking deck approach.

Record any uninterrupted view longer than 60 m. Keep intentional landmark views, but break ordinary street views with building corners, parked vehicles, planters, kiosks, bends or covered structures. Never solve a sightline problem by placing random tall props in the middle of the road.

## 9. Greybox acceptance checklist

- [ ] The playable ground footprint is within 300 × 300 m.
- [ ] All nine districts fit their bound ranges.
- [ ] West, central and east primary routes connect north-to-south.
- [ ] North and south cross streets connect all three routes.
- [ ] Civic Plaza interrupts Central Avenue and both bypasses connect around it.
- [ ] No building shell clips a road or blocks a sidewalk crossing.
- [ ] Every objective has at least two distinct approaches.
- [ ] No alley, yard or courtyard accidentally traps the player.
- [ ] Spawn exits have no direct line into the opposing spawn.
- [ ] Main street and plaza screenshots are readable at player eye height.
- [ ] The existing Mission 01 scene is unchanged.

## 11. Existing player-controller compatibility gate

The current stable campaign baseline (`feature/8.1.6-combat-proportion-fix`) has a legacy movement boundary and collision selection that must be changed before Kaldar can become a walkable mission:

- `canMove(x,z)` currently rejects positions beyond approximately ±27.8 m on either axis. Kaldar uses a ±150 m map boundary, so the existing limit cannot be reused.
- The existing movement function selects `missionEnvironment.colliders` only for the `signal` map; other maps use the legacy `solids` list. Kaldar needs its own city collider set and explicit map-specific boundary.
- The existing collision test adds 0.48 m of clearance around rectangular blockers. Keep that player clearance in mind when building doorway and alley collision boxes.
- Current controller targets are 5.15 m/s normal movement, 8.8 m/s sprint, 3.05 m/s crouch and 12.2 m/s slide. Camera height targets are 1.68 m standing, 1.22 m crouched and 1.02 m sliding.

**Implemented on the city branch:** Kaldar now has a separate game-environment builder and collider collection. Its player-centre boundary is ±149.52 m, preserving the existing 0.48 m controller clearance inside the ±150 m world footprint. Legacy arena objects are hidden only while Kaldar is selected; Mission 01 and the other six maps retain their original ±27.8 m bounds and collider sources. Kaldar is solo-only while the multiplayer server/map protocol remains unchanged.

A new browser smoke test deploys the actual game controller into Kaldar, checks its boundary and representative blocked/open locations, then drives the real `update()` loop along Central Avenue, West Market Street and East Residential Street. Crouch/sprint/slide edge cases and manual in-game review remain separate follow-up checks; squad/enemy AI navigation is not implemented by this pass.

## 10. Later passes (not part of this file's current build)

- **Level 1:** playable ground-floor interiors and selected first-floor rooms.
- **Level 2:** parking deck upper level, limited apartment/municipal rooftops and one pedestrian link.
- **Combat:** objective activation, patrol navigation, squad routes, cover validation and enemy encounter testing.
- **Art:** architectural assets, PBR, decals, signage, wet surfaces, weather and lighting after greybox approval.


## 12. Detail Pass 2 — road and district readability

**Status:** implemented on the Kaldar branch; pending refreshed visual review.

- The manifest now contains 90 measured Level 0 props: 61 hard/soft cover objects and 89 collision candidates. The cable gantry remains visual-only.
- Three timber produce crates add foreground detail to the Old Market stalls.
- Fourteen low concrete roadside planters add deliberate flank cover across the Civic Plaza, municipal/power approaches, Market Street, Warehouse Street, Apartment Street, Bus Depot and Clinic approaches. Eight parked civilian vehicles create taller hard-cover positions at the Civic Plaza approaches and along the Market/Residential route verges. All are outside road and sidewalk footprints and objective clearances.
- Shared surface-detail code generates road centre dashes, edge guidance, six zebra crossings at the three primary routes × two cross streets, segmented low curbs with intersection gaps, nine asphalt repair patches, bus-bay edge guides, the ambulance apron outline, power-yard gate hatching and parking-bay guides.
- Painted markings and curbs are visual-only; the six roadside planters and three market crates are included in the real Kaldar collider and hitscan-solid sets.
- Eight facade signs identify the market, general store, municipal HQ, bus terminal, clinic, warehouse, power control building and parking deck.
- The city geometry validator checks all seventeen added placements against district bounds, buildings, roads, sidewalks, objectives and existing props. Browser smoke asserts surface-detail counts; the real-controller smoke rechecks route traversal and collision gates.
- The three primary roads remain long straight corridors. Roadside cover creates flank decisions but is not a substitute for a player-eye-height sightline/fairness audit. Combat balance is not approved by this pass alone.
- This remains Level 0 only. No building interiors or rooftop routes were added.


## 13. Player-eye-height sightline audit and roadside cover tuning

**Measurement:** browser test samples 18 standing-player poses across Central Avenue, West Market Street and East Residential Street. At each pose it casts five horizontal rays at −18°, −9°, 0°, +9° and +18° from Y=1.68 m against the live Kaldar solid meshes, with a 100 m measurement range. Six first-person route captures are generated (north/south from each route).

**Baseline finding:** all 18 centre rays were open for the full 100 m test range. Existing building shells interrupted selected flank rays on the west/east routes, but the central approach had almost no eye-height interruption. The open central axis through Civic Plaza is retained as a landmark space; the tuning target is to add usable flank cover without reducing road or sidewalk widths.

**Roadside tuning:** eight parked civilian vehicles now sit outside road and sidewalk footprints: four at the north/south Civic Plaza approaches and two each along the Market Street and Residential Street verges. The road widths and centreline coordinates are unchanged. The geometry validator and actual controller traversal test are rerun after these placements. The ray audit separately reports open centreline views and flank rays blocked within 60 m; the central landmark sightline is not described as eliminated.

The player gallery upload includes the six eye-height route views plus insertion/traversal captures. Long centreline views remain intentional at this stage; further balance may require a future street-corner/architecture pass, not obstacles in the carriageways.


## 14. Detail Pass 3 — shared architectural façade dressing

**Status:** implemented as a shared visual-only layer on the architecture-detail feature branch; pending browser captures and human visual approval.

- All 16 enclosed Level 0 building shells receive multi-side window layouts, repeated window surrounds/mullions, horizontal floor bands, corner pilasters and front-corner rainwater downpipes.
- Both Old Market shopfronts receive cloth awnings; the apartment blocks receive eight shallow upper-floor balcony silhouettes; rooftops receive small HVAC/ventilation clusters.
- The detail layer is shared by the playable game environment and the isolated city review viewer, so screenshots and gameplay use the same façade geometry.
- Repeated dressing uses instanced meshes to limit draw calls. The current target is seven static instance batches rather than thousands of separate mesh draw calls.
- All façade meshes are visual-only. Existing building footprint colliders, solid shell meshes, player boundaries, road widths and prop cover assignments remain unchanged.
- Automated browser checks validate detail counts and create market, apartment and clinic close-up captures. Player traversal, hitscan and Mission 01 regressions remain required before the pass can be considered validated.
- This is an architectural readability pass, not final photorealistic art. Scanned/CC0 PBR surface materials, weathering, decals, interior lighting and district-specific art direction remain later work.


## 15. Detail Pass 4 — surface-specific CC0 PBR and district weathering

**Status:** integrated into the playable Kaldar environment and the Level 0 review viewer; automated browser tests validate texture loading and coverage.

- The playable city uses three distinct Poly Haven CC0 1K PBR sets: **Asphalt 01** for streets/alleys/repairs, **Concrete** for enclosed building façades, and **Concrete Pavement** for ground, district pads, sidewalks, curbs and concrete cover props.
- Each asset uses its color, OpenGL normal and roughness maps. The vendor script downloads the nine local JPEGs from Poly Haven during CI; game runtime reads only local files from `assets/surfaces/`.
- Physical repeat sizes follow the published asset widths: Asphalt 01 repeats at 2.1 m, board-formed Concrete at 4.0 m, and Concrete Pavement at 1.8 m. Every box or plane uses the repeat size associated with its material, so broad pavements do not inherit the grooved façade material or stretch a single texel field across the city.
- Road and building material tints were lifted toward neutral albedo to let the authored texture color show through. District wall colors retain restrained variation for Market sandstone, municipal slate, apartment masonry, depot concrete, clinic pale masonry, warehouse dust, power-yard green-grey and parking-deck concrete.
- A single instanced transparent weathering layer adds rain streaks, damp lower-wall staining and loading-yard dust to all four faces of each of the 16 enclosed building shells (64 visual-only façade instances). Opacity is deliberately restrained so the base materials remain legible.
- Weathering is not added to player collision boxes or hitscan solids. Existing building shells, prop cover, road widths, walkable routes and the ±150 m Kaldar boundary are unchanged.
- The material loader reports per-surface material counts and verifies all nine maps. A calibrated color-only fallback remains visible if local textures are unavailable, but the city browser regression rejects fallback instead of silently approving it.
- PBR uses vendored 1K JPGs, not runtime downloads or an external CDN. Android GPU memory/performance still needs physical-device measurement before increasing resolution or anisotropy.

