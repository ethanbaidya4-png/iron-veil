# IRON VEIL 8.2 — Forest Asset Scouting & Implementation Prep

**Status:** Preparation only. This branch does not change the live mission environment. Do not integrate the forest until the Rook and Elena portrait review gate passes.

## Current terrain constraints

- Mission 01 uses a connected 320 m × 320 m mountain terrain height field with ten integrated distant massifs.
- Existing vegetation is sparse: juniper shrubs and grass clumps are present, but the scene needs actual tall conifer canopy layers.
- The facility, helicopter insertion area, roads, objectives, patrol routes and combat sightlines must retain clear space.
- The target look is a wet, high-altitude Himalayan valley, not a uniform Christmas-tree layout.

## Asset candidates

### A. Tevy Norway Spruce — strongest spruce technical candidate

Source: https://tevy.dev/models/norway-spruce

- CC0 1.0.
- Mature tree described at about 20 m, with drooping branchlets and needle-spray cards.
- Three supplied LODs: LOD0 41,432 triangles / 4.5 MB; LOD1 14,282 / 1.8 MB; LOD2 2,520 / 496 KB.
- Includes sway/flutter data for a custom wind shader.
- Pinned immutable GLB paths: `https://tevy.dev/models/norway-spruce/v1/lod0.glb`, `/v1/lod1.glb`, `/v1/lod2.glb`.
- SHA-256 by LOD: `63d364cdec9bbcef366c25ed0397d17f3cff57d3e62cf8aff2ce06fc987fbbf7`, `1a99b9b1d8c5307337c204e4db26cecaf6493e4c2e11f51f6254d822dd1e6d07`, `2dbb026f880470e94924e9eb99acba144a7486ecc27908487235a1558b91285f`.
- Good for testing a tall spruce silhouette and a complete LOD pipeline.
- Caveat: Norway spruce is a visual proxy, not Himalayan spruce (Picea smithiana). The needle-spray cards must be checked in close shots to ensure they do not read as flat planes.

### B. Tevy Scots Pine — strongest pine LOD prototype

Source: https://tevy.dev/models/scots-pine

- CC0 1.0.
- Mature tree described at about 20 m.
- Three supplied LODs: LOD0 46,910 triangles / 4.1 MB; LOD1 11,450 / 1.8 MB; LOD2 1,942 / 310 KB.
- Includes sway/flutter data for a custom wind shader.
- Pinned immutable GLB paths: `https://tevy.dev/models/scots-pine/v1/lod0.glb`, `/v1/lod1.glb`, `/v1/lod2.glb`.
- SHA-256 by LOD: `937d65ec30f47b72800e684d9cb1c1b4524bcfbb1bcd65bd4532c1e28dd47f7b`, `9b6b04bd8c42f94abb5f6553106642eec808439ae2309846583b915c9b1c8d90`, `56a64a57948d13d22ed859bcee0ce5e284159a069942d2ea0e3f0d2169a41a8b`.
- Good for validating scale, trunk visibility, branch silhouette and LOD switching.
- Caveat: its long bare orange upper trunk and flat-topped crown are not an exact Himalayan blue-pine (Pinus wallichiana) silhouette. Treat as a prototype, not an approved final pine.

### C. Tevy Young Norway Spruce — understory / sapling candidate

Source: https://tevy.dev/models (listed as “Young Norway Spruce”)

- CC0 1.0; about 3.3 m tall with dense regular branch whorls down to the ground.
- LOD0 7,259 triangles / 1.0 MB; LOD1 1,650 / 328 KB; LOD2 532 / 101 KB.
- Includes wind data.
- Pinned v1 paths: `https://tevy.dev/models/young-spruce/v1/lod0.glb`, `/v1/lod1.glb`, `/v1/lod2.glb`.
- SHA-256 by LOD: `13b6e8804fca9fc62bac48634dc8978c49855c692ecefdf03f7d69ebc6739fe3`, `7e8b0f8f9af441d9fae9ac155e4a8c94bb69162c8586704f72a55a063abfc402`, `e5cff7768bc0debd6173bb5363723d64165e5befee041d5eea79127c862ec164`.
- This gives us a useful young-tree variant for natural age variation, but it is still Norway spruce rather than Himalayan spruce.

### D. Mint Fir Tree — possible fir silhouette proxy, not approved for close-up use

Source: https://mint.gg/free-3d-models/fir-tree

- CC0 1.0, 19,754 triangles, 3.3 MB, one mesh, one material and three embedded textures.
- Delivered dimensions are approximately 0.978 × 1.89 × 0.971 m; it would need uniform rescaling for a mature forest tree.
- Its foliage is described as stacked tiers of small spiky clumps and slightly stylized.
- The page lists additional 496- and 1,178-triangle low-poly variants.
- Use only as a silhouette comparison / provisional distance variant until a proper branch-and-trunk close-up passes review.
- Not an exact West Himalayan fir (Abies pindrow).

### E. Mint Blue Spruce — reject for foreground / close-up

Source: https://mint.gg/free-3d-models/blue-spruce-tree

- CC0 1.0, 19,634 triangles, 4.1 MB, one mesh and one material with three embedded textures.
- The published description explicitly says the surface reads as one sculpted mass and has no visible trunk.
- It may be useful as a distant fill experiment, but it does not meet the requirement for believable close 3D trunks and branching. Do not use it as the main forest tree.

## Asset decision

Start visual tests with **Tevy Norway Spruce LODs and Tevy Scots Pine LODs** because they provide three actual geometry levels, consistent pinned model versions and CC0 licensing.

Keep **a realistic fir model as an open asset gap**. Do not disguise the Mint fir proxy as a true Himalayan fir, and do not purchase the FoliMesh pack until the free prototypes have been assessed in the game.

The final production library should contain multiple shape / age variants for the core roles:
1. Tall irregular pine silhouette.
2. Dense layered fir silhouette.
3. Tall spruce with drooping branchlets.
4. Young saplings, dead snags and a small number of deciduous / alpine accents.

## Proposed forest system

1. **Asset library:** pin source URL, version, licence, file size, triangle count, dimensions, material count and SHA-256 for each approved GLB. Preserve original source files and keep each LOD explicitly mapped to one tree identity.
2. **LOD selection:** use screen-space height where practical, with an initial distance fallback: LOD0 only for a few hero / near trees; LOD1 for near and middle groves; LOD2 for far 3D trees; distant silhouettes only beyond the point where branch detail is no longer legible. Tune the thresholds from screenshots and device tests rather than treating the initial distances as final.
3. **Instancing:** batch repeated static tree geometry by species, LOD and material. Avoid creating one independent full scene graph per tree. Preserve per-instance scale, yaw and slight tint variation.
4. **Placement:** use a deterministic seeded cluster distribution, not an even grid. Bias species and density by terrain height, slope, aspect and ground biome. Avoid steep exposed rock, scree fans, buildings, the service road, helicopter landing zone, objectives, spawn and patrol routes.
5. **Combat readability:** explicitly reserve facility approaches, key mission corridors and tested firing lanes. Forest edges can frame sightlines, but trees must not unexpectedly block required enemy visibility or player navigation.
6. **Mountain transition:** dense lower / middle-slope groves, smaller and sparser trees toward the upper shoulder, then scrub, exposed rock and bare ridges. Add logs, roots, boulders and ground cover as transitions rather than placing trees on bare cliff faces.
7. **Lighting and shadows:** retain the existing mobile shadow-map budget. Limit dynamic tree shadows to the nearby playable area; use cheaper ambient / baked-looking shading for distant forest.
8. **Wind:** use low-amplitude, coherent canopy sway. First inspect the source wind metadata and vertex layout; do not apply a generic deformation that bends trunks or tears foliage.
9. **Streaming and culling:** use distance / frustum culling and chunked loading. Avoid loading every LOD of every tree at scene start if memory tests show pressure.

## First review gallery additions (after the portrait gate)

- Valley establishing view showing forest depth from valley floor to ridgeline.
- Close ground-level view of one pine and one spruce showing trunk, branch structure, needles, bark and ground blending.
- Fir candidate comparison against the intended Himalayan reference silhouette.
- Forest edge beside the service road and around the relay compound, proving clear access and preserved combat lanes.
- Distant ridge silhouette test to check LOD transitions and atmospheric depth.
- Mobile-size capture with triangle count, draw-call count, memory and frame-time diagnostics.

## Approval rules

- Do not approve a model from its store thumbnail alone. Inspect the actual GLB from multiple angles in the Three.js game scene.
- A model is not “photoreal” simply because its product page calls it realistic.
- No purchases without first comparing a working free prototype.
- This preparation document does not authorize implementation in the live mission. The portrait review gate remains first.
