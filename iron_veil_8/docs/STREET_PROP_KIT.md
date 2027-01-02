# Kaldar Street Prop Kit — Review 01

## Goal

Build a reusable, measured street-prop collection for Kaldar before moving imported assets into the playable city. This first review is intentionally isolated from Mission 01, the Level 0 collision map and the visual-quality street test.

## Included imported assets

All eight imported models below are sourced from Poly Haven and identified as CC0-1.0 on their source pages. The vendor retrieves each model's 1K glTF file and every file referenced by that glTF through the official Poly Haven files API.

| Category | Model | Creator | Source |
|---|---|---|---|
| Traffic control | Concrete Road Barrier 02 | Amal Kumar | https://polyhaven.com/a/concrete_road_barrier_02 |
| Backup power | Portable Generator | James Ray Cock | https://polyhaven.com/a/portable_generator |
| Municipal electrical | Utility Box 02 | James Ray Cock | https://polyhaven.com/a/utility_box_02 |
| Street furniture | Metal Trash Can | GurJas Studios | https://polyhaven.com/a/metal_trash_can |
| Market storage | Plastic Crate 01 | PierreB3D | https://polyhaven.com/a/plastic_crate_01 |
| Market storage | Wooden Crate 01 | James Ray Cock | https://polyhaven.com/a/wooden_crate_01 |
| Market display | Wicker Basket 01 | Kuutti Siitonen | https://polyhaven.com/a/wicker_basket_01 |
| Market furniture | Round Wooden Table 01 | Ulan Cabanilla | https://polyhaven.com/a/round_wooden_table_01 |

The review stage also contains two authored procedural groups:

- **Bollard set:** concrete, painted-steel and slim galvanized variants.
- **Market stall frame:** timber legs, slatted counter, support frame and striped canopy.

The imported model records, source pages, authors, licence and review status are in `assets/ASSET_MANIFEST.json`.

## Restore and inspect

From `iron_veil_8/`:

```bash
npm install
npm run assets:vendor
npm start
```

Open `http://localhost:8787/street-prop-lab.html`. Drag to orbit and scroll to zoom. The filter controls group barriers, utilities, market props and street furniture.

Run the browser regression:

```bash
npx playwright install chromium
npm run test:props
```

The gallery supports click/keyboard focus for each catalogue entry. Its individual inspection panel reports displayed dimensions, mesh count, triangle count and material count. After each GLTF is attached to its positioned review slot, the complete scene hierarchy is updated before its world-space bounds are measured. Selecting a prop frames that refreshed model bound, centres the camera on its world-space centre and resizes the review plinth to the measured footprint. The smoke test visits all eight imported assets and checks that the world-space model centre follows its actual slot, projects to the centre of the viewport, has a centred visible bounds envelope and occupies a useful share of the frame. It verifies the inspector metrics and live renderer counters, then saves an overview and one dedicated close-up per imported prop under `artifacts/kaldar-street-prop-*.png`.

These measurements are review evidence, not automatic visual approval. Material quality, damage-detail suitability and device performance remain explicitly pending until reviewed.

## Approval gate before gameplay use

This is an asset review, not a gameplay integration. Before placement in playable Kaldar:

1. Review silhouette, material response, damage/weathering and dimensions from player eye height.
2. Measure loaded bytes, texture sizes, material count, meshes and draw calls on representative low-end Android hardware.
3. Create gameplay collision, cover volumes, navigation and any interaction logic independently from the decorative GLTF.
4. Approve a consistent family of variants and scale rules for the district.
5. Only then place reviewed copies into the live Level 0 map and extend regression tests for placement and traversal.

The source model's visual mesh must never be treated as authoritative gameplay cover or collision by itself.

## Not included yet

No bollards, bins, crates, barriers, generator, utility boxes or market stall from this kit have been placed in the live Kaldar map. Interiors, rooftops and upper-level connections remain separate later environment milestones. Real-device performance and human visual approval are still outstanding.
