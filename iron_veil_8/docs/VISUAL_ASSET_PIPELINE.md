# IRON VEIL — Visual Asset Pipeline

## Runtime baseline

- Runtime: Three.js **0.160.0**, pinned in `package.json`.
- Main game and Kaldar blockout viewer resolve the runtime from local `node_modules` through import maps.
- Upgrade Three.js only on a dedicated branch, with the game, city viewer, character loading and browser regression tests run together.

## Source-to-game workflow

1. Find or create the asset in Blender or a source with an explicit reusable license.
2. Record its creator, exact source URL, license, local path and required attribution in `assets/ASSET_MANIFEST.json`.
3. Keep the original license/credit notice alongside the asset where required.
4. Export 3D content as glTF/GLB with applied transforms, sensible object names and a deliberate level of detail.
5. Validate the exported model in a viewer and in the actual game scene before replacing a greybox object.
6. Add a repeatable load/scene regression before scaling the asset across the map.

## Environment art rules

- Use shared PBR material definitions for related surfaces; avoid one-off material values on every prop.
- Keep collision meshes simpler than render meshes.
- Reuse repeated environment pieces with instancing where their transforms and materials are compatible.
- Reserve dynamic shadows and expensive effects for visible gameplay value; bake or precompute static lighting where appropriate.
- Keep texture resolution and geometry budgets explicit for desktop and mobile tiers.
- Do not claim mobile performance from desktop or headless-browser results.

## Asset provenance gate

Every imported model, texture, audio file, animation, font, HDRI or decal must have a manifest entry before merge. CC BY assets must retain attribution. Unknown or incompatible terms are a stop condition, not a documentation task to defer.
