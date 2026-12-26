# IRON VEIL 8.2 — Realistic Environment & Weapon Upgrade

**Status:** In progress — first visual foundation pass.

## Direction

Raise the visual quality of Mission 01 without changing its campaign flow, combat rules, operator rigs, or insertion sequence. Keep the browser build practical for desktop and Android devices.

## Implemented in the first pass

- Added generated tangent-space normal maps and roughness maps for the valley terrain, rock, concrete, and metal surfaces.
- Matched each detail map's tiling to its colour texture so the material layers stay aligned.
- Added a first VX-9 rifle construction-detail pass: upper receiver, side controls, top rail teeth, recessed handguard vents, barrel collars, magazine witness window and reinforcement ribs, trigger guard, and grip panels.
- Exposed QA snapshots for core materials, environment instance budgets, VX-9 finishes, and renderer diagnostics.
- Added weathered concrete runoff/chip detail, multi-frequency valley terrain relief, and irregular higher-segment distant ridgelines.
- Added instanced gravel and sparse alpine scrub, plus communications-compound roof ribs, vents and conduit. These additions add no new dynamic detail lights and do not create collision bodies.
- Added 128px procedural brushed-metal, molded-polymer and rubber PBR finishes to the first-person VX-9 and its selectable attachments.
- Extended browser regression tests to validate material maps, geometry/instance budgets, zero added dynamic detail lights, and visual rendering in a phone-sized Chromium session.

## Verification still required

- The first 8.2 pipeline and the expanded valley/weapon material-budget regression passed. Phone-sized Chromium continues to exercise joystick, touch-look and touch-fire handlers.
- Actual-phone rendering still needs a device review; browser emulation does not replace GPU, memory, thermal and frame-time measurements.
- Review the weapon silhouette and scale in first-person view.
- This pass is a procedural material foundation. It does **not** yet include photogrammetry/scanned terrain assets, a new photorealistic weapon model, or a fully rebuilt environment. Those remain follow-up work after the first pass is reviewed.

## Preservation rules

- Keep 8.1.6 combat and character proportion fixes in the branch history.
- Do not merge this stacked PR until the campaign and new visuals have been reviewed.
- Do not replace the existing campaign environment or story beats as part of this visual milestone.
