import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const root = resolve(new URL('..', import.meta.url).pathname);
const port = Number(process.env.IRON_VEIL_VISUAL_TEST_PORT || 17881);
const origin = 'http://127.0.0.1:' + port;
const dataDir = await mkdtemp(join(tmpdir(), 'iron-veil-visual-lab-'));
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
  assert.equal(ready, true, 'Visual lab server did not start. ' + serverOutput);

  browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('requestfailed', request => failedRequests.push({
    url: request.url(),
    error: request.failure()?.errorText || 'failed'
  }));

  const response = await page.goto(origin + '/visual-quality-lab.html?smoke=1', {
    waitUntil: 'networkidle',
    timeout: 90000
  });
  assert.equal(response?.status(), 200, 'Visual quality lab did not return HTTP 200.');
  await page.waitForFunction(() => window.__IRON_VEIL_VISUAL_LAB__?.ready === true, undefined, { timeout: 45000 });

  const state = await page.evaluate(() => window.__IRON_VEIL_VISUAL_LAB__.snapshot());
  assert.ok(state.sceneMeshes >= 150, 'Visual scene needs a meaningful amount of authored geometry: ' + JSON.stringify(state));
  assert.ok(state.pbrMaterials >= 3, 'Expected at least three procedurally textured PBR material sets.');
  assert.ok(state.generatedTextures >= 9, 'Expected albedo, roughness and normal maps for each PBR material.');
  assert.ok(state.mappedPbrMaterials >= 3, 'PBR materials must bind albedo, roughness and normal maps.');
  assert.equal(state.pbrMapsLoaded, 6, 'Both Poly Haven surface assets must load color, normal and roughness maps.');
  assert.equal(state.materialSource, 'Poly Haven CC0 1K JPEG surface maps');
  assert.equal(state.marketBuildings, 6, 'Six market facades must be present.');
  assert.equal(state.shopSigns, 6, 'All six storefront signs must be present.');
  assert.equal(state.streetLights, 8, 'The scene must contain eight practical street lights.');
  assert.equal(state.puddles, 6, 'The wet-street test must contain six reflective surface accents.');
  assert.equal(state.shadowsEnabled, true, 'Shadow mapping must be enabled.');
  assert.equal(state.library, 'Three.js 0.160.0 local npm dependency');
  assert.equal(state.authoredModel.loaded, true, 'Poly Haven Street Lamp 01 must load locally.');
  assert.ok(state.authoredModel.meshes >= 1, 'Street Lamp 01 must contain renderable meshes.');
  assert.ok(state.authoredModel.triangles >= 25000, 'Expected the detailed street lamp to exceed 25k triangles.');
  assert.ok(Math.abs(state.authoredModel.size[0] - 0.704) < 0.2, 'Unexpected street lamp width: ' + state.authoredModel.size);
  assert.ok(Math.abs(state.authoredModel.size[1] - 3.871) < 0.2, 'Unexpected street lamp height: ' + state.authoredModel.size);
  assert.ok(Math.abs(state.authoredModel.size[2] - 0.386) < 0.2, 'Unexpected street lamp depth: ' + state.authoredModel.size);

  for (const assetId of ['Asphalt01', 'Concrete']) {
    for (const mapName of ['Color', 'NormalGL', 'Roughness']) {
      const textureResponse = await page.request.get(origin + '/assets/surfaces/' + assetId + '_' + mapName + '.jpg');
      assert.equal(textureResponse.status(), 200, 'Missing vendored CC0 map: ' + assetId + ' ' + mapName);
      assert.ok((textureResponse.headers()['content-type'] || '').includes('image/jpeg'),
        'CC0 map must be served as image/jpeg: ' + assetId + ' ' + mapName);
    }
  }

  const lampResponse = await page.request.get(origin + '/assets/environment/street_lamp_01/street_lamp_01_1k.gltf');
  assert.equal(lampResponse.status(), 200, 'The vendored Street Lamp 01 glTF must be served locally.');
  assert.ok((lampResponse.headers()['content-type'] || '').includes('model/gltf+json'),
    'Street Lamp 01 glTF must be served with model/gltf+json MIME type.');
  const lampDocument = await lampResponse.json();
  assert.equal(lampDocument.asset?.version, '2.0', 'Street Lamp 01 must be glTF 2.0.');

  const engineResponse = await page.request.get(origin + '/node_modules/three/build/three.module.js');
  assert.equal(engineResponse.status(), 200, 'The pinned Three.js module must be served locally.');
  const engineType = engineResponse.headers()['content-type'] || '';
  assert.ok(engineType.includes('javascript'), 'Local Three.js module must be served with a JavaScript MIME type.');

  await page.screenshot({ path: join(artifactDir, 'kaldar-visual-quality-lab.png'), fullPage: false });
  await page.click('#toggle-authored');
  const authoredState = await page.evaluate(() => window.__IRON_VEIL_VISUAL_LAB__.snapshot());
  assert.equal(authoredState.authoredMode, true, 'Street-lamp review mode did not activate.');
  assert.equal(authoredState.authoredVisible, true, 'The imported street-lamp model should be visible in review mode.');
  assert.equal(authoredState.proceduralVisible, false, 'Procedural street geometry should be hidden during model review.');
  assert.equal(authoredState.studioLightingVisible, true, 'Neutral studio lighting must be enabled for the model review.');
  assert.equal(authoredState.sceneFogEnabled, false, 'Kaldar evening fog must be disabled during close-up asset review.');
  await page.waitForTimeout(250);
  await page.screenshot({ path: join(artifactDir, 'kaldar-polyhaven-street-lamp-review.png'), fullPage: false });
  await page.click('#toggle-authored');
  const restoredState = await page.evaluate(() => window.__IRON_VEIL_VISUAL_LAB__.snapshot());
  assert.equal(restoredState.authoredMode, false, 'Procedural Kaldar preview was not restored.');
  assert.equal(restoredState.studioLightingVisible, false, 'Asset studio lighting should turn off when returning to Kaldar.');

  await page.click('#toggle-wet');
  const dryState = await page.evaluate(() => window.__IRON_VEIL_VISUAL_LAB__.snapshot());
  assert.equal(dryState.wetSurfaceVisible, false, 'Wet-surface control did not hide puddles.');
  await page.click('#toggle-lights');
  const unlitState = await page.evaluate(() => window.__IRON_VEIL_VISUAL_LAB__.snapshot());
  assert.equal(unlitState.practicalLightsVisible, false, 'Practical-light control did not disable the lighting group.');

  assert.deepEqual(pageErrors, [], 'Visual lab reported browser exceptions.');
  assert.deepEqual(failedRequests, [], 'Visual lab reported failed network requests.');
  console.log(JSON.stringify({ ok: true, state, drySurfaceControl: true, practicalLightControl: true }));
} catch (error) {
  console.error(error);
  console.error('Visual lab server output:', serverOutput);
  console.error('Browser errors:', JSON.stringify(pageErrors));
  console.error('Failed requests:', JSON.stringify(failedRequests));
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
  await rm(dataDir, { recursive: true, force: true });
}
