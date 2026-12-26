# IRON VEIL 8.2 — Realistic Environment & Weapon Upgrade

**Status:** In progress — mountain-ridge and rock-wall replacement pass.

## Direction

Raise the visual quality of Mission 01 without changing its campaign flow, combat rules, operator rigs, or insertion sequence. Keep the browser build practical for desktop and Android devices.

## Implemented in the first pass

- Added generated tangent-space normal maps and roughness maps for the valley terrain, rock, concrete, and metal surfaces.
- Matched each detail map's tiling to its colour texture so the material layers stay aligned.
- Added a first VX-9 rifle construction-detail pass: upper receiver, side controls, top rail teeth, recessed handguard vents, barrel collars, magazine witness window and reinforcement ribs, trigger guard, and grip panels.
- Exposed QA snapshots for core materials, environment instance budgets, VX-9 finishes, and renderer diagnostics.
- Replaced the low-segment cone mountain silhouettes with irregular multi-crest ridge height-fields (80 × 44 grid per ridge), including five lower overlapping spurs and denser natural outcrop geometry.
- Added a locally vendored 2K photographic PBR rock set from Poly Haven's Dark Rock asset: albedo, OpenGL normal, roughness and displacement maps. Local files are loaded without a runtime CDN dependency; the generated material maps remain the fallback until the vendor step has completed.
- Added automated checks for the four local photo-based maps, ridge vertex budget and outcrop triangle budget.
- Added instanced gravel and sparse alpine scrub, plus communications-compound roof ribs, vents and conduit. These additions add no new dynamic detail lights and do not create collision bodies.
- Added 128px procedural brushed-metal, molded-polymer and rubber PBR finishes to the first-person VX-9 and its selectable attachments.
- Added vertex-colour biome transitions for damp valley channels and exposed mineral shoulders without increasing terrain mesh density.
- Added multi-tone instanced gravel and 64-instance alpine scrub, keeping the scatter in one draw call per material.
- Replaced five separate puddle meshes with one eight-instance reflective water batch positioned on the terrain surface.
- Added a 15-part instanced communications-hut facade trim batch for window guards, door jambs and corner protection.
- Squad framing correction: retained the operators' normalised body-height targets (Rook 1.38 m, Elena 1.34 m) and moved the gameplay follow formation to 14 m forward with 3 m lateral spacing. The gallery now captures them from Alex's actual first-person eye-height view, rather than an artificially close portrait camera.
- Extended the VX-9 detail pass with ejection-port components, charging controls, bolt catch, magazine release, buffer tube, sling loops, gas tube and muzzle-brake ports.
- Extended browser regression tests to validate material maps, geometry/instance budgets, zero added dynamic detail lights, and visual rendering in a phone-sized Chromium session.
- Added an automated 9-image visual-review gallery covering the valley overview, both communications buildings, rocky approach, wet ground/vegetation, helicopter zone, squad formation and first-person VX-9. The CI artifact includes a local `index.html` gallery so reviewers can browse stills without launching the game.

## Verification still required

- The first 8.2 pipeline and the expanded valley/weapon material-budget regression passed. The follow-up art pass adds explicit assertions for terrain vertex colours, 64-instance vegetation limits, batched facade/puddle geometry and the expanded rifle detail count. Phone-sized Chromium continues to exercise joystick, touch-look and touch-fire handlers.
- Actual-phone rendering still needs a device review; browser emulation does not replace GPU, memory, thermal and frame-time measurements.
- Review the weapon silhouette and scale in first-person view.
- The mountain surface now uses a photographic CC0 PBR source, but the ridge silhouettes are custom real-time geometry, not scanned rock meshes. This is a targeted realism upgrade, not a claim that the entire environment is photorealistic.
- Ground surfaces, vegetation, buildings, water, lighting and the VX-9's overall weapon model still need their own visual review and upgrade passes. Actual Android GPU, memory, thermal and frame-time testing remains outstanding.

## Preservation rules

- Keep 8.1.6 combat and character proportion fixes in the branch history.
- Do not merge this stacked PR until the campaign and new visuals have been reviewed.
- Do not replace the existing campaign environment or story beats as part of this visual milestone.
