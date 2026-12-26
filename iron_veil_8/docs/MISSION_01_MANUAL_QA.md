# Mission 01 — FIRST CONTACT: Manual QA Checklist

**Build under test:** IRON VEIL 8.1.5 stabilisation branch  
**Test mode:** normal gameplay, not `?smoke=1`  
**Result values:** PASS / FAIL / NOT RUN / NOT APPLICABLE

> This checklist is intentionally uncompleted. Automated Chromium coverage does not count as a human visual or device test.

## 1. Setup and launch

| Check | Result | Notes |
|---|---|---|
| Install Node.js 18+ and run `npm install` | NOT RUN | |
| Run `npm run assets:vendor` and confirm both local GLB files validate | NOT RUN | |
| Run `npm start` and open `http://localhost:8787` | NOT RUN | |
| Confirm the main menu loads without a blank screen or console errors | NOT RUN | |
| Confirm the game can be restarted after a mission failure or debrief | NOT RUN | |

## 2. Mission flow — complete natural playthrough

| Check | Result | Notes |
|---|---|---|
| Deploy Mission 01 and see the helicopter insertion | NOT RUN | |
| Confirm rotor animation, landing and squad disembarkation | NOT RUN | |
| Complete all opening Rook/Elena/Alex dialogue | NOT RUN | |
| Reach the communications installation and receive the next objective | NOT RUN | |
| Interact with the signal-room power objective | NOT RUN | |
| Recover the damaged transmission record | NOT RUN | |
| Trigger and complete the hostile ambush | NOT RUN | |
| Confirm Rook's loss sequence triggers exactly once | NOT RUN | |
| Confirm Rook's dog tags visibly appear after the loss sequence | NOT RUN | |
| Interact with the visible dog tags and confirm they disappear after pickup | NOT RUN | |
| Confirm the mission cannot advance to extraction without collecting the tags | NOT RUN | | |
| Reach and activate extraction | NOT RUN | |
| Confirm the Mission 01 debrief appears with the expected story outcome | NOT RUN | |
| Replay FIRST CONTACT and confirm a clean mission reset | NOT RUN | |

## 3. Desktop controls and combat

| Check | Result | Notes |
|---|---|---|
| WASD movement and mouse look | NOT RUN | |
| Hold LMB for continuous fire; release to stop | NOT RUN | |
| Hold RMB to aim; release to return to hip-fire | NOT RUN | |
| Move and fire simultaneously | NOT RUN | |
| Reload, switch weapon, grenade and inspect | NOT RUN | |
| Sprint, crouch and slide | NOT RUN | |
| Interact with mission objects using E | NOT RUN | |
| Pause/resume and pointer-lock handoff | NOT RUN | |
| Confirm focus loss/pointer-lock loss does not leave fire or ADS stuck | NOT RUN | |

## 4. Squad, character and animation review

| Check | Result | Notes |
|---|---|---|
| Rook and Elena appear correctly scaled relative to Alex and do not dominate first-person framing | NOT RUN | |
| Both characters load their local GLB assets (not remote fallback) | NOT RUN | |
| Idle, walk and run transitions do not visibly snap | NOT RUN | |
| Squad follow distance and formation do not obstruct the player | NOT RUN | |
| Squad members avoid obvious wall/obstacle intersections | NOT RUN | |
| Rifle is visible and correctly aligned with the right hand | NOT RUN | |
| Left hand visibly supports the foregrip; elbows/shoulders look natural | NOT RUN | |
| Weapon remains aligned while moving, aiming and firing | NOT RUN | |
| Rook's removal/loss presentation is readable and does not leave a duplicate | NOT RUN | |

## 5. Environment and cinematics

| Check | Result | Notes |
|---|---|---|
| Helicopter remains visible at the landing zone after insertion | NOT RUN | |
| Helicopter scale, silhouette and landing placement look credible | NOT RUN | |
| Rotor wash / rotor audio / landing effects behave as authored | NOT RUN | |
| Rain, fog, mist, lightning and puddle details render without major artifacts | NOT RUN | |
| Buildings, fences and environment collision behave correctly | NOT RUN | |
| Player cannot walk through mission-critical structures | NOT RUN | |
| No major z-fighting, floating geometry or broken materials | NOT RUN | |

## 6. Audio and presentation

| Check | Result | Notes |
|---|---|---|
| Weapon fire, reload and impact sounds play at appropriate times | NOT RUN | |
| Footsteps and environment ambience are audible and balanced | NOT RUN | |
| Radio and squad dialogue are readable and not cut off | NOT RUN | |
| Rain, thunder and helicopter audio are balanced | NOT RUN | |
| Mission objective and debrief text are readable at the target resolution | NOT RUN | |

## 7. Mobile/device checks

Complete on at least one physical Android phone; record the device model and OS version.

| Check | Result | Notes |
|---|---|---|
| Touch movement stick responds consistently | NOT RUN | |
| Touch look, fire, aim, reload and action buttons respond | NOT RUN | |
| UI remains usable in landscape orientation and does not overlap | NOT RUN | |
| Game survives app background/resume without stuck inputs | NOT RUN | |
| Record average/minimum FPS, frame-time spikes, memory and loading time | NOT RUN | |
| Record heat/battery behaviour after a sustained session | NOT RUN | |

**Device model:**  
**Android version:**  
**Screen resolution / refresh rate:**  
**Observed FPS:**  
**Test duration:**  

## 8. Defect log

For every failure, record:
- Exact build/commit SHA.
- Mission step and reproduction steps.
- Expected result vs actual result.
- Screenshot or short video when useful.
- Browser console output or Android log when available.
- Severity: Blocker / Major / Minor / Cosmetic.

## 9. Sign-off

- [ ] Mission 01 completed naturally from insertion through debrief.
- [ ] No blocker or major mission progression defect remains.
- [ ] Visual review completed and remaining art issues recorded.
- [ ] Desktop controls reviewed.
- [ ] Physical Android testing completed (only sign off when an Android build exists).
- [ ] Results and evidence attached to the milestone pull request.

**Tester:**  
**Date:**  
**Commit SHA:**  
**Overall result:** NOT RUN
