import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const root = resolve(new URL('..', import.meta.url).pathname);
const port = Number(process.env.IRON_VEIL_PROP_TEST_PORT || 17882);
const origin = 'http://127.0.0.1:' + port;
const dataDir = await mkdtemp(join(tmpdir(), 'iron-veil-prop-lab-'));
const artifactDir = resolve(root, 'artifacts');
await mkdir(artifactDir, { recursive: true });

const server = spawn(process.execPath, ['server.js'], {
  cwd: root,
  env: { ...process.env, PORT: String(port), DATA_DIR: dataDir },
  stdio: ['ignore', 'pipe', 'pipe']
});
let serverOutput = '';
server.stdout.on('data', chunk => { serverOutput += chunk.toString(); });
server.stderr.on('data', chunk => { serverOutput += chunk.toString(); });

let browser;
const pageErrors = [];
const failedRequests = [];
try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(origin + '/health');
      if (response.ok) { ready = true; break; }
    } catch {}
    await delay(200);
  }
  assert.equal(ready, true, 'Street-prop lab server did not start. ' + serverOutput);

  browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader']
  });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('requestfailed', request => failedRequests.push({
    url: request.url(),
    error: request.failure()?.errorText || 'failed'
  }));

  const response = await page.goto(origin + '/street-prop-lab.html?smoke=1', {
    waitUntil: 'networkidle',
    timeout: 120000
  });
  assert.equal(response?.status(), 200, 'Street-prop lab did not return HTTP 200.');
  await page.waitForFunction(() => window.__IRON_VEIL_STREET_PROP_LAB__?.snapshot().ready === true,
    undefined, { timeout: 90000 });

  const state = await page.evaluate(() => window.__IRON_VEIL_STREET_PROP_LAB__.snapshot());
  assert.equal(state.expectedImportedAssets, 8, 'The curated CC0 collection should contain eight imported models.');
  assert.equal(state.loadedAssets, 8, 'Every imported prop must load in the local viewer.');
  assert.equal(state.slotCount, 10, 'Eight imported assets and two authored prop groups must be present.');
  assert.equal(state.authoredProceduralGroups, 2, 'Bollards and the market stall must be authored in the review kit.');
  assert.ok(state.meshes >= 20, 'The prop kit must contain a useful set of renderable meshes.');
  assert.ok(state.triangles >= 90000, 'The imported street-prop geometry appears incomplete.');
  assert.deepEqual(state.models.map(model => model.id).sort(), [
    'concrete_road_barrier_02',
    'metal_trash_can',
    'plastic_crate_01',
    'portable_generator',
    'round_wooden_table_01',
    'utility_box_02',
    'wicker_basket_01',
    'wooden_crate_01'
  ].sort(), 'The model catalogue must include the selected prop set.');
  assert.ok(state.models.every(model => model.loaded && model.meshes > 0 && model.triangles > 0),
    'Every imported prop must report non-empty geometry.');
  assert.ok(state.models.every(model => model.materials > 0 &&
    ['x', 'y', 'z'].every(axis => model.dimensionsM[axis] > 0) &&
    ['x', 'y', 'z'].every(axis => model.sourceDimensionsM[axis] > 0)),
    'Every imported prop must report source/display dimensions and material counts.');

  for (const model of state.models) {
    const filename = model.id + '_1k.gltf';
    const modelResponse = await page.request.get(origin + '/assets/environment/street_prop_kit/' + model.id + '/' + filename);
    assert.equal(modelResponse.status(), 200, 'Missing local GLTF: ' + model.id);
    assert.ok((modelResponse.headers()['content-type'] || '').includes('model/gltf+json'),
      'GLTF must be served as model/gltf+json: ' + model.id);
    const gltf = await modelResponse.json();
    assert.equal(gltf.asset?.version, '2.0', 'Every imported file must use glTF 2.0: ' + model.id);
  }

  await page.screenshot({ path: join(artifactDir, 'kaldar-street-prop-review.png'), fullPage: false });
  const focusResults = [];
  const detailCapturePaths = [];
  for (let index = 0; index < 8; index++) {
    await page.locator('#catalog .asset-card').nth(index).click();
    const focusedAsset = await page.evaluate(() => window.__IRON_VEIL_STREET_PROP_LAB__.snapshot());
    assert.equal(focusedAsset.focusedSlot, index, 'Catalogue selection should focus slot ' + index + '.');
    assert.equal(focusedAsset.focusedModel?.id, state.models[index].id,
      'Focused model data must match the selected imported prop.');
    assert.ok(focusedAsset.focusedModel?.materials > 0, 'Focused imported asset must expose material inspection data.');
    assert.ok(focusedAsset.focusedModel?.dimensionsM?.y > 0, 'Focused imported asset must expose physical dimensions.');
    assert.ok(Array.isArray(focusedAsset.focusedPosition) && focusedAsset.focusedPosition.length === 3,
      'Focused asset must expose its review-stage world position.');
    assert.ok(Array.isArray(focusedAsset.focusedCenter) && focusedAsset.focusedCenter.length === 3,
      'Inspection camera target must be centred on the selected model bounds: ' + focusedAsset.focusedTitle);
    assert.ok(focusedAsset.focusedProjection?.visible === true,
      'The full selected model bounds must remain inside the camera frame: ' + focusedAsset.focusedTitle);

    // Confirm the measured bounds are in the selected holder's actual world position.
    // The imported models are normalized around their slot's X/Z origin during loading.
    assert.ok(Math.abs(focusedAsset.focusedCenter[0] - focusedAsset.focusedPosition[0]) < 0.01,
      'World-space model centre must follow its selected slot on X: ' + focusedAsset.focusedTitle);
    assert.ok(Math.abs(focusedAsset.focusedCenter[2] - focusedAsset.focusedPosition[2]) < 0.01,
      'World-space model centre must follow its selected slot on Z: ' + focusedAsset.focusedTitle);

    // The geometric centre must project onto the camera target, and the projected
    // silhouette envelope must stay near the middle rather than merely fit somewhere on-screen.
    assert.ok(Math.abs(focusedAsset.focusedProjection.centerX) <= 0.06 &&
      Math.abs(focusedAsset.focusedProjection.centerY) <= 0.06,
      'Selected model centre must sit at the viewport centre: ' + focusedAsset.focusedTitle +
      ' (' + focusedAsset.focusedProjection.centerX + ', ' + focusedAsset.focusedProjection.centerY + ').');
    assert.ok(Math.abs(focusedAsset.focusedProjection.boundsCenterX) <= 0.20 &&
      Math.abs(focusedAsset.focusedProjection.boundsCenterY) <= 0.20,
      'Projected model bounds must be centred in the screenshot: ' + focusedAsset.focusedTitle);

    const projectedFill = Math.max(
      focusedAsset.focusedProjection.widthFraction,
      focusedAsset.focusedProjection.heightFraction
    );
    assert.ok(projectedFill >= 0.20 && projectedFill <= 0.90,
      'The selected prop should occupy a useful, non-clipped share of the viewport: ' +
      focusedAsset.focusedTitle + ' (' + projectedFill + ').');
    const panelTitle = await page.locator('#inspect-title').textContent();
    assert.equal(panelTitle, focusedAsset.focusedTitle, 'Inspector panel title must match selected prop.');
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const detailCapture = join(artifactDir, 'kaldar-street-prop-detail-' + state.models[index].id + '.png');
    await page.screenshot({ path: detailCapture, fullPage: false });
    detailCapturePaths.push(detailCapture);
    focusResults.push({
      index,
      title: focusedAsset.focusedTitle,
      dimensionsM: focusedAsset.focusedModel.dimensionsM,
      materials: focusedAsset.focusedModel.materials,
      projectedBounds: focusedAsset.focusedProjection,
      render: focusedAsset.render,
      screenshot: detailCapture
    });
  }
  assert.equal(detailCapturePaths.length, 8, 'Every imported prop must have an individual close-up capture.');
  for (const capturePath of detailCapturePaths) {
    assert.ok((await stat(capturePath)).size > 0, 'A prop close-up capture must not be empty: ' + capturePath);
  }

  const focused = await page.evaluate(() => window.__IRON_VEIL_STREET_PROP_LAB__.snapshot());
  assert.ok(Math.abs(focused.cameraTarget[2] - 5) < 0.01, 'Focus camera should move to the final selected prop station.');
  assert.ok(focused.render.calls > 0 && focused.render.triangles > 0, 'Renderer performance counters should be available.');

  const filterChecks = [
    ['security', 1],
    ['utility', 2],
    ['market', 5],
    ['street', 2],
    ['all', 10]
  ];
  for (const [filter, expectedVisible] of filterChecks) {
    await page.locator('[data-filter="' + filter + '"]').click();
    const result = await page.evaluate(() => window.__IRON_VEIL_STREET_PROP_LAB__.snapshot().filterState);
    assert.equal(result.visibleSlots, expectedVisible, 'Incorrect scene filter count for ' + filter);
    assert.equal(result.visibleCards, expectedVisible, 'Incorrect catalogue filter count for ' + filter);
  }

  assert.deepEqual(pageErrors, [], 'Street-prop lab reported browser exceptions.');
  assert.deepEqual(failedRequests, [], 'Street-prop lab reported failed network requests.');
  console.log(JSON.stringify({ ok: true, state, focused: { title: focused.focusedTitle, slot: focused.focusedSlot }, focusResults, filters: filterChecks, browserErrors: pageErrors }));
} catch (error) {
  console.error(error);
  console.error('Street-prop lab server output:', serverOutput);
  console.error('Browser errors:', JSON.stringify(pageErrors));
  console.error('Failed requests:', JSON.stringify(failedRequests));
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
  await rm(dataDir, { recursive: true, force: true });
}
