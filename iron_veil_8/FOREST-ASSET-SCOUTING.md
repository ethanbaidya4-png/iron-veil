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

### D. Himalayan & East Asian Conifers pack — best exact-species candidate for Himalayan spruce

Source: https://superhivemarket.com/products/world-vegetation-himalayan-east-asian-conifers-and-bamboo

- Includes an actual **Picea smithiana (West Himalayan / Morinda spruce)** original mesh: 7,428 triangles, 11.10 m tall.
- Also includes **Cedrus deodara (Himalayan cedar)**: 4,880 triangles, 9.51 m tall, plus six other East Asian / Himalayan-region plants.
- All eight original meshes total 51,976 triangles. The pack also includes Parallax versions: two crossed quads (4 triangles) per plant for distant representation. These are only for far LODs, never close-up trees.
- Product page lists Blender 4.5, packed materials/textures and a **Royalty Free** licence. Current price: $5; one rating is shown, so inspect the delivered file before approving it.
- The page documents original geometry but does not describe ready-made GLB exports or full LOD0/1/2 geometry. We would need to export selected objects from Blender, generate simplified LODs, and verify the embedded textures/materials in Three.js.
- **Current status:** strongest exact-species spruce candidate; not purchased, imported or visually approved.

### G. Vinish.Dev free conifer collection — useful compact GLB comparison set

Source: https://vinish.dev/free-3d-models/conifers

- Twelve conifers are listed in GLB, glTF, OBJ and STL; individual assets are 395 KB–1.8 MB and 4,384–49,944 triangles.
- Listed as free for commercial use under **CC BY 4.0** (credit required); no login is listed as necessary.
- Useful candidates include Norway spruce (47,032 tris / 1.8 MB / 19.19 m), Scots pine (14,572 / 753 KB / 17.86 m), blue spruce (22,159 / about 1 MB / 8.69 m) and balsam fir (31,816 / 1.3 MB / 10.69 m).
- Balsam fir is a fir proxy for Abies pindrow, not the same species. Blue spruce is Picea pungens, not Picea smithiana. Scots pine is not Pinus wallichiana.
- The collection is worth testing because it has GLB downloads and named parts (trunk, needles, cones) at reasonable file sizes. Keep CC BY 4.0 attribution in the game credits / asset manifest.
- **Current status:** free testing set; individual model visuals and mesh structure still require in-game review.

### H. Exact West Himalayan fir source — technically heavy, not mobile-ready as supplied

Source: https://www.turbosquid.com/3d-models/abies-pindrow-3d-model-1940788

- Explicitly named **Abies pindrow / West Himalayan fir**, with three models approximately 7–9 m tall.
- Listed at $13, with 3ds Max and FBX formats plus a texture archive; the model page lists 848,321 polygons and 2,380,631 vertices.
- Too dense for direct use as a repeated mobile-game forest asset. It would require substantial decimation, material consolidation, texture baking and custom LOD generation before a meaningful test.
- **Current status:** exact botanical reference / possible high-detail source only; do not buy or import without checking whether the delivered assets can be reduced cleanly.

### I. TurboSquid Spruce Sapling — separate paid sapling, not a Tevy asset

Source: https://www.turbosquid.com/3d-models/3d-model-spruce-sapling-2198258

- A 0.5 m spruce sapling with 14,722 triangles, four materials and PBR textures.
- Listed at $19. Formats shown: 3ds Max, FBX and OBJ.
- No CC0 licence or ready-made LOD set is stated on the listing. It would require purchase, conversion to GLB and mobile optimisation.
- This is not the Tevy Young Norway Spruce above. The Tevy sapling is CC0 and already has three GLB LODs, so the TurboSquid version is not our first choice.

### J. Vinish.Dev forest scene pieces — useful composition and ground-dressing references

Source: https://vinish.dev/free-3d-models/natural-landscape-scenes/pine-forest-clearing

- The full pine-forest scene is 200 × 200 m, 163,579 triangles and 6.4 MB, CC BY 4.0. It contains a stream, trail, clearing, boulders, logs, grass, ferns, bushes and a mixed stand of 507 conifers plus 14 birches.
- More useful for our mobile scene: the separate **Dense Pine Stand** asset is 32.06 × 32.00 × 22.19 m, 7,662 triangles / 1.1 MB, with 29 conifers, six ferns, 14 grass clumps, rocks and a needle-strewn forest floor.
- The separate stand is a pre-composed far / middle-distance forest patch candidate, but it is not a substitute for individual LOD trees: inspect its material quality, internal visibility, scale and whether it can be split into reusable individual models before deciding.
- The full 200 m scene should not be dropped into Mission 01 as-is: it would duplicate terrain, trees and props, and its geometry / layout would conflict with our existing connected mountain and mission routes. Use it as a source of composition and selected dressing only.
- CC BY 4.0 requires credit to Vinish.Dev; include that attribution in the asset manifest / game credits if any pieces are shipped.
- **Current status:** catalogue candidate only; not downloaded or visually approved in our actual mission.

## Asset decision

Start the visual tests with **Tevy Norway Spruce + Young Norway Spruce** as the reproducible CC0 LOD baseline, and use the **Superhive Picea smithiana** mesh as the leading exact-Himalayan-spruce candidate if the delivered Blender asset passes inspection. The Superhive pack's parallax representation is appropriate only for very distant silhouettes.

For pine, compare Tevy Scots Pine with Vinish.Dev's compact Scots Pine GLB; neither is an exact Pinus wallichiana. The final blue-pine silhouette remains an asset gap. For fir, use Vinish's balsam fir as a low-cost visual proxy while keeping exact Abies pindrow as an optional source to decimate—not a direct mobile asset.

The paid TurboSquid sapling and the 848k-polygon Abies pindrow should not be bought/imported blindly. The Vinish.Dev forest-scene pieces are useful candidates for composition / selected dressing, not a replacement for the individual tree LOD library. No assets have been purchased.

**Download / inspection status:** the asset catalogue pages and metadata have been reviewed, but direct GLB downloads have not yet been verified in the game runtime. A catalogue listing or file hash alone is not visual approval.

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


### K. Additional CC0 fallback models — expanded catalogue review

These were found in a second pass of the catalogue search. They provide more options, but none has been downloaded into the project or visually approved in the game.

#### Mint Norway Spruce
Source: https://mint.gg/free-3d-models/norway-spruce-tree

- CC0 1.0; 19,450 triangles; 3.5 MB GLB; one mesh and one material with three embedded textures.
- Listing describes drooping green sprays and a slender trunk, but also labels the asset stylized. Delivered GLB dimensions are 1.12 × 1.89 × 1.12 m, so it must be scaled uniformly to mature-tree size.
- Candidate for a visual comparison against Tevy and Vinish Norway spruce, not a final Himalayan species match.
- No supplied LOD set on the listing. The wider collection or browser polygon reducer may help create a lower LOD, but exported output must be validated.

#### Mint Fir Tree
Source: https://mint.gg/free-3d-models/fir-tree

- CC0 1.0; 19,754 triangles; 3.3 MB GLB; one mesh, one material and three embedded textures.
- The page describes stacked foliage tiers with small spiky clumps and a slightly stylized appearance.
- The listing also advertises 496- and 1,178-triangle low-poly versions. These could form distance variants after checking that all versions preserve the same silhouette and materials.
- Candidate as a fir silhouette proxy only; not Abies pindrow and not approved for close-up until trunk and branch detail are checked.

#### Mint Scots Pine
Source: https://mint.gg/free-3d-models/scots-pine-tree

- CC0 1.0; 19,436 triangles; 2.2 MB GLB; one mesh, one material and three embedded textures.
- Described as a tall bare trunk with rounded, puffy foliage clumps in two tiers.
- Not a good close-up match for Pinus wallichiana because the foliage is not needle-detailed and the crown is stylized. Keep only as a distant silhouette comparison unless visual review disproves this concern.

#### Mint Pine Tree
Source: https://mint.gg/free-3d-models/pine-tree

- CC0 1.0; 19,446 triangles; 2.8 MB GLB; one mesh, one material and three embedded textures.
- Described as eight stacked tiers with rough tufted edges; the listing also offers 500- and 1,200-triangle low-poly versions.
- This gives a possible low-cost silhouette LOD pair, but the tiered foliage is a stylized proxy, not a verified Himalayan blue pine. Do not use as a hero tree without close visual inspection.

#### Innerscene Mature Norway Spruce
Source: https://www.innerscene.com/tools/library/3d-parts/mature-norway-spruce-tree-48c2566f

- CC0 public domain; GLB 2.0 MB; nominal mature height 16 m; dimensions 9.058 × 8.956 × 16.000 m.
- The catalogue does not publish triangle or material counts, so those must be measured from the downloaded GLB.
- Worth comparing as a correctly scaled mature-tree alternative to the 1.89 m-tall Mint GLB variants. It remains a Norway spruce proxy, not Picea smithiana.

#### Innerscene Conifer detail pair
Sources:
- Light sprays: https://www.innerscene.com/tools/library/3d-parts/conifer-light-sprays-1014156d
- Detailed needles: https://www.innerscene.com/tools/library/3d-parts/conifer-detailed-needles-ca8e7cef

- Both are CC0 GLBs and are nominally 8 m tall with 13 branch whorls.
- Light-spray variant: 505 KB, faceted sprays, no individual needle meshes.
- Detailed-needle variant: 7.6 MB and 21,840 needle meshes.
- Strong candidate pair for testing a near/mid LOD switch because the catalogue describes the same conifer silhouette at different foliage detail levels. The runtime cost of 21,840 needle meshes may be too high if the detailed asset is not merged/instanced efficiently; inspect the actual GLB hierarchy before use.
- Botanical species is not specified, so these are general conifer proxies.

#### Spritefy Spruce
Source: https://spritefy.com/free-assets/spruce-tree

- CC0; 14,248 triangles; 904 KB GLB; 2K PBR texture maps; nominal 7.8 m tall.
- Candidate compact spruce for a quick loading/material test. It has no listed LOD chain and its catalogue preview must be checked for realistic branch structure before any close placement.

**Updated testing priority:** compare the Innerscene mature spruce, Innerscene light/detailed conifer pair, Mint Norway spruce and Mint Fir against the Tevy/Vinish candidates. Use tree-specific references and actual GLB geometry/material inspection to choose; catalogue tags such as “realistic” are not approval evidence.

**Download limitation observed during this preparation pass:** direct binary fetches from the Tevy and Vinish model hosts failed from the current build workspace because external host name resolution was unavailable. This does not establish that the sites or files are down for end users. No GLB binary has therefore been imported or validated from this pass.
