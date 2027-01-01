# IRON VEIL — Visual Asset Pipeline

## Runtime baseline

- Runtime: Three.js **0.160.0**, pinned in `package.json`.
- Main game, Kaldar blockout viewer and visual-quality lab resolve the runtime from local `node_modules` through import maps.
- - Upgrade Three.js only on a dedicated branch, with the game, city viewer, character loading and browser regression tests run together.

## First approved surface sources

The visual-quality lab retrieves individual 1K JPG maps directly from Poly Haven during `npm run assets:vendor`:

| Asset | Maps | Use |
|---|---|---|
| Asphalt 01 | Color, NormalGL, Roughness | Market roadway |
| Concrete | Color, NormalGL, Roughness | Market facades, ground and concrete details |

Both official asset pages specify CC0. The individual 1K map files are downloaded directly and validated as JPEGs before being saved to `assets/surfaces/`. The binary textures are reproducible vendor outputs, not committed into the repository. See the manifest for exact source pages and local paths.

## First authored environment prop

The visual-quality lab also tests Poly Haven's **Street Lamp 01** (Josh Dean, CC0-1.0) as a separate human-made environment prop. The vendor reads the official Poly Haven file API with an identifying User-Agent, downloads the 1K glTF and its listed buffer/texture dependencies, preserves relative paths and validates the glTF 2.0 document before saving it under `assets/environment/street_lamp_01/`.

The lamp is approximately 3.87 m tall and about 31k triangles. Poly Haven's live API terms require a unique project User-Agent and visible attribution in the product UI; the visual lab provides both. This is an API-service condition in addition to the CC0 licence of the asset. It is for visual inspection only at this stage: gameplay collision, light-emission logic, electrical connections and navigation are not inferred from the render asset.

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

Every imported model, texture, audio file, animation, font, HDRI or decal must have a manifest entry before merge. CC BY assets must retain attribution; CC0 assets still retain source and license records. Unknown or incompatible terms are a stop condition, not a documentation task to defer.
