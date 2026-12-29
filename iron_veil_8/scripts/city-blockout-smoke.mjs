import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const root = resolve(new URL('..', import.meta.url).pathname);
const port = Number(process.env.IRON_VEIL_CITY_TEST_PORT || 17879);
const origin = 'http://127.0.0.1:' + port;
const dataDir = await mkdtemp(join(tmpdir(), 'iron-veil-city-data-'));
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
try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(origin + '/health');
      if (response.ok) { ready = true; break; }
    } catch {}
    await delay(200);
  }
  assert.equal(ready, true, 'City test server did not start. ' + serverOutput);

  browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => pageErrors.push(error.message));
  const failedRequests = [];
  page.on('requestfailed', request => failedRequests.push({ url: request.url(), error: request.failure()?.errorText || 'failed' }));

  const response = await page.goto(origin + '/city-blockout.html?smoke=1', { waitUntil: 'networkidle', timeout: 60000 });
  assert.equal(response?.status(), 200, 'City blockout page did not return HTTP 200.');
  await page.waitForFunction(() => window.__CITY_BLOCKOUT_DEBUG__?.ready === true, undefined, { timeout: 60000 });
  const state = await page.evaluate(() => window.__CITY_BLOCKOUT_DEBUG__.getSnapshot());
  assert.equal(state.mapId, 'CITY-01-KALDAR', 'The wrong city manifest was loaded.');
  assert.equal(state.districts, 9, 'Level 0 must contain all nine city districts.');
  assert.equal(state.streets, 14, 'Level 0 must contain all fourteen planned street segments, including both civic-plaza loop connectors.');
  assert.equal(state.buildings, 18, 'Level 0 must contain all eighteen planned building footprints.');
  assert.equal(state.objectives, 7, 'The campaign/combat objective markers must all be visible.');
  assert.equal(state.plazaShellPresent, false, 'Civic Plaza must remain an open public space, not a building shell.');
  assert.equal(state.plazaPavingPresent, true, 'Civic Plaza must use its dedicated pedestrian paving mesh.');
  assert.ok(state.sceneChildren >= 7, 'The city scene did not build its expected geometry groups.');
  assert.deepEqual(pageErrors, [], 'The city page raised browser runtime errors.');

  await page.screenshot({ path: join(artifactDir, 'city-01-level0-3d-overview.png'), fullPage: true });
  await page.evaluate(() => window.__CITY_BLOCKOUT_DEBUG__.setView('top'));
  await delay(250);
  await page.screenshot({ path: join(artifactDir, 'city-01-level0-topdown-plan.png'), fullPage: true });

  assert.deepEqual(pageErrors, [], 'The city page raised browser runtime errors after the view change.');
  console.log('City Level 0 browser smoke passed:', JSON.stringify(state));
  console.log('City screenshots:', 'artifacts/city-01-level0-3d-overview.png', 'artifacts/city-01-level0-topdown-plan.png');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
  await Promise.race([
    new Promise(resolveExit => server.once('exit', resolveExit)),
    delay(3000)
  ]);
  await rm(dataDir, { recursive: true, force: true });
}
