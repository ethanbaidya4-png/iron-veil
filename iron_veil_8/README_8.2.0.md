# IRON VEIL 8.2 — Realistic Environment & Weapon Upgrade

**Status:** In progress — asset-driven architecture, terrain and vegetation pass; visual approval pending.

## Direction

Raise the visual quality of Mission 01 without changing its campaign flow, combat rules, operator rigs, or insertion sequence. Keep the browser build practical for desktop and Android devices.

## Implemented in the first pass

- Added generated tangent-space normal maps and roughness maps for valley terrain and fallback surfaces.
- Added local photographic CC0 PBR materials for weathered cast concrete (2K), painted industrial steel (1K) and asphalt (1K), each with base-colour, OpenGL normal and roughness maps.
- Added the Kloofendal Overcast 1K HDRI, converted through Three.js PMREMGenerator for image-based lighting and material reflections while preserving the separate storm sky.
- Matched each detail map's tiling to its colour texture so the material layers stay aligned.
- Added a first VX-9 rifle construction-detail pass: upper receiver, side controls, top rail teeth, recessed handguard vents, barrel collars, magazine witness window and reinforcement ribs, trigger guard, and grip panels.
- Exposed QA snapshots for core materials, environment instance budgets, VX-9 finishes, and renderer diagnostics.
- Replaced the detached ridge-blob backdrop with one connected 320 m × 320 m mountain height field (193 × 193 vertices), rising continuously from the central valley through varied gentle lower slopes and steeper faces into ten broad upper massifs.
- Repositioned the photographic cliff buttresses outside the playable valley and embedded them into the continuous slope so they read as exposed bedrock rather than loose boulders.
- Added two locally vendored 2K photographic CC0 PBR texture sets from Poly Haven: Dark Rock across the continuous mountain landform and Rock Boulder Dry for embedded cliff faces. Both load locally without runtime CDN dependencies; generated maps remain the fallback before vendoring.
- Added automated slope-profile checks for lower and upper elevations, one connected landscape mesh, zero detached ridge meshes and the embedded cliff outcrop geometry.
- Balanced the campaign's hemisphere, directional and cool fill lighting instead of reducing them to near-black levels; softened fog so local material response stays visible. Existing floodlights now illuminate a larger area through the rain.
- Refined relay/generator shells and station modules with small rounded edges so bevel highlights catch the HDR and key light.
- Added a clear-coated puddle material with moving water normals and six lightweight expanding rain-impact rings.
- Added pinned, locally vendored CC0 GLB environment assets at mobile LOD: a raised industrial control room, steel warehouse/workshop, military guard tower, electrical substation, twin scree-slope fans, juniper shrubs and wild-grass clumps. The game loads only local files at runtime; no player-side CDN request is required.
- Replaced the blockout communications and generator shells plus maintenance-workshop shell with modeled assets; replaced the bare antenna mast with a military guard tower; replaced the placeholder switchgear cluster with a detailed substation model.
- Replaced detached pale sphere outcrops with two scree-fan meshes seated against the continuous mountain surface; replaced four-triangle shrub stand-ins with proper shrub and grass meshes.
- Reworked puddles as dark, opaque, irregular water surfaces with clearcoat, HDR environment reflections, moving normal maps and rain-impact rings. This remains environment-map reflection, not planar scene reflection or physical refraction.
- Added name-based skin and fabric response tuning to the rigged operators where source material names identify those surfaces, with runtime diagnostics exposing matched material properties.
- Increased visual-review shadow map resolution and added normal-bias/radius tuning while preserving the lower Android shadow-map budget.
- Expanded the two-block relay yard into a defined high-altitude military communications and power station: maintenance workshop, crew support block, secure equipment store, gatehouse, open motor-pool canopy, elevated water cistern, bunded twin diesel tanks, transformer/switchgear yard, named restricted-access entrance, welded-wire perimeter infill and a terrain-conforming service road. Added collision footprints only for enclosed structures; the central mission corridor and canopy bay remain navigable.
- Added 256px procedural brushed-metal, molded-polymer and rubber PBR finishes to the first-person VX-9 and its selectable attachments.
- Added vertex-colour biome transitions for damp valley channels and exposed mineral shoulders without increasing terrain mesh density.
- Added multi-tone instanced gravel and 64-instance alpine scrub, keeping the scatter in one draw call per material.
- Replaced five separate puddle meshes with one eight-instance reflective water batch positioned on the terrain surface.
- Added a 15-part instanced communications-hut facade trim batch for window guards, door jambs and corner protection.
- Squad framing correction: kept the established 18 m forward follow formation with 3.4 m lateral spacing and uniformly reduced the rendered operator models to 0.64 scale, preserving their proportions and compact first-person screen presence. The gallery now captures them from Alex's actual first-person eye-height view, rather than an artificially close portrait camera.
- Extended the VX-9 detail pass with ejection-port components, charging controls, bolt catch, magazine release, buffer tube, sling loops, gas tube and muzzle-brake ports.
- Extended browser regression tests to validate material maps, geometry/instance budgets, zero added dynamic detail lights, and visual rendering in a phone-sized Chromium session.
- Added an automated 15-image visual-review gallery covering the valley overview, communications buildings, workshop, gatehouse, motor pool, fuel/transformer yard, rocky approach, wet ground/vegetation, helicopter zone, squad formation and first-person VX-9. The CI artifact includes a local `index.html` gallery so reviewers can browse stills without launching the game.

## Verification still required

- The latest station expansion exposed a fourth-hostile line-of-fire regression; its entry position is moved to the open service gate and the full campaign smoke test is rerunning.
- Browser regression now waits for photographic concrete/painted-metal/asphalt maps and HDR PMREM lighting, and checks animated puddle normals/ripples as well as campaign objectives, squad rigging and phone controls.
- Actual-phone rendering still needs a device review; browser emulation does not replace GPU, memory, thermal and frame-time measurements.
- Review the continuous mountain slopes, modeled relay/workshop/generator/substation assets, scree integration, genuine vegetation, opaque wet-surface response, operator skin/fabric response and rain ripples in the refreshed gameplay gallery before resuming the VX-9 visual review.
- The mountain surface uses a continuous custom height field with photographic CC0 PBR materials. Selected high-impact structures, scree fans and vegetation now use locally bundled CC0 GLB assets at optimized LODs. The station also uses photo-based concrete, painted-metal and asphalt PBR maps plus a PMREM HDRI, bevel highlights and rain-responsive water. These improvements do not make every structure scanned or fully photorealistic; further surface, lighting and device review remains necessary.
- Ground surfaces, vegetation, buildings, water, lighting and the VX-9's overall weapon model still need their own visual review and upgrade passes. Actual Android GPU, memory, thermal and frame-time testing remains outstanding.

## Preservation rules

- Keep 8.1.6 combat and character proportion fixes in the branch history.
- Do not merge this stacked PR until the campaign and new visuals have been reviewed.
- Do not replace the existing campaign environment or story beats as part of this visual milestone.


### GLB decoder setup (8.2 validation)

Environment architecture, vegetation, scree and squad GLBs use KTX2/Basis texture payloads and EXT_meshopt_compression. Both environment and character GLTFLoaders are configured with the Three.js r160 KTX2Loader (Basis transcoder path pinned to r160 and renderer capability detection) and MeshoptDecoder before loading. Browser smoke validation rejects procedural squad fallback and requires locally vendored rigged character assets.
