# IRON VEIL 8.2 — Himalayan Forest Prototype

**Branch:** `feature/8.2-himalayan-forest-prototype`  
**Status:** First playable forest integration prototype; visual and mobile approval still pending.

## Asset library

All current prototype assets are pinned Tevy v1 GLBs and released under CC0 1.0. The models include meshopt-compressed geometry and KTX2 textures; the mission's existing GLTFLoader is already configured with MeshoptDecoder and KTX2Loader.

| Game role | Source model | LOD0 | LOD1 | LOD2 | Licence / limits |
|---|---|---:|---:|---:|---|
| Mature spruce canopy | [Norway Spruce](https://tevy.dev/models/norway-spruce) | 41,432 tris | 14,282 | 2,520 | CC0 1.0; proxy for Picea smithiana, not the exact Himalayan species |
| Pine canopy | [Scots Pine](https://tevy.dev/models/scots-pine) | 46,910 tris | 11,450 | 1,942 | CC0 1.0; proxy for Pinus wallichiana, not the exact Himalayan blue pine |
| Understory / regeneration | [Young Norway Spruce](https://tevy.dev/models/young-spruce) | 7,259 tris | 1,650 | 532 | CC0 1.0; young-tree proxy |
| Fallen timber | [Fallen Spruce Log](https://tevy.dev/models/fallen-log) | — | — | 420 | CC0 1.0; LOD2 used for low-cost floor dressing |

The v1 GLB downloads are pinned and SHA-256 checked by `scripts/vendor-environment-assets.mjs`. The vendor step reports mesh count, material names, image count, and required extensions so corrupt or changed files fail early.

**Botanical accuracy caveat:** the first free prototype uses realistic conifer proxies to establish the forest rendering and streaming pipeline. It does not claim these are exact Himalayan species. The exact West Himalayan spruce candidate, Picea smithiana, is in a paid asset pack and has not been purchased. Do not make a purchase without explicit approval. Exact Pinus wallichiana and Abies pindrow assets remain an asset gap.

## First forest layout

- Eight deterministic, irregular tree clusters occupy the rising outer mountain shoulders, not the relay compound.
- Placement is seeded and slope-aware. Trees are rejected on excessive slopes, outside the mountain band, inside existing mission keep-outs, or in the central approach / combat lanes.
- Each cluster mixes mature spruce, pine and young spruce saplings with scale, yaw, slight lean and per-instance tint variation.
- Repeated geometry/material parts are batched with `THREE.InstancedMesh`. There is no per-tree scene graph or collision body.
- Each cluster uses a `THREE.LOD` group with initial camera-distance thresholds of 22 m and 58 m. These are first-pass values, not final mobile-approved thresholds.
- Fallen-log GLBs add a small number of ground-level details. Existing juniper, grass, gravel and scree dressing remains intact.
- Tree meshes do not cast dynamic shadows in this first mobile-oriented pass. The nearest LOD can receive existing scene shadows; no additional point lights are introduced.

## Review and acceptance

The browser smoke test waits for all ten forest GLBs to load and checks the tree count, cluster count, species availability, instanced batches, floor props and explicit LOD distances. The visual gallery adds:

1. Valley-wide forest depth.
2. Close view of a west-side forest edge.
3. Valley-to-slope vegetation transition.

A passing browser test proves assets load and the instancing/LOD structure exists. It does **not** prove photoreal quality or Android performance. Those require human inspection of the new captures and physical-device measurements of frame time, draw calls, memory and thermal behavior.

## Next tuning gates

1. Review tree silhouettes, alpha-cutout foliage, trunk/branch detail and scale at close and gameplay distances.
2. Compare the Norway spruce and Scots pine proxies against exact Himalayan references before deciding whether to acquire exact-species models.
3. Tune cluster density and LOD distances from actual screenshots and the target Android device.
4. Add wind deformation only after verifying the source `_WIND` vertex attributes and shader support; do not bend trunks with a generic whole-tree sway.
5. Add selective forest-floor roots, stumps, ferns and ground-cover variants only after the first scene passes.
6. Preserve the central mission route, helicopter landing area, objectives, patrol routes, combat sightlines and collision clearances.

This prototype is isolated on its own branch. It is not merged into PR #9, and it does not change the locked character-approval or Android-performance gates.
