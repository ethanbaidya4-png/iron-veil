import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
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
let reviewPage;
const pageErrors = [];
const failedRequests = [];
const glbResponses = [];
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
  page.on('response', response => {
    if (/\.glb(?:$|\?)/i.test(response.url())) {
      glbResponses.push({ url: response.url(), status: response.status(), statusText: response.statusText() });
    }
  });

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
      }, nextLine, { timeout: 8000 });
    }
    await page.waitForFunction(() => window.__IRON_VEIL_DEBUG__?.getState().dialogueVisible === false, undefined, { timeout: 8000 });
  }
  await finishDialogue(7, 1);
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state && state.paused === false && state.campaignActive === true;
  }, undefined, { timeout: 10000 });

  await page.waitForFunction(() => {
    const squad = window.__IRON_VEIL_DEBUG__?.getState().squad || [];
    return squad.length === 2
      && squad.every(actor => actor.assetStatus === 'ready' && actor.assetSource === 'local' && actor.playerDistance >= 17.0);
  }, undefined, { timeout: 45000 });
  await page.waitForFunction(() => {
    const details = window.__IRON_VEIL_DEBUG__?.getState().environmentDetails;
    return details?.photoRockMapsLoaded === 4 && details.photoRockMapsFailed === 0
      && details.photoBoulderMapsLoaded === 4 && details.photoBoulderMapsFailed === 0
      && details.hdrEnvironmentLoaded === true && details.hdrEnvironmentFailed === false
      && details.stationConcreteMapsLoaded === 3
      && details.stationMetalMapsLoaded === 3
      && details.stationAsphaltMapsLoaded === 3
      && details.stationPhotoMapsFailed === 0

      && details.environmentAssetsRequested === 7
      && details.environmentAssetsLoaded === 7
      && details.environmentAssetsFailed === 0
      && details.environmentAssetErrors.length === 0
      && details.environmentSurfaceModelsTuned === 7
      && details.environmentSurfaceMaterialsTuned >= 30
      && details.controlRoomLoaded === true
      && details.workshopLoaded === true
      && details.generatorHallLoaded === true
      && details.guardTowerLoaded === true
      && details.substationLoaded === true
      && details.screeSlopeInstances === 2
      && details.juniperShrubInstances >= 7
      && details.grassClumpInstances >= 16;
  }, undefined, { timeout: 30000 });

  const postInsertionState = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.getState());
  assert.equal(postInsertionState.squad.length, 2, 'Expected Rook and Elena in the active squad.');
  assert.equal(postInsertionState.visualMaterials.length, 12, 'Expected PBR QA for terrain, rocks, station concrete, painted metal, asphalt and water.');
  const opaquePbrMaterials = postInsertionState.visualMaterials.filter(entry => entry.name !== 'puddleWater');
  assert.ok(opaquePbrMaterials.every(entry => entry.hasColorMap && entry.hasNormalMap && entry.hasRoughnessMap), 'Every opaque core environment surface must have colour, normal and roughness maps.');
  const puddlePbrMaterial = postInsertionState.visualMaterials.find(entry => entry.name === 'puddleWater');
  assert.ok(puddlePbrMaterial && puddlePbrMaterial.hasNormalMap && puddlePbrMaterial.hasRoughnessMap, 'Transparent reflective puddle water must use normal and roughness maps; its surface tint is intentionally not an albedo photograph.');
  const mountainMaterial = postInsertionState.visualMaterials.find(entry => entry.name === 'mountainRock');
  assert.ok(mountainMaterial && mountainMaterial.hasColorMap && mountainMaterial.hasNormalMap && mountainMaterial.hasRoughnessMap, 'Mountain ridges must use the local photo-based PBR rock material.');
  const boulderMaterial = postInsertionState.visualMaterials.find(entry => entry.name === 'weatheredBoulder');
  assert.ok(boulderMaterial && boulderMaterial.hasColorMap && boulderMaterial.hasNormalMap && boulderMaterial.hasRoughnessMap, 'Close cliff faces must use the local weathered photographic boulder PBR material.');

  assert.ok(postInsertionState.vx9DetailParts >= 100, `Expected the enhanced VX-9 receiver, controls and attachment details; found ${postInsertionState.vx9DetailParts} physical parts.`);
  assert.ok(postInsertionState.environmentDetails.terrainVertices >= 2401, 'Valley terrain must use the denser 48-segment mesh.');
  assert.equal(postInsertionState.environmentDetails.terrainVertexColors, postInsertionState.environmentDetails.terrainVertices, 'Terrain must expose one biome colour per existing terrain vertex.');
  assert.equal(postInsertionState.environmentDetails.distantPeakCount, 10, 'All ten distant valley ridges must remain present.');
  assert.ok(postInsertionState.environmentDetails.continuousMountainVertices >= 37000, 'The valley must use one dense, connected mountain height field.');
  assert.equal(postInsertionState.environmentDetails.mountainLandscapeMeshCount, 1, 'The mountain backdrop must be one continuous terrain surface.');
  assert.equal(postInsertionState.environmentDetails.separateRidgeMeshCount, 0, 'The old isolated ridge and spur blobs must be removed.');
  const mountainSlopeProfile = postInsertionState.environmentDetails.mountainSlopeProfile;
  assert.ok(mountainSlopeProfile && mountainSlopeProfile.lowerSlopeMean >= 4 && mountainSlopeProfile.lowerSlopeMean <= 12, 'The lower mountain shoulders must rise gradually out of the valley floor.');
  assert.ok(mountainSlopeProfile.upperSlopeMean >= 25 && mountainSlopeProfile.upperSlopeMean > mountainSlopeProfile.lowerSlopeMean * 2, 'Upper mountain slopes must continue climbing into higher terrain.');
  assert.ok(mountainSlopeProfile.highestPoint >= 35, 'Mountain peaks must rise naturally above the surrounding slopes.');
  assert.equal(postInsertionState.environmentDetails.outcropTriangleCount, 0, 'The old floating procedural rock blobs must be removed.');
  assert.equal(postInsertionState.environmentDetails.screeSlopeInstances, 2, 'Two real scree-fan assets must be embedded into the mountain toe.');
  assert.ok(postInsertionState.environmentDetails.screeSlopeTriangles >= 6000, 'The paired scree assets must retain their mobile LOD detail.');
  assert.equal(postInsertionState.environmentDetails.photoRockMapsLoaded, 4, 'All four local photographic rock PBR maps must load.');
  assert.equal(postInsertionState.environmentDetails.photoRockMapsFailed, 0, 'Photographic rock materials must not fall back because of missing local assets.');
  assert.equal(postInsertionState.environmentDetails.photoBoulderMapsLoaded, 4, 'All four local weathered-boulder PBR maps must load.');
  assert.equal(postInsertionState.environmentDetails.photoBoulderMapsFailed, 0, 'Weathered-boulder materials must not fall back because of missing local assets.');
  assert.equal(postInsertionState.environmentDetails.hdrEnvironmentLoaded, true, 'The local overcast HDR must generate a PMREM for image-based lighting.');
  assert.equal(postInsertionState.environmentDetails.hdrEnvironmentFailed, false, 'The environment-lighting source must not silently fail.');
  assert.equal(postInsertionState.environmentDetails.stationConcreteMapsLoaded, 3, 'Concrete walls must use photographic albedo, normal and roughness maps.');
  assert.equal(postInsertionState.environmentDetails.stationMetalMapsLoaded, 3, 'Painted station metal must use photographic albedo, normal and roughness maps.');
  assert.equal(postInsertionState.environmentDetails.stationAsphaltMapsLoaded, 3, 'The service road must use photographic asphalt albedo, normal and roughness maps.');
  assert.equal(postInsertionState.environmentDetails.stationPhotoMapsFailed, 0, 'Station PBR materials must not fall back to generated-noise maps.');
  assert.equal(postInsertionState.environmentDetails.puddleRippleCount, 6, 'Rainfall must drive six low-cost puddle ripple rings.');
  assert.equal(postInsertionState.environmentDetails.waterNormalMap, true, 'Reflective puddles must use a moving tangent-space water normal.');

  assert.ok(postInsertionState.environmentDetails.gravelInstances >= 80 && postInsertionState.environmentDetails.gravelInstances <= 112, 'Instanced gravel dressing must stay within its mobile geometry budget.');
  assert.ok(postInsertionState.environmentDetails.juniperShrubInstances >= 7, 'Real juniper GLBs must replace the fake shrub silhouettes.');
  assert.ok(postInsertionState.environmentDetails.grassClumpInstances >= 16, 'Real grass-clump GLBs must provide natural ground cover.');
  assert.equal(postInsertionState.environmentDetails.environmentAssetsLoaded, 7, 'Every locally vendored CC0 environment model must load successfully.');
  assert.equal(postInsertionState.environmentDetails.roofRibInstances, 0, 'Old box-structure roof ribs must be retired from the modeled control room.');
  assert.equal(postInsertionState.environmentDetails.facadeTrimInstances, 0, 'Old facade-box trim must be retired from the modeled control room.');
  assert.ok(postInsertionState.environmentDetails.facilityStructureCount >= 7, 'The mountain relay must read as a staffed technical installation, not two isolated huts.');
  assert.ok(postInsertionState.environmentDetails.facilityOutbuildingCount >= 5, 'The relay campus must include its maintenance, crew, storage, gate and vehicle-support structures.');
  assert.ok(postInsertionState.environmentDetails.facilityStructureNames.includes('MOUNTAIN_RELAY_MAINTENANCE_WORKSHOP'), 'The site must include a vehicle and field-equipment workshop.');
  assert.ok(postInsertionState.environmentDetails.facilityStructureNames.includes('MOUNTAIN_RELAY_MOTOR_POOL_CANOPY'), 'The site must include a covered motor-pool service bay.');
  assert.equal(postInsertionState.environmentDetails.gatehouseCount, 1, 'The secured entrance must include a staffed access-control building.');
  assert.equal(postInsertionState.environmentDetails.vehicleShelterCount, 1, 'The station must include one covered vehicle service bay.');
  assert.equal(postInsertionState.environmentDetails.fuelTankCount, 2, 'Backup power must have a visible two-tank diesel storage area.');
  assert.equal(postInsertionState.environmentDetails.waterTankCount, 1, 'The remote station must include elevated water storage.');
  assert.equal(postInsertionState.environmentDetails.serviceRoadCount, 1, 'The entrance must connect to the compound with a terrain-conforming service road.');
  assert.ok(postInsertionState.environmentDetails.fenceVerticalInstances >= 100, 'The perimeter must use instanced welded-wire security infill.');
  assert.ok(postInsertionState.environmentDetails.gateOpeningWidth >= 8.5, 'The vehicle gate must retain a clear, navigable entrance.');
  assert.equal(postInsertionState.environmentDetails.puddleInstances, 8, 'Reflective wet-ground patches must be combined into one eight-instance batch.');
  assert.equal(postInsertionState.environmentDetails.dynamicDetailLights, 0, 'Visual dressing must not add costly dynamic point lights.');
  assert.equal(postInsertionState.weaponMaterials.length, 3, 'Expected metal, polymer and rubber PBR finishes on the VX-9.');
  assert.ok(postInsertionState.weaponMaterials.every(entry => entry.hasColorMap && entry.hasNormalMap && entry.hasRoughnessMap && entry.textureSize === 256), 'VX-9 finishes must use complete 256px PBR maps.');
  assert.ok(postInsertionState.weaponScale.every(value => Math.abs(value - 0.82) < 0.001), 'VX-9 must use the reduced first-person presentation scale.');
  assert.ok(postInsertionState.weaponFinishSettings.metalness < 0.8 && postInsertionState.weaponFinishSettings.roughness > 0.5, 'VX-9 phosphate finish must remain readable under low-key storm lighting.');
  assert.ok(postInsertionState.squad.every(actor => actor.weaponAttached && actor.weaponVisible), 'Expected both rigged operators to show their rifle.');
  assert.ok(postInsertionState.characterMaterials && Array.isArray(postInsertionState.characterMaterials.materials), 'Operator skin/fabric PBR diagnostics must be available for visual review.');
  assert.ok(postInsertionState.characterMaterials.skinMaterialCount >= 4, 'Both source GLBs must contribute named skin/face materials.');
  assert.ok(postInsertionState.squad.every(actor => actor.assetStatus === 'ready' && actor.assetSource === 'local'), 'Rook and Elena must load the locally vendored rigged character GLBs; procedural fallbacks are not accepted for visual approval.');
  assert.ok(postInsertionState.characterMaterials.fabricMaterialCount >= 8, 'Camo_Field, Olive, Coyote, straps, armband and bag materials must use cloth response.');
  assert.ok(postInsertionState.characterMaterials.gearMaterialCount >= 6, 'Leather, sole, helmet, glove and canteen surfaces must use equipment response.');
  assert.ok(postInsertionState.squad[0].modelHeight >= 0.87 && postInsertionState.squad[0].modelHeight <= 0.90, 'Rook must retain the 1.38 m normalized height target.');
  assert.ok(postInsertionState.squad[1].modelHeight >= 0.84 && postInsertionState.squad[1].modelHeight <= 0.88, 'Elena must retain the 1.34 m normalized height target.');
  assert.ok(postInsertionState.squad.every(actor => actor.playerEyeReference === 1.68 && actor.heightToEyeRatio < 0.55), 'Squad height must remain below Alex first-person eye reference.');
  assert.ok(postInsertionState.squad.every(actor => actor.playerDistance >= 17.0), 'Squad formation must remain farther ahead of Alex to reduce screen presence.');
  assert.ok(postInsertionState.squad.every(actor => actor.modelDimensions && actor.modelDimensions.width > 0 && actor.modelDimensions.width <= 0.45 && actor.modelDimensions.depth > 0 && actor.modelDimensions.depth <= 0.45), 'Squad models must use human-scale width and depth, not oversized source-asset bounds.');
  assert.ok(postInsertionState.squad.every(actor => actor.visualScale === 0.64), 'Both operators must use the approved reduced visual scale.');
  assert.ok(postInsertionState.squad.every(actor => actor.screenHeightFraction !== null && actor.screenHeightFraction <= 0.09 && actor.screenWidthFraction !== null && actor.screenWidthFraction <= 0.055), 'Squad models must stay within the tighter first-person screen-space size budget.');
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
  assert.equal(recordWalk.interactPromptVisible, true, `Transmission-record interaction prompt did not activate at the reached objective: ${JSON.stringify(recordWalk)}`);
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

  // Release the completed desktop WebGL context before running the mobile session.
  // Keeping two full Three.js scenes alive can starve SwiftShader on CI runners.
  await page.close();
  page = null;

  // Run a separate phone-sized browser session to exercise the real touch handlers.
  mobilePage = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true
  });
  mobilePage.on('pageerror', error => pageErrors.push('mobile: ' + error.message));
  await mobilePage.goto(origin + '/?smoke=1', { waitUntil: 'domcontentloaded', timeout: 90000 });
  // Keep the mobile WebGL tab foregrounded so Chromium does not throttle its
  // requestAnimationFrame loop while insertion cinematics are being checked.
  await mobilePage.bringToFront();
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

  // Create an image-only review gallery. It captures the actual rendered campaign
  // scene from stable camera positions so art review does not require replaying it.
  reviewPage = await browser.newPage({
    viewport: { width: 1600, height: 900 },
    deviceScaleFactor: 1
  });
  reviewPage.on('pageerror', error => pageErrors.push('visual-review: ' + error.message));
  reviewPage.on('console', message => {
    if (message.type() === 'error') pageErrors.push('visual-review console: ' + message.text());
  });
  await reviewPage.goto(origin + '/?smoke=1&review=1', { waitUntil: 'domcontentloaded', timeout: 90000 });
  // Keep the review WebGL context foregrounded so Chromium does not throttle rendering
  // while Playwright captures the nine camera-specific stills.
  await reviewPage.bringToFront();
  await reviewPage.waitForFunction(() => !!window.__IRON_VEIL_DEBUG__, undefined, { timeout: 90000 });
  await reviewPage.locator('#campaign-deploy').click();
  await reviewPage.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state && state.insertionActive === false && state.dialogueVisible === true;
  }, undefined, { timeout: 45000 });
  const reviewDialogueCount = await reviewPage.evaluate(() => window.__IRON_VEIL_DEBUG__.getState().dialogueLineCount);
  for (let line = 1; line <= reviewDialogueCount; line++) {
    await reviewPage.evaluate(() => window.__IRON_VEIL_DEBUG__.continueDialogue());
    await reviewPage.waitForFunction(expected => {
      const state = window.__IRON_VEIL_DEBUG__?.getState();
      return state && (state.dialogueLine === expected || state.dialogueVisible === false);
    }, line, { timeout: 4000 });
  }
  await reviewPage.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state && state.campaignActive && !state.paused && state.squad.length === 2
      && state.squad.every(actor => actor.assetStatus === 'ready' && actor.assetSource === 'local');
  }, undefined, { timeout: 45000 });
  await reviewPage.waitForFunction(() => {
    const details = window.__IRON_VEIL_DEBUG__?.getState().environmentDetails;
    return details?.photoRockMapsLoaded === 4 && details.photoRockMapsFailed === 0
      && details.photoBoulderMapsLoaded === 4 && details.photoBoulderMapsFailed === 0
      && details.hdrEnvironmentLoaded === true && details.hdrEnvironmentFailed === false
      && details.stationConcreteMapsLoaded === 3
      && details.stationMetalMapsLoaded === 3
      && details.stationAsphaltMapsLoaded === 3
      && details.stationPhotoMapsFailed === 0

      && details.environmentAssetsRequested === 7
      && details.environmentAssetsLoaded === 7
      && details.environmentAssetsFailed === 0
      && details.environmentAssetErrors.length === 0
      && details.environmentSurfaceModelsTuned === 7
      && details.environmentSurfaceMaterialsTuned >= 30
      && details.controlRoomLoaded === true
      && details.workshopLoaded === true
      && details.generatorHallLoaded === true
      && details.guardTowerLoaded === true
      && details.substationLoaded === true
      && details.screeSlopeInstances === 2
      && details.juniperShrubInstances >= 7
      && details.grassClumpInstances >= 16;
  }, undefined, { timeout: 30000 });

  // Keep only the Three.js canvas and its cinematic vignette visible in each still.
  await reviewPage.addStyleTag({ content: `
    html, body { width: 100%; height: 100%; margin: 0; overflow: hidden !important; background: #182024; }
    body > :not(#game):not(.vignette) { display: none !important; }
    #game { display: block !important; width: 100vw !important; height: 100vh !important; }
    .vignette { display: block !important; }
  ` });
  const reviewState = await reviewPage.evaluate(() => window.__IRON_VEIL_DEBUG__.getState());
  const squadActors = reviewState.squad;
  const squadCentre = squadActors.reduce((sum, actor) => ({
    x: sum.x + actor.x / squadActors.length,
    z: sum.z + actor.z / squadActors.length
  }), { x: 0, z: 0 });
  const reviewViews = [
    { file: '01-valley-overview.png', title: 'Valley overview', note: 'Wide look across the valley floor, distant ridgelines and approach.', position: [0, 11, 35], target: [0, 5, -13], fov: 64 },
    { file: '02-communications-compound.png', title: 'Communications compound', note: 'Both signal buildings, compound approach and facade detail.', position: [1.5, 4.2, 4.5], target: [2, 1.7, -10], fov: 61 },
    { file: '03-relay-hut-detail.png', title: 'Relay hut detail', note: 'Closer view of the relay building, window guards and roof equipment.', position: [-14, 3.1, -9], target: [-5, 1.7, -15], fov: 54 },
    { file: '04-generator-building.png', title: 'Generator building', note: 'Signal-room structure, service-side equipment and wet ground.', position: [17, 3.6, -0.5], target: [9, 1.7, -6], fov: 57 },
    { file: '05-rocky-valley-approach.png', title: 'Rocky valley approach', note: 'Rock shoulders, alpine vegetation and distant mountain layers.', position: [-23, 7, 20], target: [-34, 8, -5], fov: 59 },
    { file: '06-wet-ground-and-vegetation.png', title: 'Wet ground and vegetation', note: 'Close ground-level view of surface colour, water patches and scrub.', position: [17, 2.5, 15], target: [7, 0.35, 6], fov: 55 },
    { file: '07-helicopter-insertion-zone.png', title: 'Helicopter insertion zone', note: 'Landed helicopter and the forward-right insertion area.', position: [17, 5.8, 23], target: [5.5, 2.2, 12.5], fov: 57 },
    { file: '08-squad-formation.png', title: 'Squad formation — player view', note: 'First-person eye-height view of Rook and Elena at their wider gameplay follow distance.', position: [0, 1.68, 21], target: [0, 1.48, 4], fov: 76 },
    { file: '09-vx9-first-person.png', title: 'VX-9 first-person view', note: 'First-person weapon silhouette, proportions and material finish.', position: [0, 1.68, 21], target: [0, 1.55, 4], fov: 76, weapon: true },
    { file: '10-north-mountain-slope.png', title: 'North mountain slope — valley to crest', note: 'Continuous terrain rising from the valley floor through the lower shoulder to the high ridge.', position: [0, 3.2, 42], target: [0, 25, -78], fov: 58 },
    { file: '11-west-mountain-slope.png', title: 'West mountain slope — side profile', note: 'A side profile showing broad gentle faces, steeper cuts and connected slope transitions.', position: [-38, 3.5, 18], target: [-112, 34, 18], fov: 58 },
    { file: '12-relay-station-establishing.png', title: 'High-altitude relay station — establishing view', note: 'The full secured communications campus, surrounding valley and access road.', position: [31, 12, 25], target: [0, 2, -7], fov: 68 },
    { file: '13-motor-pool-and-fuel-yard.png', title: 'Motor pool and power-support yard', note: 'Covered service bay, diesel storage, equipment store and transformer yard.', position: [26, 6, 4], target: [14, 2, -13], fov: 64 },
    { file: '14-workshop-and-gatehouse.png', title: 'Workshop and controlled entrance', note: 'Maintenance workshop, gate arch, station identity sign and security control.', position: [-25, 6, 15], target: [-9, 2, 6], fov: 65 },
    { file: '15-pbr-wet-surface-detail.png', title: 'Photographic wet surfaces and rain ripples', note: 'Close view of asphalt aggregate, the water normal response and expanding rain rings.', position: [-8, 2.1, -1], target: [-10, 0.12, 7], fov: 52 },
    { file: '16-operator-front-view.png', title: 'Rook and Elena — front view', note: 'Front-facing view of both locally loaded rigged operators in the actual insertion formation.', position: [squadCentre.x, 1.55, squadCentre.z - 3.7], target: [squadCentre.x, 0.82, squadCentre.z], fov: 72 },
    { file: '17-rook-skin-and-kit-closeup.png', title: 'Rook — face, camouflage and carried kit', note: 'Close front view of the imported Rook rig to inspect skin material, uniform fabric and equipment response.', position: [squadActors[0].x, 1.12, squadActors[0].z - 1.35], target: [squadActors[0].x, 0.62, squadActors[0].z], fov: 54 },
    { file: '18-elena-skin-and-kit-closeup.png', title: 'Elena — face, camouflage and medical kit', note: 'Close front view of the imported Elena rig to inspect skin material, uniform fabric and carried medical equipment.', position: [squadActors[1].x, 1.12, squadActors[1].z - 1.35], target: [squadActors[1].x, 0.62, squadActors[1].z], fov: 54 }
  ];
  const reviewDir = join(artifacts, 'iron-veil-8.2-visual-review');
  await mkdir(reviewDir, { recursive: true });
  for (const view of reviewViews) {
    const result = await reviewPage.evaluate(view => window.__IRON_VEIL_DEBUG__.captureVisualReviewView(view), {
      position: view.position, target: view.target, fov: view.fov, weapon: view.weapon === true
    });
    assert.equal(result.ok, true, `Could not position the visual-review camera for ${view.title}: ${JSON.stringify(result)}`);
    await reviewPage.waitForTimeout(300);
    await reviewPage.screenshot({ path: join(reviewDir, view.file), type: 'png', timeout: 90000, animations: 'disabled' });
  }
  const galleryHtml = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>IRON VEIL 8.2 — Visual Review Gallery</title>
<style>
:root{color-scheme:dark;font-family:Inter,Segoe UI,Arial,sans-serif;background:#11191d;color:#e7ece9}
body{margin:0;padding:28px}h1{margin:0 0 8px;font-size:28px;letter-spacing:.08em}p{color:#aebbb8;margin:0 0 24px}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:18px}
figure{margin:0;background:#1d292d;border:1px solid #334248;border-radius:10px;overflow:hidden}
img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#182024}
figcaption{padding:12px 14px 14px}strong{display:block;margin-bottom:5px}small{color:#afbfbd;line-height:1.45}
</style></head><body>
<h1>IRON VEIL 8.2 · VISUAL REVIEW</h1>
<p>Automated in-game stills for quick environment, squad and weapon review. These are rendered browser captures, not edited concept art.</p>
<main>
${reviewViews.map(view => `<figure><img src="${view.file}" alt="${view.title}"><figcaption><strong>${view.title}</strong><small>${view.note}</small></figcaption></figure>`).join('')}
</main></body></html>`;
  await writeFile(join(reviewDir, 'index.html'), galleryHtml, 'utf8');
  await writeFile(join(reviewDir, 'README.txt'),
    'IRON VEIL 8.2 visual review gallery\\nOpen index.html in a browser to view all captures.\\nImages are rendered by Chromium with the campaign environment active. Browser rendering is not a substitute for a physical Android GPU/performance test.\\n',
    'utf8');
  await reviewPage.close();
  reviewPage = null;

  console.log(JSON.stringify({
    passed: true,
    dialogueButton: buttonGeometry,
    insertionHandoff: true,
    landedHelicopterVisible: insertionHandoff.helicopterVisible,
    aimControls: aimControlState,
    fireWhileMoving: fireMoveResult,
    mobileControls,
    visualReviewGallery: reviewViews.map(view => view.file),
    environmentVisuals: postInsertionState.environmentDetails,
    weaponVisuals: { detailParts: postInsertionState.vx9DetailParts, materials: postInsertionState.weaponMaterials },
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
  const diagnosticPage = mobilePage || reviewPage || page;
  const diagnosticState = diagnosticPage
    ? await Promise.race([diagnosticPage.evaluate(() => window.__IRON_VEIL_DEBUG__?.getState() || null).catch(() => null), delay(4000).then(() => null)])
    : null;
  if (diagnosticPage) await Promise.race([
    diagnosticPage.screenshot({ path: join(artifacts, mobilePage ? 'iron-veil-8.2-mobile-failure.png' : 'iron-veil-8.1.4-browser-failure.png'), fullPage: false, timeout: 5000 }).catch(() => {}),
    delay(5500)
  ]);
  console.error('Browser diagnostic state:', JSON.stringify(diagnosticState));
  console.error('Mobile diagnostic state:', JSON.stringify(mobilePage ? diagnosticState : null));
  console.error('Browser errors:', JSON.stringify(pageErrors));
  console.error('Failed requests:', JSON.stringify(failedRequests));
  console.error('GLB HTTP responses:', JSON.stringify(glbResponses));
  console.error('Browser smoke test server output:', serverOutput);
  process.exitCode = 1;
} finally {
  if (mobilePage) await mobilePage.close().catch(() => {});
  if (reviewPage) await reviewPage.close().catch(() => {});
  if (browser) await browser.close().catch(() => {});
  server.kill('SIGTERM');
  await rm(dataDir, { recursive: true, force: true });
}
