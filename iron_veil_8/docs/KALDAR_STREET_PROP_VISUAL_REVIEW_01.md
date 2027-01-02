# Kaldar Street Prop Kit — Visual Review 01

**Review source:** GitHub Actions run [#612](https://github.com/ethanbaidya4-png/iron-veil/actions/runs/53280749782), PR #14, branch `feature/kaldar-prop-review-framing`.

**Scope:** First visual inspection of the eight imported Poly Haven CC0 glTF props using the individual close-up captures and the gallery's measured dimensions / mesh statistics. This is a review record, not a gameplay integration or final asset approval.

## Validation evidence

- All 8 imported models loaded.
- The gallery generated 8 individual close-up PNGs and verified selected model, inspector selection and camera focus.
- All 8 projected bounds were visible and centered. Measured height coverage ranged from 0.432 to 0.631 of the viewport.
- Browser errors: 0.
- Combined imported-model budget: 126,281 triangles, 22 meshes and 11 material slots.
- Whole review-scene renderer snapshot: 149 draw calls, 255,596 triangles, 74 geometries and 31 textures. This is a gallery-scene measurement, **not** a gameplay or Android benchmark.

## Per-asset visual review

| Asset | Displayed dimensions (m) | Meshes / triangles / materials | First-pass visual finding | Follow-up before approval |
|---|---:|---:|---|---|
| Concrete Road Barrier 02 | 2.800 × 1.989 × 0.791 | 1 / 23,822 / 1 | Strongest environmental read. Concrete surface already has convincing roughness, edge wear and staining; scale reads as a full road barrier. | Check the rear and end faces in the playable lighting. Avoid adding damage noise that would compete with the existing surface detail. |
| Portable Generator | 0.820 × 0.578 × 0.565 | 5 / 26,419 / 2 | Clear, recognizable silhouette with a protective frame, controls and weathered yellow casing. Scale is credible for a portable unit. | Review labels, vents and contact shadows in Kaldar lighting. High per-instance triangle count means it should be used sparingly or receive an LOD. |
| Utility Box 02 | 0.985 × 1.200 × 0.463 | 1 / 6,268 / 1 | Good street-utility scale. Green painted cabinet, grime and warning labels read clearly in the close-up. | Check rear/side detail and ground contact. Consider modest hinge/lock/fastener detail only if absent on the model. |
| Metal Trash Can | 0.860 × 0.422 × 0.259 | 8 / 13,960 / 3 | Rusted twin-can set has readable lids and handles, but the combined 0.422 m height is low for a public street bin. | Treat as small market/work-area bins, or revisit scale / choose a taller municipal bin. Do not place as a full-size roadside waste bin at the current dimensions. |
| Plastic Crate 01 | 0.336 × 0.298 × 0.460 | 1 / 18,320 / 1 | Red ventilated market crate has a strong silhouette and readable open lattice. | Triangle count is high for a small repeatable prop. Add restrained scuffs/dirt or use a lower-detail variant before repeated placement. |
| Wooden Crate 01 | 0.780 × 0.330 × 0.387 | 3 / 6,576 / 1 | Looks more like a closed wooden storage chest than an open produce crate; wood grain and hardware are visible. | Decide whether it belongs in a storage/loading context. Add edge wear only if it remains too clean in the actual market scene; consider relabelling its role rather than forcing it into an open-crate use. |
| Wicker Basket 01 | 0.480 × 0.147 × 0.370 | 1 / 22,276 / 1 | Attractive woven detail, but it is a very shallow basket/tray rather than a deep carry basket. | 22k triangles is expensive for a 0.147 m-high prop. Review a simplified LOD and test it with market produce so its function is immediately legible. |
| Round Wooden Table 01 | 1.120 × 0.804 × 1.120 | 2 / 8,640 / 1 | Plausible café/market table proportions and a clean readable silhouette. The top currently looks comparatively smooth and pristine. | Increase surface roughness / add restrained edge wear and check leg contact shadows. Good candidate for a small number of market placements. |

## Provisional integration order

These are **candidates for a controlled in-game placement test**, not approved final assets:

1. Barrier, utility cabinet and generator — first environment/utility test group.
2. Round table and wooden crate — limited Old Market placement test.
3. Plastic crate and wicker basket — only after repeated-instance / mobile LOD review.
4. Metal trash can — hold for scale decision or replacement with a taller street-bin asset.

## Approval gates — all still pending

| Gate | Status |
|---|---|
| Visual approval in isolated close-up | Pending final human review |
| Damage-detail approval | Pending |
| Android/device performance approval | Pending |
| In-game placement, collision and cover review | Not started |
| Final integration approval | Not approved |

Passing the gallery test proves asset loading, inspection and framing. It does not prove gameplay suitability, collision safety, visual approval or mobile performance. The next implementation phase should place only selected candidates in an isolated Level 0 integration test, with explicit collision / cover / traversal checks and a separate representative Android-device benchmark.
