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
let page;
const pageErrors = [];
const failedRequests = [];
const consoleMessages = [];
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
  page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' || message.type() === 'warning') {
      consoleMessages.push({type:message.type(),text:message.text()});
    }
  });
  page.on('requestfailed', request => failedRequests.push({ url: request.url(), error: request.failure()?.errorText || 'failed' }));

  const response = await page.goto(origin + '/city-blockout.html?smoke=1', { waitUntil: 'networkidle', timeout: 60000 });
  assert.equal(response?.status(), 200, 'City blockout page did not return HTTP 200.');
  await page.waitForFunction(() => window.__CITY_BLOCKOUT_DEBUG__?.ready === true, undefined, { timeout: 60000 });
  await page.waitForFunction(
    () => window.__CITY_BLOCKOUT_DEBUG__?.getSnapshot?.()?.pbr?.status !== 'loading',
    undefined,
    { timeout: 30000 }
  );
  const state = await page.evaluate(() => window.__CITY_BLOCKOUT_DEBUG__.getSnapshot());
  assert.equal(state.mapId, 'CITY-01-KALDAR', 'The wrong city manifest was loaded.');
  assert.equal(state.districts, 9, 'Level 0 must contain all nine city districts.');
  assert.equal(state.streets, 14, 'Level 0 must contain all fourteen planned street segments, including both civic-plaza loop connectors.');
  assert.equal(state.buildings, 18, 'Level 0 must contain all eighteen planned building footprints.');
  assert.equal(state.objectives, 7, 'The campaign/combat objective markers must all be visible.');
  assert.equal(state.props, 90, 'All 90 measured Level 0 props must be rendered.');
  assert.equal(state.coverProps, 61, 'All 61 hard/soft cover pieces must be in the scene.');
  assert.equal(state.colliderProps, 89, 'The viewer must expose 89 collision candidates.');
  assert.equal(state.propDistricts.length, 9, 'Every district must receive ground props.');
  assert.ok(state.propMeshCount >= 100, 'The measured ground-prop meshes did not build.');
  assert.equal(state.propTypes['roadside-car'],8,'Eight kerbside vehicles must render as roadside cover.');
  assert.equal(state.surfaceDetails.crosswalks, 6, 'All six main route junctions must have zebra crossings.');
  assert.ok(state.surfaceDetails.laneDashes >= 20, 'Road centre markings were not generated.');
  assert.ok(state.surfaceDetails.curbSegments >= 20, 'Roadside curb segments were not generated.');
  assert.equal(state.surfaceDetails.depotBayGuides, 6, 'All bus bays need edge guides.');
  assert.equal(state.surfaceDetails.clinicBayOutlines, 4, 'Clinic ambulance apron outline is incomplete.');
  assert.equal(state.surfaceDetails.powerGateHazards, 12, 'Both power-yard gates need hazard hatching.');
  assert.equal(state.surfaceDetails.parkingBayGuides, 6, 'Three parking spaces need bay guides.');
  assert.equal(state.architectureDetails.buildingsDetailed, 16, 'All 16 enclosed Level 0 buildings must receive façade details.');
  assert.ok(state.architectureDetails.windows >= 400, 'Multi-storey, multi-side façade windows are missing.');
  assert.ok(state.architectureDetails.windowFrameElements >= 2000, 'Window surrounds and mullions are incomplete.');
  assert.ok(state.architectureDetails.floorBands >= 100, 'Floor-band detailing is missing.');
  assert.equal(state.architectureDetails.balconies, 8, 'Both apartment blocks must have four upper-floor balconies each.');
  assert.ok(state.architectureDetails.marketAwnings >= 10, 'Old Market shopfront awnings are missing.');
  assert.ok(state.architectureDetails.roofUtilityUnits >= 20, 'Roof utility units must be present across the city.');
  assert.equal(state.architectureDetails.visualOnly, true, 'Façade dressing must stay visual-only.');
  assert.equal(state.pbr.status, 'loaded', 'The review city must load real locally vendored CC0 PBR maps.');
  assert.equal(state.pbr.mapsLoaded, 9, 'Asphalt, wall concrete and concrete pavement each need color, normal and roughness maps.');
  assert.ok(state.pbr.asphaltMaterials >= 3, 'Road, alley and road-repair materials must use asphalt PBR.');
  assert.ok(state.pbr.wallMaterials >= 9, 'All nine district-tinted building materials must use board-formed concrete PBR.');
  assert.ok(state.pbr.pavementMaterials >= 13, 'Ground, district pads, sidewalks, props and curbs must use concrete pavement PBR.');
  assert.equal(state.weatheringDetails.buildingsWeathered, 16, 'All enclosed buildings must receive weathering overlays.');
  assert.equal(state.weatheringDetails.facadeSides, 64, 'Every enclosed building facade must receive a weathering layer.');
  assert.equal(state.weatheringDetails.visualOnly, true, 'Weathering must remain decorative and non-collidable.');
  assert.equal(state.plazaShellPresent, false, 'Civic Plaza must remain an open public space, not a building shell.');
  assert.equal(state.plazaPavingPresent, true, 'Civic Plaza must use its dedicated pedestrian paving mesh.');
  assert.ok(state.sceneChildren >= 7, 'The city scene did not build its expected geometry groups.');
  assert.deepEqual(pageErrors, [], 'The city page raised browser runtime errors.');

  await page.screenshot({ path: join(artifactDir, 'city-01-level0-3d-overview.png'), fullPage: true });
  await page.evaluate(() => window.__CITY_BLOCKOUT_DEBUG__.setView('top'));
  await delay(250);
  await page.screenshot({ path: join(artifactDir, 'city-01-level0-topdown-plan.png'), fullPage: true });

  await page.evaluate(() => {
    document.body.classList.add('review-closeup');
    window.__CITY_BLOCKOUT_DEBUG__.setReviewLayers({labels:false,routes:false,objectives:false});
  });
  const districtViews = [
    { file: 'city-01-level0-market-cover.png', camera: [-112,18,-60], target: [-123,0,-90] },
    { file: 'city-01-level0-depot-cover.png', camera: [-158,25,-63], target: [-122,0,-40] },
    { file: 'city-01-level0-clinic-cover.png', camera: [164,19,74], target: [133,0,42] },
    { file: 'city-01-level0-warehouse-cover.png', camera: [-54,24,151], target: [-80,0,116] },
    { file: 'city-01-level0-power-yard-cover.png', camera: [0,39,160], target: [0,0,112] },
    { file: 'city-01-level0-parking-cover.png', camera: [124,18,61], target: [124,0,89] }
  ];
  for (const view of districtViews) {
    await page.evaluate(({camera,target}) => {
      window.__CITY_BLOCKOUT_DEBUG__.setFocus(camera,target);
    }, view);
    await delay(250);
    await page.screenshot({ path: join(artifactDir, view.file), fullPage: true });
  }

  const facadeViews = [
    { file: 'city-01-level0-facade-market.png', camera: [-130, 13, -87], target: [-123, 4, -99] },
    { file: 'city-01-level0-facade-apartments.png', camera: [153, 18, -82], target: [123, 5, -96] },
    { file: 'city-01-level0-facade-clinic.png', camera: [151, 14, 30], target: [120, 4, 15] }
  ];
  for (const view of facadeViews) {
    await page.evaluate(({camera,target}) => window.__CITY_BLOCKOUT_DEBUG__.setFocus(camera,target), view);
    await delay(300);
    await page.screenshot({ path: join(artifactDir, view.file), fullPage: true });
  }

  await page.evaluate(() => window.__CITY_BLOCKOUT_DEBUG__.setFocus([-180,60,-25],[-92,0,-70]));
  await delay(300);
  await page.screenshot({ path: join(artifactDir, 'city-01-level0-pbr-road-surface.png'), fullPage: true });

  assert.deepEqual(pageErrors, [], 'The city page raised browser runtime errors after the view change.');
  console.log('City Level 0 browser smoke passed:', JSON.stringify(state));
  console.log('City screenshots:', 'artifacts/city-01-level0-3d-overview.png', 'artifacts/city-01-level0-topdown-plan.png');
} catch (error) {
  console.error(error);
  console.error('Kaldar browser page errors:',JSON.stringify(pageErrors));
  console.error('Kaldar browser console messages:',JSON.stringify(consoleMessages));
  console.error('Kaldar failed requests:',JSON.stringify(failedRequests));
  if(page) await page.screenshot({path:join(artifactDir,'city-01-level0-startup-failure.png'),fullPage:true}).catch(()=>{});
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
