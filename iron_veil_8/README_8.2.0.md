# IRON VEIL 8.2 — Realistic Environment & Weapon Upgrade

**Status:** In progress — first visual foundation pass.

## Direction

Raise the visual quality of Mission 01 without changing its campaign flow, combat rules, operator rigs, or insertion sequence. Keep the browser build practical for desktop and Android devices.

## Implemented in the first pass

- Added generated tangent-space normal maps and roughness maps for the valley terrain, rock, concrete, and metal surfaces.
- Matched each detail map's tiling to its colour texture so the material layers stay aligned.
- Added a first VX-9 rifle construction-detail pass: upper receiver, side controls, top rail teeth, recessed handguard vents, barrel collars, magazine witness window and reinforcement ribs, trigger guard, and grip panels.
- Exposed a small QA snapshot for the six core environment materials and physical VX-9 detail parts.
- Extended the browser smoke test to require colour, normal, and roughness maps on all six core material entries and at least 40 added weapon-detail parts.

## Verification still required

- Run the full syntax and browser smoke pipelines on this branch.
- Compare desktop and phone rendering; generated maps are deliberately kept lightweight, but actual-device GPU and memory performance still needs checking.
- Review the weapon silhouette and scale in first-person view.
- This pass is a procedural material foundation. It does **not** yet include photogrammetry/scanned terrain assets, a new photorealistic weapon model, or a fully rebuilt environment. Those remain follow-up work after the first pass is reviewed.

## Preservation rules

- Keep 8.1.6 combat and character proportion fixes in the branch history.
- Do not merge this stacked PR until the campaign and new visuals have been reviewed.
- Do not replace the existing campaign environment or story beats as part of this visual milestone.
