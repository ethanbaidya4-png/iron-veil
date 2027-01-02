# OPERATION ASCENSION — Mission 02: THE DEAD FREQUENCY

**Status:** playable implementation in review; automated campaign validation pending  
**Campaign position:** Chapter 02, after Mission 01 — FIRST CONTACT  
**Playable environment:** Kaldar City Level 0  
**Player squad:** Alex Mercer and Elena  
**Rook:** missing after the Mission 01 sacrifice; not deployed as a companion in this chapter

## Story premise

The official report declares Rook lost and closes the search before the team has even returned. Alex refuses to accept the report. Elena recovers a second burst from the damaged transmission in Mission 01: an old receiver inside Kaldar is repeating the same signal.

Alex and Elena enter the Old Market to trace the source. A concealed receiver leads them to a municipal archive uplink. The archive packet contains the team's insertion route, transmitted from a command relay before the operation launched. After an assault on the uplink, a live signal answers with Rook's private field code.

The evidence points to an insider, but the final burst is not proof that Rook is safe. It is enough to keep the search alive.

## Playable objective sequence

1. **Reach the Old Market safehouse.** Alex and Elena enter Kaldar from the south edge and move to the market receiver.
2. **Access the hidden receiver.** Interact with the physical receiver bench. The signal identifies the Municipal archive as the original uplink.
3. **Clear the Market ambush.** Four hostiles attack around the Old Market. The player must defeat the wave before the team can advance.
4. **Reach the Municipal archive.** Elena identifies a live emergency-network connection.
5. **Decrypt the archive uplink.** Interact with the archive console to reconstruct the original packet.
6. **Defend the uplink.** A second four-hostile assault attempts to stop the transfer.
7. **Return to south extraction.** Alex and Elena leave with proof of the route leak and the Rook field-code response.

## Environment and gameplay integration

The mission uses the existing playable Kaldar Level 0 environment rather than a detached mission gallery. Mission-specific set pieces are created by `campaign-mission-02.js`:

- Market hidden receiver workbench, receiver case, antenna, status screen and cable reel.
- Municipal archive decryption console, battery packs, uplink mast and indicator lights.
- A nearby relay crate and portable antenna tripod.

The set-piece meshes are attached to the live Kaldar environment. Gameplay collision rectangles and hitscan solid meshes are registered separately from decoration and are removed with the Kaldar environment. Elena is deployed as the only friendly companion in this chapter; Rook is not silently respawned.

## Campaign progression

Mission 01 remains the entry chapter. A successful Mission 01 debrief unlocks Mission 02. The unlock and completed-chapter markers are stored locally in the browser using localStorage; this is not cloud save or cross-device progression. The Mission 01 debrief's next-chapter action starts THE DEAD FREQUENCY directly. Mission 02's debrief supports retry/replay.

This implementation does not yet add checkpoint saving, a mission-select screen for replaying every chapter, or online campaign co-op.

## Kaldar building-scale playtest adjustment

The first Mission 02 human playthrough reported that the surrounding buildings felt too wide and too far from the street-level action. The current review pass responds by:

- Reducing enclosed building frontage widths to a maximum of 30 m (roughly 22–25% narrower than the previous largest shells).
- Reducing building depths by approximately 20–22% and lowering the oversized shells to a more modest Level 0 profile.
- Pulling selected façades closer to their street-side frontages while preserving the 300 m city boundary, road widths, objective coordinates and mission route.
- Keeping the same 18 building entries, 14 street segments, 90 ground props, and the existing objective/prop spacing.
- Revalidating every building against districts, roads, sidewalks, objectives and ground props before upload; the revised layout has no footprint overlaps.

This is a first scale/layout correction for another human review, not a final art sign-off.

## Automated acceptance checks

The campaign browser smoke test is intended to verify:

- Mission 01 still completes its insertion, objectives, ambush, dog-tag collection and extraction flow.
- Mission 01 completion unlocks Mission 02 and routes the debrief action into Kaldar.
- Mission 02 creates both interactable set pieces with independent collision and hitscan proxies.
- The player and Elena reach the Old Market using Kaldar navigation and collision.
- The player clears both four-hostile encounters using the live player-fire handler.
- The player reaches and interacts with the Market receiver, Municipal archive and south extraction.
- The second debrief preserves the route-leak revelation and Rook field-code cliffhanger.
- The campaign completion marker is written and no browser runtime errors occur.

Run:

```bash
npm run test:campaign
```

Passing CI does not replace a human playthrough. Manual review is still required for pacing, enemy difficulty, objective clarity, dialogue tone, Elena's formation/navigation, and the emotional impact of the final reveal. Android hardware performance and touch playthrough remain separate release checks.
