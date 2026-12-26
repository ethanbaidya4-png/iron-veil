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
const dataDir = await mkdtemp(join(tmpdir(), 'iron-veil-813-data-'));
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
  assert.equal(health.version, '8.1.4-prototype', 'Static server is not serving the expected 8.1.4 build.');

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
  for (let line = 1; line < 7; line++) {
    await continueButton.focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(expected => window.__IRON_VEIL_DEBUG__?.getState().dialogueLine === expected || window.__IRON_VEIL_DEBUG__?.getState().dialogueVisible === false, line + 1, { timeout: 3000 });
  }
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
  assert.ok(postInsertionState.squad.every(actor => actor.weaponAttached && actor.weaponVisible), 'Expected both rigged operators to show their rifle at the right-hand position.');
  assert.ok(postInsertionState.squad.every(actor => actor.modelHeight && actor.modelHeight <= 1.62), 'Squad models must use the reduced in-game heights.');
  assert.ok(postInsertionState.squad.every(actor => actor.weaponPosition && actor.weaponPosition[1] <= 1.72 && actor.weaponGripMode !== 'unknown'), 'Squad rifles must stay at a plausible weapon-ready height.');
  assert.ok(postInsertionState.squad.every(actor => Math.abs(actor.weaponPosition[0]) < 0.2), 'Squad rifles must sit near the operator centreline.');

  const aimControlState = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.testAimHold());
  assert.equal(aimControlState.held, true, 'Holding the right mouse button must engage ADS.');
  assert.equal(aimControlState.released, true, 'Releasing the right mouse button must disengage ADS.');

  // Exercise the first combat encounter and confirm that the squad actually supports Alex.
  await page.evaluate(() => window.__IRON_VEIL_DEBUG__.startSmokeAmbush());
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state?.dialogueVisible === true && state.dialogueLineCount === 3;
  }, undefined, { timeout: 5000 });
  for (let line = 0; line < 3; line++) {
    await continueButton.focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(expected => {
      const state = window.__IRON_VEIL_DEBUG__?.getState();
      return state && (state.dialogueLine === expected || (expected === 3 && state.dialogueVisible === false));
    }, line + 1, { timeout: 3000 });
  }
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState();
    return state?.campaignStage === 3 && state.aliveEnemies === 4;
  }, undefined, { timeout: 5000 });
  await page.waitForFunction(() => (window.__IRON_VEIL_DEBUG__?.getState().squadSupportShots || 0) > 0, undefined, { timeout: 25000 });

  const fireMoveResult = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.runFireMoveTest());
  assert.equal(fireMoveResult.mouseHeld, true, 'The left mouse button must set the continuous-fire input.');
  assert.ok(fireMoveResult.ammoAfter <= fireMoveResult.ammoBefore - 3, 'Holding the left mouse button must fire repeatedly.');
  assert.ok(fireMoveResult.zAfter < fireMoveResult.zBefore - 0.3, 'The player must continue moving while the left mouse button is held to fire.');

  const finalState = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.getState());
  assert.ok(finalState.squadSupportShots > 0, 'Expected at least one squad support shot during the ambush.');
  assert.ok(finalState.squad.some(actor => actor.ammo < 24), 'Expected a companion rifle magazine to decrease during combat.');
  assert.deepEqual(pageErrors, [], 'Browser console/page errors were reported.');

  await page.screenshot({ path: join(artifacts, 'iron-veil-8.1.4-browser-smoke.png'), fullPage: false });
  console.log(JSON.stringify({
    passed: true,
    dialogueButton: buttonGeometry,
    insertionHandoff: true,
    landedHelicopterVisible: insertionHandoff.helicopterVisible,
    aimControls: aimControlState,
    fireWhileMoving: fireMoveResult,
    localSquadAssets: postInsertionState.squad.map(actor => ({ name: actor.name, modelHeight: actor.modelHeight, assetSource: actor.assetSource, weaponAttached: actor.weaponAttached, weaponVisible: actor.weaponVisible, weaponGripMode: actor.weaponGripMode, weaponPosition: actor.weaponPosition })),
    combatEncounter: { aliveEnemies: finalState.aliveEnemies, squadSupportShots: finalState.squadSupportShots, squadAmmo: finalState.squad.map(actor => ({ name: actor.name, ammo: actor.ammo, targeting: actor.targeting })) },
    campaignActive: finalState.campaignActive,
    screenshot: 'artifacts/iron-veil-8.1.4-browser-smoke.png'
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
  if (browser) await browser.close().catch(() => {});
  server.kill('SIGTERM');
  await rm(dataDir, { recursive: true, force: true });
}
