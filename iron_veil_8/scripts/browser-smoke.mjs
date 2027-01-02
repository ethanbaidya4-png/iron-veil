import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const port = Number(process.env.IRON_VEIL_TEST_PORT || 17878);
const origin = 'http://127.0.0.1:' + port;
const dataDir = await mkdtemp(join(tmpdir(), 'iron-veil-815-data-'));
const artifacts = resolve(projectRoot, 'artifacts');
await mkdir(artifacts, { recursive: true });
const server = spawn(process.execPath, ['server.js'], {
  cwd: projectRoot,
  env: { ...process.env, PORT: String(port), DATA_DIR: dataDir },
  stdio: ['ignore', 'pipe', 'pipe']
});
let serverOutput = '';
server.stdout.on('data', chunk => { serverOutput += chunk.toString(); });
server.stderr.on('data', chunk => { serverOutput += chunk.toString(); });
let browser;
let page;
let mobilePage;
const pageErrors = [];
const failedRequests = [];
try {
  let ready = false;
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      const response = await fetch(origin + '/health');
      if (response.ok) { ready = true; break; }
    } catch {}
    await delay(200);
  }
  assert.equal(ready, true, 'Game server did not start. ' + serverOutput);
  const health = await (await fetch(origin + '/health')).json();
  assert.equal(health.version, '8.1.5-prototype', 'Static server is not serving the expected 8.1.4 build.');

  browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader']
  });
  page = await browser.newPage({ viewport: { width: 1365, height: 768 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', async message => {
    if (message.type() !== 'error') return;
    const args = await Promise.all(message.args().map(async arg => {
      try {
        return await arg.evaluate(value => {
          if (!value || !value.isBufferGeometry) return { value: String(value) };
          const position = value.getAttribute('position');
          const array = position?.array;
          let invalidValues = 0;
          let firstInvalidIndex = -1;
          if (array) {
            for (let i = 0; i < array.length; i++) {
              if (!Number.isFinite(array[i])) {
                invalidValues++;
                if (firstInvalidIndex < 0) firstInvalidIndex = i;
              }
            }
          }
          return {
            geometryType: value.type,
            geometryName: value.name,
            parameters: value.parameters || null,
            vertexCount: position?.count ?? null,
            invalidPositionValues: invalidValues,
            firstInvalidPositionIndex: firstInvalidIndex
          };
        });
      } catch {
        try { return await arg.jsonValue(); } catch { return { value: 'unavailable' }; }
      }
    }));
    pageErrors.push({ text: message.text(), location: message.location(), args });
  });
  page.on('requestfailed', request => failedRequests.push({ url: request.url(), error: request.failure()?.errorText || 'request failed' }));

  await page.goto(origin + '/?smoke=1', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => !!window.__IRON_VEIL_DEBUG__, undefined, { timeout: 90000 });
  await page.locator('#campaign-deploy').click();
  await page.waitForFunction(() => window.__IRON_VEIL_DEBUG__?.getState().insertionActive === true, undefined, { timeout: 10000 });
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state && state.insertionActive === false && state.dialogueVisible === true;
  }, undefined, { timeout: 45000 });

  const insertionHandoff = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.getState());
  assert.equal(insertionHandoff.dialogueVisible, true, 'Insertion did not hand off to the opening squad dialogue.');
  assert.equal(insertionHandoff.pointerLocked, false, 'The insertion dialogue must release pointer lock so its controls can be clicked.');
  assert.equal(insertionHandoff.helicopterVisible, true, 'The landed helicopter must remain visible after insertion.');
  assert.ok(Math.abs(insertionHandoff.helicopterPosition[0] - 5.5) < 0.05 && Math.abs(insertionHandoff.helicopterPosition[2] - 12.5) < 0.05, 'The landed helicopter must remain at the forward-right insertion zone.');

  const continueButton = page.locator('#campaign-continue');
  await continueButton.waitFor({ state: 'visible' });
  const buttonGeometry = await continueButton.evaluate(button => {
    const rect = button.getBoundingClientRect();
    const top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return {
      rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      hitTarget: top?.id || top?.className || top?.tagName,
      pointerEvents: getComputedStyle(button).pointerEvents,
      cardPointerEvents: getComputedStyle(button.closest('.campaign-dialogue-card')).pointerEvents
    };
  });
  assert.ok(buttonGeometry.rect.width > 0 && buttonGeometry.rect.height > 0, 'Dialogue Continue button must be visible.');
  assert.equal(buttonGeometry.hitTarget, 'campaign-continue', 'Dialogue button must receive pointer input at its center.');
  await page.mouse.click(
    buttonGeometry.rect.x + buttonGeometry.rect.width / 2,
    buttonGeometry.rect.y + buttonGeometry.rect.height / 2
  );
  await page.waitForFunction(() => window.__IRON_VEIL_DEBUG__?.getState().dialogueLine === 1, undefined, { timeout: 3000 });
  async function finishDialogue(lineCount, currentLine = 0) {
    for (let nextLine = currentLine + 1; nextLine <= lineCount; nextLine++) {
      await page.evaluate(() => window.__IRON_VEIL_DEBUG__.continueDialogue());
      await page.waitForFunction(expected => {
        const state = window.__IRON_VEIL_DEBUG__?.getState();
        return state && (state.dialogueLine === expected || state.dialogueVisible === false);
      }, nextLine, { timeout: 3000 });
    }
    await page.waitForFunction(() => window.__IRON_VEIL_DEBUG__?.getState().dialogueVisible === false, undefined, { timeout: 3000 });
  }
  await finishDialogue(7, 1);
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state && state.paused === false && state.campaignActive === true;
  }, undefined, { timeout: 10000 });

  await page.waitForFunction(() => {
    const squad = window.__IRON_VEIL_DEBUG__?.getState().squad || [];
    return squad.length === 2 && squad.every(actor => actor.assetStatus === 'ready' && actor.assetSource === 'local');
  }, undefined, { timeout: 45000 });

  const postInsertionState = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.getState());
  assert.equal(postInsertionState.squad.length, 2, 'Expected Rook and Elena in the active squad.');
  assert.ok(postInsertionState.squad.every(actor => actor.weaponAttached && actor.weaponVisible), 'Expected both rigged operators to show their rifle.');
  assert.ok(postInsertionState.squad[0].modelHeight <= 1.49 && postInsertionState.squad[1].modelHeight <= 1.45, 'Rook and Elena must use their new reduced target heights.');
  assert.ok(postInsertionState.squad.every(actor => actor.modelDimensions && actor.modelDimensions.width > 0 && actor.modelDimensions.depth > 0), 'Both squad actors must expose measured normalized model dimensions for proportion review.');
  assert.ok(postInsertionState.squad.every(actor => actor.weaponPosition && actor.weaponPosition[1] <= 1.72 && actor.weaponGripMode !== 'unknown'), 'Squad rifles must stay at a plausible weapon-ready height.');
  assert.ok(postInsertionState.squad.every(actor => actor.leftArmChainAvailable && actor.weaponGripMode === 'two-hand-ik' && actor.weaponSupportError !== null && actor.weaponSupportError < 0.22), 'Both squad rifles must be supported by the left hand at the foregrip.');
  await page.screenshot({ path: join(artifacts, 'iron-veil-8.1.5-insertion-review.png'), fullPage: false });

  const aimControlState = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.testAimHold());
  assert.equal(aimControlState.held, true, 'Holding the right mouse button must engage ADS.');
  assert.equal(aimControlState.released, true, 'Releasing the right mouse button must disengage ADS.');

  // Walk to campaign objectives through the real movement and collision code.
  const relayWalk = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.smokeWalkToStage(0));
  assert.equal(relayWalk.ok, true, `Could not walk to the communications installation: ${JSON.stringify(relayWalk)}`);
  assert.equal(relayWalk.stage, 1, 'Walking to the relay must naturally trigger the first objective.');
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state?.campaignStage === 1 && state.dialogueVisible === true && state.dialogueLineCount === 3;
  }, undefined, { timeout: 5000 });
  await finishDialogue(3);
  assert.equal((await page.evaluate(() => window.__IRON_VEIL_DEBUG__.getState())).objective, 'RESTORE POWER TO THE SIGNAL ROOM');

  const powerWalk = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.smokeWalkToStage(1));
  assert.equal(powerWalk.ok, true, `Could not walk to the signal-room objective: ${JSON.stringify(powerWalk)}`);
  await page.waitForFunction(() => !document.getElementById('campaign-interact').classList.contains('hide'), undefined, { timeout: 5000 });
  assert.match(await page.locator('#campaign-interact').textContent(), /RESTORE POWER/i);
  await page.keyboard.press('E');
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state?.campaignStage === 1 && state.dialogueVisible === true && state.dialogueLineCount === 2;
  }, undefined, { timeout: 5000 });
  await finishDialogue(2);
  assert.equal((await page.evaluate(() => window.__IRON_VEIL_DEBUG__.getState())).campaignStage, 2);

  const recordWalk = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.smokeWalkToStage(2));
  assert.equal(recordWalk.ok, true, `Could not walk to the transmission-record objective: ${JSON.stringify(recordWalk)}`);
  await page.waitForFunction(() => !document.getElementById('campaign-interact').classList.contains('hide'), undefined, { timeout: 5000 });
  assert.match(await page.locator('#campaign-interact').textContent(), /RECOVER RECORD/i);
  await page.keyboard.press('E');
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state?.campaignStage === 2 && state.dialogueVisible === true && state.dialogueLineCount === 3;
  }, undefined, { timeout: 5000 });
  await finishDialogue(3);
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state?.campaignStage === 3 && state.aliveEnemies === 4;
  }, undefined, { timeout: 5000 });

  // Confirm squad support fire before using a deterministic combat completion helper.
  const campaignCombat = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.smokeCampaignCombat());
  assert.equal(campaignCombat.ok, true, `Every campaign ambush spawn must be damageable and killable by player fire: ${JSON.stringify(campaignCombat)}`);
  assert.equal(campaignCombat.results.length, 4, 'Expected a player-led combat check for each of the four campaign hostiles.');
  assert.ok(campaignCombat.results.every(result => result.firstShotDamage > 0 && result.eliminatedByPlayer), 'Each campaign hostile must take damage and be eliminated by the player.');

  await page.waitForFunction(() => (window.__IRON_VEIL_DEBUG__?.getState().squadSupportShots || 0) > 0, undefined, { timeout: 25000 });
  const fireMoveResult = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.runFireMoveTest());
  assert.equal(fireMoveResult.mouseHeld, true, 'The left mouse button must set the continuous-fire input.');
  assert.ok(fireMoveResult.ammoAfter <= fireMoveResult.ammoBefore - 3, 'Holding the left mouse button must fire repeatedly.');
  assert.ok(fireMoveResult.zAfter < fireMoveResult.zBefore - 0.3, 'The player must continue moving while the left mouse button is held to fire.');

  const combatState = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.getState());
  assert.ok(combatState.squadSupportShots > 0, 'Expected at least one squad support shot during the ambush.');
  assert.ok(combatState.squad.some(actor => actor.ammo < 24), 'Expected a companion rifle magazine to decrease during combat.');

  const playerCombatResult = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.smokePlayerCombat());
  assert.equal(playerCombatResult.ok, true, `Player-led campaign combat must damage and eliminate a hostile: ${JSON.stringify(playerCombatResult)}`);
  assert.ok(playerCombatResult.damageAfterFirstShot > 0, 'A valid player shot must reduce enemy HP.');
  assert.equal(playerCombatResult.touchFireRegistered, true, 'The touchscreen fire button must register a player shot.');
  assert.ok(playerCombatResult.desktopFireDamage > 0, 'The desktop mouse-fire handler must damage the target.');
  assert.equal(playerCombatResult.desktopFireEliminated, true, 'The desktop mouse-fire handler must be able to eliminate the hostile.');
  assert.equal(playerCombatResult.eliminatedByPlayer, true, "The player's follow-up shot must eliminate the hostile.");

  const playerAmbushClear = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.smokePlayerEliminateEnemies());
  assert.equal(playerAmbushClear.ok, true, `The player must eliminate all live ambush hostiles through the real touchscreen fire control: ${JSON.stringify(playerAmbushClear)}`);
  assert.equal(playerAmbushClear.results.length, 4, 'Player-led combat must account for all four original ambush hostiles.');
  assert.ok(playerAmbushClear.results.every(result => result.killedByPlayer && result.shots > 0), 'Every living ambush hostile must be eliminated by player fire.');
  assert.ok(playerAmbushClear.playerKills >= 4, 'Player kill count must reflect the four player-led eliminations.');
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state?.campaignStage === 4 && state.dialogueVisible === true && state.dialogueLineCount === 5;
  }, undefined, { timeout: 5000 });
  await finishDialogue(5);
  let storyState = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.getState());
  assert.equal(storyState.campaignStage, 4);
  assert.equal(storyState.objective, 'FIND ROOK AND RECOVER HIS DOG TAGS', 'Rook loss should advance the dog-tag recovery objective.');
  assert.equal(storyState.rookDogTagsVisible, true, 'Rook loss must reveal a physical dog-tag collectible.');
  assert.equal(storyState.rookDogTagsCollected, false, 'Dog tags must remain uncollected before interaction.');

  const tagsWalk = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.smokeWalkToStage(4));
  assert.equal(tagsWalk.ok, true, `Could not walk to the dog-tag objective: ${JSON.stringify(tagsWalk)}`);
  await page.waitForFunction(() => !document.getElementById('campaign-interact').classList.contains('hide'), undefined, { timeout: 5000 });
  assert.match(await page.locator('#campaign-interact').textContent(), /COLLECT DOG TAGS/i);
  await page.screenshot({ path: join(artifacts, 'iron-veil-8.1.5-dog-tags.png'), fullPage: false });
  assert.equal(await page.evaluate(() => window.__IRON_VEIL_DEBUG__.smokePressInteractKey()), true, 'Could not dispatch the E-key input through the game handler.');
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state?.campaignStage === 4 && state.dialogueVisible === true && state.dialogueLineCount === 2;
  }, undefined, { timeout: 5000 });
  storyState = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.getState());
  assert.equal(storyState.rookDogTagsCollected, true, 'E must collect and hide the dog tags.');
  assert.equal(storyState.rookDogTagsVisible, false, 'Collected dog tags must no longer be visible.');
  await finishDialogue(2);
  storyState = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.getState());
  assert.equal(storyState.campaignStage, 5);
  assert.equal(storyState.objective, 'REACH THE EXTRACTION POINT');

  const extractionWalk = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.smokeWalkToStage(5));
  assert.equal(extractionWalk.ok, true, `Could not walk to the extraction objective: ${JSON.stringify(extractionWalk)}`);
  await page.waitForFunction(() => !document.getElementById('campaign-interact').classList.contains('hide'), undefined, { timeout: 5000 });
  assert.match(await page.locator('#campaign-interact').textContent(), /CALL EXTRACTION/i);
  await page.keyboard.press('E');
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state?.campaignStage === 5 && state.dialogueVisible === true && state.dialogueLineCount === 3;
  }, undefined, { timeout: 5000 });
  await finishDialogue(3);
  await page.locator('#end-screen:not(.hide)').waitFor({ state: 'visible', timeout: 5000 });
  const debriefCopy = await page.locator('#end-copy').textContent();
  assert.match(debriefCopy || '', /transmission record is secured/i, 'Debrief must confirm the record was secured.');
  assert.match(debriefCopy || '', /Rook is missing/i, 'Debrief must preserve the Rook story outcome.');

  const finalState = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.getState());
  assert.equal(finalState.ended, true, 'Mission flow should end in the debrief state.');
  assert.equal(finalState.debriefVisible, true, 'Mission debrief should remain visible.');
  assert.deepEqual(pageErrors, [], 'Browser console/page errors were reported.');

  await page.screenshot({ path: join(artifacts, 'iron-veil-8.1.5-browser-smoke.png'), fullPage: false });

  // Mission 02 must unlock from the Mission 01 debrief and play through the real Kaldar city.
  const unlockedState = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.getState());
  assert.equal(unlockedState.campaignUnlockedMission, 2, 'Completing FIRST CONTACT must unlock Mission 02.');
  assert.match(await page.locator('#again').textContent(), /DEAD FREQUENCY/i, 'The Mission 01 debrief must offer the next chapter.');
  await page.locator('#again').click();
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state?.campaignMissionId === 2 && state.map === 'kaldar' &&
      state.campaignActive === true && state.dialogueVisible === true;
  }, undefined, { timeout: 15000 });

  let mission02State = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.getState());
  assert.equal(mission02State.dialogueLineCount, 5, 'Mission 02 must open with its own cinematic briefing dialogue.');
  assert.equal(mission02State.campaignEscort.length, 1, 'Mission 02 must deploy Elena without respawning Rook.');
  assert.equal(mission02State.campaignEscort[0].callsign, 'ELENA', 'Elena must be the only visible campaign companion.');
  assert.ok(mission02State.mission02SetPieces?.missionInteractables === 2,
    'Mission 02 must build the physical market receiver and municipal archive console.');
  assert.ok(mission02State.mission02SetPieces?.collisionProxies >= 3,
    'Mission 02 interactable set pieces must have independent gameplay collision proxies.');
  assert.ok(mission02State.mission02SetPieces?.hitscanSolids >= 6,
    'Mission 02 equipment must register its hard parts as hitscan blockers.');
  await page.screenshot({ path: join(artifacts, 'iron-veil-8.2.0-mission-02-insertion.png'), fullPage: false });
  await finishDialogue(5);
  assert.equal((await page.evaluate(() => window.__IRON_VEIL_DEBUG__.getState())).objective,
    'REACH THE OLD MARKET SAFEHOUSE', 'Mission 02 must begin by sending Alex and Elena to the Old Market.');

  const marketRoute = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.smokeWalkMission02ToStage(0));
  assert.equal(marketRoute.ok, true, `The real Kaldar collision/navigation path must reach the Old Market: ${JSON.stringify(marketRoute)}`);
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state?.campaignStage === 1 && state.dialogueVisible === true && state.dialogueLineCount === 5;
  }, undefined, { timeout: 8000 });
  await finishDialogue(5);
  mission02State = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.getState());
  assert.equal(mission02State.campaignStage, 2);
  assert.equal(mission02State.objective, 'ACCESS THE HIDDEN MARKET RECEIVER');

  const receiverRoute = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.smokeWalkMission02ToStage(2));
  assert.equal(receiverRoute.ok, true, `Could not physically reach the Market receiver: ${JSON.stringify(receiverRoute)}`);
  await page.waitForFunction(() => !document.getElementById('campaign-interact').classList.contains('hide'), undefined, { timeout: 5000 });
  assert.match(await page.locator('#campaign-interact').textContent(), /HIDDEN RECEIVER/i);
  await page.keyboard.press('E');
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state?.campaignStage === 2 && state.dialogueVisible === true && state.dialogueLineCount === 3;
  }, undefined, { timeout: 5000 });
  await finishDialogue(3);
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state?.campaignStage === 3 && state.aliveEnemies === 4;
  }, undefined, { timeout: 8000 });

  const marketCombat = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.smokePlayerEliminateEnemies());
  assert.equal(marketCombat.ok, true, `The player must defeat the Market ambush with actual hitscan shots: ${JSON.stringify(marketCombat)}`);
  assert.equal(marketCombat.results.length, 4, 'The Market ambush must contain four hostile combatants.');
  assert.ok(marketCombat.results.every(result => result.killedByPlayer && result.shots > 0),
    'Every Market ambush elimination must be credited to player fire.');
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state?.campaignStage === 4 && state.dialogueVisible === true && state.dialogueLineCount === 2;
  }, undefined, { timeout: 5000 });
  await finishDialogue(2);

  const archiveApproach = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.smokeWalkMission02ToStage(4));
  assert.equal(archiveApproach.ok, true, `Kaldar routefinding must reach the Municipal archive: ${JSON.stringify(archiveApproach)}`);
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state?.campaignStage === 5 && state.dialogueVisible === true && state.dialogueLineCount === 3;
  }, undefined, { timeout: 8000 });
  await finishDialogue(3);
  const archiveRoute = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.smokeWalkMission02ToStage(5));
  assert.equal(archiveRoute.ok, true, `Could not reach the Municipal archive uplink: ${JSON.stringify(archiveRoute)}`);
  await page.waitForFunction(() => !document.getElementById('campaign-interact').classList.contains('hide'), undefined, { timeout: 5000 });
  assert.match(await page.locator('#campaign-interact').textContent(), /DECRYPT THE ARCHIVE/i);
  await page.keyboard.press('E');
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state?.campaignStage === 5 && state.dialogueVisible === true && state.dialogueLineCount === 4;
  }, undefined, { timeout: 5000 });
  await finishDialogue(4);
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state?.campaignStage === 6 && state.aliveEnemies === 4;
  }, undefined, { timeout: 8000 });

  const archiveCombat = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.smokePlayerEliminateEnemies());
  assert.equal(archiveCombat.ok, true, `The player must survive and clear the archive assault with actual shots: ${JSON.stringify(archiveCombat)}`);
  assert.equal(archiveCombat.results.length, 4, 'The Municipal archive assault must contain four hostile combatants.');
  assert.ok(archiveCombat.results.every(result => result.killedByPlayer && result.shots > 0),
    'Every archive assault elimination must be credited to player fire.');
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state?.campaignStage === 7 && state.dialogueVisible === true && state.dialogueLineCount === 3;
  }, undefined, { timeout: 5000 });
  await finishDialogue(3);
  mission02State = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.getState());
  assert.equal(mission02State.objective, 'RETURN TO THE SOUTH EXTRACTION POINT');
  const extractionRoute02 = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.smokeWalkMission02ToStage(7));
  assert.equal(extractionRoute02.ok, true, `The player must navigate back to the south extraction point: ${JSON.stringify(extractionRoute02)}`);
  await page.waitForFunction(() => !document.getElementById('campaign-interact').classList.contains('hide'), undefined, { timeout: 5000 });
  assert.match(await page.locator('#campaign-interact').textContent(), /CALL EXTRACTION/i);
  await page.keyboard.press('E');
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state?.campaignStage === 7 && state.dialogueVisible === true && state.dialogueLineCount === 5;
  }, undefined, { timeout: 5000 });
  await finishDialogue(5);
  await page.locator('#end-screen:not(.hide)').waitFor({ state: 'visible', timeout: 5000 });
  const mission02Debrief = await page.locator('#end-copy').textContent();
  assert.match(mission02Debrief || '', /insertion route/i, 'Mission 02 must reveal that the insertion route was leaked.');
  assert.match(mission02Debrief || '', /Rook/i, 'Mission 02 must carry the Rook signal cliffhanger into its debrief.');
  mission02State = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.getState());
  assert.equal(mission02State.campaignCompletedMission, 2, 'Mission 02 completion must persist campaign progress.');
  assert.equal(mission02State.campaignLastResult, 'victory');
  await page.screenshot({ path: join(artifacts, 'iron-veil-8.2.0-mission-02-debrief.png'), fullPage: false });

  // Run a separate phone-sized browser session to exercise the real touch handlers.
  mobilePage = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true
  });
  mobilePage.on('pageerror', error => pageErrors.push('mobile: ' + error.message));
  await mobilePage.goto(origin + '/?smoke=1', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await mobilePage.waitForFunction(() => !!window.__IRON_VEIL_DEBUG__, undefined, { timeout: 90000 });
  await mobilePage.locator('#campaign-deploy').click();
  await mobilePage.waitForFunction(() => window.__IRON_VEIL_DEBUG__?.getState().insertionActive === true, undefined, { timeout: 10000 });
  await mobilePage.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state && state.insertionActive === false && state.dialogueVisible === true;
  }, undefined, { timeout: 45000 });
  for (let line = 1; line <= 7; line++) {
    await mobilePage.evaluate(() => window.__IRON_VEIL_DEBUG__.continueDialogue());
    await mobilePage.waitForFunction(expected => {
      const state = window.__IRON_VEIL_DEBUG__?.getState();
      return state && (state.dialogueLine === expected || state.dialogueVisible === false);
    }, line, { timeout: 3000 });
  }
  await mobilePage.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state && state.dialogueVisible === false && state.paused === false && state.active === true;
  }, undefined, { timeout: 5000 });
  const mobileControls = await mobilePage.evaluate(() => window.__IRON_VEIL_DEBUG__.smokeTouchControls());
  assert.equal(mobileControls.ok, true, `Phone joystick, touch-look and fire controls must all respond: ${JSON.stringify(mobileControls)}`);
  await mobilePage.close();
  mobilePage = null;

  console.log(JSON.stringify({
    passed: true,
    dialogueButton: buttonGeometry,
    insertionHandoff: true,
    landedHelicopterVisible: insertionHandoff.helicopterVisible,
    aimControls: aimControlState,
    fireWhileMoving: fireMoveResult,
    mobileControls,
    localSquadAssets: postInsertionState.squad.map(actor => ({ name: actor.name, modelHeight: actor.modelHeight, modelDimensions: actor.modelDimensions, assetSource: actor.assetSource, weaponAttached: actor.weaponAttached, weaponVisible: actor.weaponVisible, weaponGripMode: actor.weaponGripMode, weaponSupportError: actor.weaponSupportError, supportHandAvailable: actor.supportHandAvailable, leftArmChainAvailable: actor.leftArmChainAvailable, rightHandPosition: actor.rightHandPosition, weaponPosition: actor.weaponPosition })),
    objectiveWalking: { relay: relayWalk, power: powerWalk, record: recordWalk, tags: tagsWalk, extraction: extractionWalk },
    campaignPlayerCombat: campaignCombat,
    playerAmbushClear,
    combatEncounter: { aliveEnemiesBeforeStoryTransition: combatState.aliveEnemies, squadSupportShots: combatState.squadSupportShots, squadAmmo: combatState.squad.map(actor => ({ name: actor.name, ammo: actor.ammo, targeting: actor.targeting })) },
    missionFlow: { finalStage: finalState.campaignStage, debriefVisible: finalState.debriefVisible, dogTagsCollected: true, debriefCopy },
    campaignActive: finalState.campaignActive,
    screenshot: 'artifacts/iron-veil-8.1.5-browser-smoke.png'
  }, null, 2));
} catch (error) {
  console.error(error);
  const diagnosticState = page
    ? await Promise.race([page.evaluate(() => window.__IRON_VEIL_DEBUG__?.getState() || null).catch(() => null), delay(4000).then(() => null)])
    : null;
  if (page) await Promise.race([
    page.screenshot({ path: join(artifacts, 'iron-veil-8.1.4-browser-failure.png'), fullPage: false, timeout: 5000 }).catch(() => {}),
    delay(5500)
  ]);
  console.error('Browser diagnostic state:', JSON.stringify(diagnosticState));
  console.error('Browser errors:', JSON.stringify(pageErrors));
  console.error('Failed requests:', JSON.stringify(failedRequests));
  console.error('Browser smoke test server output:', serverOutput);
  process.exitCode = 1;
} finally {
  if (mobilePage) await mobilePage.close().catch(() => {});
  if (browser) await browser.close().catch(() => {});
  server.kill('SIGTERM');
  await rm(dataDir, { recursive: true, force: true });
}
