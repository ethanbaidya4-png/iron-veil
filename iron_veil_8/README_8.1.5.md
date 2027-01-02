# IRON VEIL 8.1.5 — Stabilisation

## Purpose

Stabilise the integrated 8.1.4 game foundation before beginning the next character-animation milestone.

## Integrated development history

The following pull requests were integrated into `main` in dependency order using merge commits:

1. PR #1 — 8.1 campaign / Mission 01 foundation.
2. PR #2 — 8.1.1 cinematic mission environment.
3. PR #3 — 8.1.2 character and animation upgrade.
4. PR #4 — 8.1.3 character completion and local rigged GLB assets.
5. PR #5 — 8.1.4 desktop controls and world realism.

The 8.1.4 branch validation passed before integration. Integration does not by itself constitute a full manual playthrough.

## Stabilisation work in this branch

- Replace stale 5.0 documentation with current project instructions and honest feature-status notes.
- Update package/server version metadata to 8.1.5.
- Add a visible Rook dog-tag collectible that appears after the loss sequence, disappears when collected, and resets on mission replay.
- Extend the Chromium test from the insertion/initial-ambush slice through the Mission 01 story-state sequence and final debrief.
- Add a human QA checklist covering gameplay, animation, environment, audio, mobile controls and device performance.
- Keep the known visual and production limitations explicit.

## Character and insertion stabilisation

- Rook and Elena are normalised to measured in-game model heights of 1.48 m and 1.44 m respectively. The Chromium run confirms both local GLB assets load at those heights; a normal gameplay visual comparison is still required before sign-off.
- The helicopter now lands at the forward-right insertion zone `(5.5, 1.2, 12.5)`, remains present after the arrival cutscene, and shares its location with the extraction interaction.
- Squad rifles are parented in each GLB asset's local space. The right hand anchors the pistol grip; a two-bone left-arm IK chain brings the support hand to the foregrip. The smoke test now requires `weaponGripMode: two-hand-ik` and a support error below 0.22 m for both operators.
- Squad animation transitions use a 0.28-second cross-fade. When a dedicated run clip is absent, the walk fallback runs at 1.16x speed.
- The Chromium smoke test captures an insertion-review screenshot and asserts the helicopter landing coordinates, character heights and two-hand foregrip state.

These are automated and implementation checks, not human visual approval. Rifle alignment, shoulder/elbow silhouette, helicopter framing and natural follow movement remain on the manual QA checklist.

## Automated validation scope

The browser test checks:
- Server health/version and browser startup.
- Helicopter insertion handoff and persistent landed-helicopter visibility.
- Opening dialogue and local Rook/Elena model loading.
- Squad model bounds and weapon attachment transform bounds.
- RMB aim hold/release and LMB continuous fire while moving.
- Objective progression from the communications installation through power restoration, record recovery, ambush, Rook's loss, dog-tag recovery, extraction and the debrief.
- The actual E-key input and on-screen interaction prompts for objective interactions.
- Dog-tag pickup visibility, collection and hide state.
- Squad support fire, hostile elimination state and browser console/page errors.

The test-only helpers are enabled only when the page is opened with `?smoke=1`. They place the player at objective zones, but objective interaction itself uses the real E-key event and checks that the prompt is visible. The hostile encounter is still force-completed by a test helper after squad support fire is observed; this does not validate natural player aiming, shooting, hits or clearing the encounter.

## Manual validation status

**Pending.** The manual checklist is in [`docs/MISSION_01_MANUAL_QA.md`](docs/MISSION_01_MANUAL_QA.md). It must be completed in a normal browser session. Mobile touch and Android performance must be checked on physical devices and cannot be inferred from Chromium CI.

## Exit criteria

- Automated validation passes on this branch.
- A human can complete Mission 01 in a normal browser without blockers.
- The insertion, objective transitions, Rook sequence, dog-tag objective, extraction and debrief work during natural play.
- No critical console errors, broken asset requests or game-stopping regressions remain.
- Manual visual review records the remaining rifle-grip, character-animation and environment-art issues rather than marking them complete.

This milestone does not finish the five-mission campaign or establish commercial/Android release readiness.
