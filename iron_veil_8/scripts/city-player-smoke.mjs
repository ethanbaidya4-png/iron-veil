import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const root = resolve(new URL('..', import.meta.url).pathname);
const port = Number(process.env.IRON_VEIL_CITY_PLAYER_TEST_PORT || 17880);
const origin = 'http://127.0.0.1:' + port;
const dataDir = await mkdtemp(join(tmpdir(), 'iron-veil-city-player-'));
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
try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(origin + '/health');
      if (response.ok) { ready = true; break; }
    } catch {}
    await delay(200);
  }
  assert.equal(ready, true, 'City player test server did not start. ' + serverOutput);

  browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader']
  });
  page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('requestfailed', request => failedRequests.push({
    url: request.url(),
    error: request.failure()?.errorText || 'failed'
  }));

  const response = await page.goto(origin + '/index.html?smoke=1', {
    waitUntil: 'networkidle',
    timeout: 90000
  });
  assert.equal(response?.status(), 200, 'IRON VEIL game page did not return HTTP 200.');
  await page.waitForFunction(
    () => window.__IRON_VEIL_DEBUG__?.ready === true,
    undefined,
    { timeout: 90000 }
  );

  await page.selectOption('#map-select', 'kaldar');
  await page.waitForFunction(
    () => window.__IRON_VEIL_DEBUG__?.getState()?.map === 'kaldar',
    undefined,
    { timeout: 30000 }
  );
  await page.click('#deploy');
  await page.waitForFunction(() => {
    const state = window.__IRON_VEIL_DEBUG__?.getState?.();
    return state?.map === 'kaldar' && state.active === true && state.kaldar?.props === 90;
  }, undefined, { timeout: 30000 });
  await page.waitForFunction(() =>
    window.__IRON_VEIL_DEBUG__?.getState?.()?.kaldar?.pbr?.status === 'loaded',
    undefined,
    { timeout: 30000 }
  );

  const before = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.getState());
  assert.equal(before.map, 'kaldar', 'The live controller did not select Kaldar.');
  assert.equal(before.active, true, 'The live player controller did not deploy.');
  assert.equal(before.kaldar?.districts, 9, 'Kaldar must load all nine districts.');
  assert.equal(before.kaldar?.streets, 14, 'Kaldar must load the 14-segment road network.');
  assert.equal(before.kaldar?.buildings, 18, 'Kaldar must load all 18 building shells.');
  assert.equal(before.kaldar?.props, 90, 'Kaldar must load all 90 placed Level 0 props.');
  assert.equal(before.kaldar?.collidableProps, 89, '89 props must supply collision rectangles.');
  assert.equal(before.kaldar?.architectureDetails?.buildingsDetailed, 16,
    'The live Kaldar environment must use the 16-building façade-detail pass.');
  assert.ok(before.kaldar?.architectureDetails?.windows >= 400,
    'The live Kaldar scene is missing the multi-side façade window layer.');
  assert.equal(before.kaldar?.architectureDetails?.balconies, 8,
    'The playable apartment blocks must use the reviewed balcony detailing.');
  assert.equal(before.kaldar?.architectureDetails?.visualOnly, true,
    'Architecture dressing must not register as collision or hitscan cover.');
  assert.equal(before.kaldar?.marketStreetscape?.visualOnly, true,
    'Old Market awnings and window finishes must remain visual-only.');
  assert.equal(before.kaldar?.marketStreetscape?.marketBuildings, 3,
    'The Old Market finish must dress all three D01 market buildings.');
  assert.ok(before.kaldar?.marketStreetscape?.awningBays >= 12,
    'The market shopfronts are missing their striped awning bays.');
  assert.ok(before.kaldar?.marketStreetscape?.awningStripeInstances >= 84,
    'The Old Market awning textile is not sufficiently segmented.');
  assert.ok(before.kaldar?.marketStreetscape?.awningValanceInstances >= 84,
    'The awning front valances are missing.');
  assert.ok(before.kaldar?.marketStreetscape?.warmWindowPanels +
    before.kaldar?.marketStreetscape?.coolWindowPanels >= 4,
    'The market shopfronts need a small number of illuminated window infills.');
  assert.equal(before.kaldar?.marketStreetscape?.shopLightStrips,
    before.kaldar?.marketStreetscape?.awningBays,
    'Each market awning bay must receive one continuous practical shop-light strip.');
  assert.ok(before.kaldar?.marketStreetscape?.instanceBatches <= 7,
    'The Old Market finish must stay within its instancing batch budget.');
  assert.equal(before.kaldar?.marketStreetscape?.colliderCount, 0,
    'Visual market dressing must not create player collision rectangles.');
  assert.equal(before.kaldar?.marketStreetscape?.hitscanSolidCount, 0,
    'Visual market dressing must not create hitscan blockers.');
  assert.equal(before.kaldar?.pbr?.status, 'loaded',
    'The actual playable Kaldar environment must load its CC0 PBR maps.');
  assert.equal(before.kaldar?.pbr?.mapsLoaded, 9,
    'The live city must load Asphalt 01, wall Concrete and Concrete Pavement color/normal/roughness maps.');
  assert.ok(before.kaldar?.pbr?.asphaltMaterials >= 3,
    'Playable roads, alleys and repair patches must use asphalt PBR.');
  assert.ok(before.kaldar?.pbr?.wallMaterials >= 9,
    'Playable building shells must use the separate board-formed concrete PBR set.');
  assert.ok(before.kaldar?.pbr?.pavementMaterials >= 13,
    'Playable ground, sidewalks, props and curbs must use concrete pavement PBR.');
  assert.equal(before.kaldar?.weatheringDetails?.buildingsWeathered, 16,
    'All 16 enclosed playable buildings must have weathering.');
  assert.equal(before.kaldar?.weatheringDetails?.facadeSides, 64,
    'All four facade sides of each enclosed building must be dressed.');
  assert.equal(before.kaldar?.weatheringDetails?.visualOnly, true,
    'Weathering decals must remain visual-only.');
  assert.equal(before.kaldar?.surfaceDetails?.crosswalks, 6, 'Live Kaldar needs six marked main-route crossings.');
  assert.equal(before.kaldar?.surfaceDetails?.clinicBayOutlines, 4, 'Live clinic bay markings are missing.');
  assert.equal(before.kaldar?.surfaceDetails?.powerGateHazards, 12, 'Live power-yard gate markings are missing.');

  await page.screenshot({
    path: join(artifactDir, 'city-01-player-kaldar-insertion.png'),
    fullPage: false
  });

  const marketStreetscapePose = await page.evaluate(() =>
    window.__IRON_VEIL_DEBUG__.setKaldarReviewPose({
      x: -92, z: -91, direction: 'west', showWeapon: false
    })
  );
  assert.equal(marketStreetscapePose.ok, true,
    'Could not position the player-eye camera for the Old Market environment review.');
  await delay(220);
  await page.screenshot({
    path: join(artifactDir, 'city-01-player-market-streetscape.png'),
    fullPage: false
  });
  await page.evaluate(() =>
    window.__IRON_VEIL_DEBUG__.setKaldarReviewPose({
      x: 0, z: 144, direction: 'north', showWeapon: true
    })
  );

  await page.keyboard.down('w');
  let keyboardAudit;
  try{
    keyboardAudit=await page.evaluate(()=>window.__IRON_VEIL_DEBUG__.runKaldarKeyboardMovementAudit());
  }finally{
    await page.keyboard.up('w');
  }
  assert.equal(keyboardAudit.ok,true,'Playable Kaldar encounter did not respond to real desktop W-key movement: '+JSON.stringify(keyboardAudit));
  assert.ok(keyboardAudit.distance>=2.5,'The real keyboard event did not move the player far enough: '+JSON.stringify(keyboardAudit));
  console.log('Kaldar playable encounter keyboard movement:',JSON.stringify(keyboardAudit));
  await page.evaluate(() => window.__IRON_VEIL_DEBUG__.setKaldarReviewPose({x:0,z:144,direction:'north',showWeapon:true}));

  const sightlineAudit = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.runKaldarSightlineAudit());
  assert.equal(sightlineAudit.ok, true, 'Kaldar eye-height sightline raycast failed: ' + JSON.stringify(sightlineAudit));
  assert.equal(sightlineAudit.samples.length, 18, 'Sightline audit must sample six stations on each primary route.');
  assert.ok(sightlineAudit.flankRaysBlockedWithin60m >= 14, 'Roadside hard cover must interrupt flank sightlines within 60 m.');
  assert.equal(sightlineAudit.rays, 90, 'Sightline audit must cast five forward-cone rays at every station.');
  const sightlineViews = [
    {file:'city-01-sightline-central-north.png',x:0,z:0,direction:'north'},
    {file:'city-01-sightline-central-south.png',x:0,z:0,direction:'south'},
    {file:'city-01-sightline-west-north.png',x:-92,z:0,direction:'north'},
    {file:'city-01-sightline-west-south.png',x:-92,z:0,direction:'south'},
    {file:'city-01-sightline-east-north.png',x:92,z:0,direction:'north'},
    {file:'city-01-sightline-east-south.png',x:92,z:0,direction:'south'}
  ];
  for (const view of sightlineViews) {
    const pose=await page.evaluate(({x,z,direction})=>window.__IRON_VEIL_DEBUG__.setKaldarReviewPose({x,z,direction,showWeapon:false}),view);
    assert.equal(pose.ok,true,'Could not set player-eye-level sightline camera: '+JSON.stringify(view));
    await delay(180);
    await page.screenshot({path:join(artifactDir,view.file),fullPage:false});
  }
  const combatAudit = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.runKaldarCombatReadabilityAudit());
  assert.equal(combatAudit.ok, true, 'Kaldar cover/objective readability audit failed: ' + JSON.stringify(combatAudit));
  assert.equal(combatAudit.coverVehicleCount, 8, 'All eight roadside vehicles must be evaluated as cover.');
  assert.equal(combatAudit.directionChecks, 32, 'Each vehicle must be checked from four lateral directions.');
  assert.equal(combatAudit.heightRayChecks, 64, 'Standing and crouched eye rays must be checked from each vehicle approach.');
  assert.deepEqual(combatAudit.failedCoverProbes, [], 'A vehicle cover probe was inaccessible or failed to block both player eye heights.');
  assert.deepEqual(combatAudit.headGlitchPositions, [], 'A crouch-blocked / standing-visible vehicle head-glitch position was detected.');
  assert.equal(combatAudit.objectiveApproaches.length, 3, 'Market, Civic Plaza and Clinic approaches must be reviewed.');
  for (const objective of combatAudit.objectiveApproaches) {
    assert.ok(objective.walkableApproaches >= 2, objective.name + ' must have at least two walkable approaches.');
    assert.ok(objective.clearApproaches >= 1, objective.name + ' must expose at least one clear eye-height approach.');
  }
  const objectiveViews = [
    {file:'city-01-sightline-objective-market-west.png',x:-92,z:-91,direction:'west'},
    {file:'city-01-sightline-objective-market-secondary.png',x:-130,z:-70,direction:'north-east'},
    {file:'city-01-sightline-objective-civic-north.png',x:0,z:-38,direction:'south'},
    {file:'city-01-sightline-objective-civic-south.png',x:0,z:38,direction:'north'},
    {file:'city-01-sightline-objective-civic-west.png',x:-43,z:0,direction:'east'},
    {file:'city-01-sightline-objective-civic-east.png',x:43,z:0,direction:'west'},
    {file:'city-01-sightline-objective-clinic-west.png',x:92,z:25,direction:'east'},
    {file:'city-01-sightline-objective-clinic-south.png',x:118,z:70,direction:'north'}
  ];
  for (const view of objectiveViews) {
    const pose=await page.evaluate(({x,z,direction})=>window.__IRON_VEIL_DEBUG__.setKaldarReviewPose({x,z,direction,showWeapon:false}),view);
    assert.equal(pose.ok,true,'Could not set objective approach camera: '+JSON.stringify(view));
    const expectedYaw={north:0,'north-east':7*Math.PI/4,east:3*Math.PI/2,'south-east':5*Math.PI/4,south:Math.PI,'south-west':3*Math.PI/4,west:Math.PI/2,'north-west':Math.PI/4};
    assert.ok(Math.abs(pose.yaw-expectedYaw[view.direction])<1e-8,'Objective review camera heading is mirrored: '+JSON.stringify({view,yaw:pose.yaw}));
    await delay(180);
    await page.screenshot({path:join(artifactDir,view.file),fullPage:false});
  }
  const movementCombatAudit = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.runKaldarMovementCombatAudit());
  assert.equal(movementCombatAudit.ok,true,'Kaldar movement/combat audit failed: '+JSON.stringify(movementCombatAudit));
  assert.equal(movementCombatAudit.stances.length,4,'Normal, crouch, sprint and slide movement must all be exercised.');
  const expectedMovement={normal:{distance:2.575,height:1.68},crouch:{distance:1.525,height:1.22},sprint:{distance:4.4,height:1.68},slide:{distance:6.1,height:1.02}};
  for(const stance of movementCombatAudit.stances){
    assert.ok(Math.abs(stance.distance-expectedMovement[stance.name].distance)<=.04,stance.name+' movement distance is outside controller target.');
    assert.ok(Math.abs(stance.eyeHeight-expectedMovement[stance.name].height)<=.055,stance.name+' camera height is outside stance target.');
  }
  assert.equal(movementCombatAudit.collisionStop.blocked,true,'Sprint passed through roadside car collision.');
  assert.equal(movementCombatAudit.routes.length,3,'Actual controller paths must be tested into all three objectives.');
  for(const route of movementCombatAudit.routes)assert.equal(route.ok,true,route.name+' did not reach its objective approach.');
  for(const route of movementCombatAudit.routes)assert.ok(route.objectiveDistance<=8.25,route.name+' finished outside objective approach tolerance.');
  assert.ok(movementCombatAudit.routes[0].pathLength>movementCombatAudit.routes[0].directDistance+1,
    'Market alternate path did not route around the kiosk obstruction.');
  assert.ok(movementCombatAudit.marketBlockedShot.firstBlocker?.startsWith('MKT-03'),
    'The Market kiosk did not register as the first direct-shot blocker.');
  assert.equal(movementCombatAudit.marketBlockedShot.damaged,false,'A shot passed through the Market kiosk.');
  assert.equal(movementCombatAudit.clearObjectiveShots.length,3,'Each objective needs a live hitscan check.');
  for(const shot of movementCombatAudit.clearObjectiveShots)assert.equal(shot.damaged,true,shot.name+' failed to hit the test target.');
  console.log('Kaldar movement/combat audit:',JSON.stringify(movementCombatAudit));
  const enemySquadAudit=await page.evaluate(()=>window.__IRON_VEIL_DEBUG__.runKaldarEnemySquadNavigationAudit());
  assert.equal(enemySquadAudit.ok,true,'Kaldar enemy squad navigation failed: '+JSON.stringify(enemySquadAudit));
  assert.equal(enemySquadAudit.enemyCount,6,'Kaldar must exercise two enemy agents per objective fireteam.');
  assert.equal(enemySquadAudit.squads.length,3,'Market, Civic Plaza and Clinic fireteams must all be tested.');
  for(const squad of enemySquadAudit.squads){
    assert.equal(squad.allProgressed,true,squad.objective+' fireteam did not make measurable navigation progress.');
    assert.equal(squad.tacticalSpacing,true,squad.objective+' fireteam did not preserve rifle/flanker engagement spacing.');
    assert.equal(squad.fireteamEngaged,true,squad.objective+' fireteam did not fire after acquiring line of sight.');
    assert.ok(squad.shotsFired>=1,squad.objective+' fireteam did not produce an AI shot.');
    assert.equal(squad.atObjectiveApproach,true,squad.objective+' fireteam did not reach the objective engagement area.');
    assert.equal(squad.members.length,2,squad.objective+' must exercise both rifle and flanker roles.');
    for(const member of squad.members){
      assert.ok(member.distanceFromSpawn>=7,member.role+' at '+squad.objective+' failed to move around the city.');
      assert.ok(member.distanceToPlayer<=20,member.role+' at '+squad.objective+' failed to reach engagement range.');
      assert.ok(member.pathRebuilds>0,member.role+' at '+squad.objective+' did not use routefinding.');
      assert.equal(member.pathFailures,0,member.role+' at '+squad.objective+' reported a navigation path failure.');
    }
  }
  console.log('Kaldar enemy squad navigation audit:',JSON.stringify(enemySquadAudit));
  const friendlySquadAudit=await page.evaluate(()=>window.__IRON_VEIL_DEBUG__.runKaldarFriendlySquadNavigationAudit());
  assert.equal(friendlySquadAudit.ok,true,'Kaldar friendly squad navigation failed: '+JSON.stringify(friendlySquadAudit));
  assert.equal(friendlySquadAudit.companionCount,2,'Kaldar must deploy Rook and Elena as two friendly companions.');
  assert.equal(friendlySquadAudit.squads.length,3,'Friendly formation must be tested at Market, Civic Plaza and Clinic.');
  for(const squad of friendlySquadAudit.squads){
    assert.equal(squad.ok,true,squad.objective+' companion formation failed: '+JSON.stringify(squad));
    assert.equal(squad.members.length,2,squad.objective+' must exercise both friendly companions.');
    assert.ok(squad.formationSpacing>=3.5&&squad.formationSpacing<=8.5,squad.objective+' companions lost left/right formation spacing.');
    for(const member of squad.members){
      assert.ok(member.distanceFromSpawn>=18,member.callsign+' did not navigate across Kaldar to '+squad.objective+'.');
      assert.ok(member.distanceToFormation<=0.3,member.callsign+' failed to reach the resolved formation node at '+squad.objective+'.');
      assert.ok(member.distanceToPlayer<=9,member.callsign+' fell too far behind at '+squad.objective+'.');
      assert.ok(member.pathRebuilds>0,member.callsign+' did not use collision-grid routefinding.');
      assert.equal(member.pathFailures,0,member.callsign+' reported a navigation path failure.');
    }
  }
  console.log('Kaldar friendly squad navigation audit:',JSON.stringify(friendlySquadAudit));

  await page.evaluate(() => window.__IRON_VEIL_DEBUG__.setKaldarReviewPose({x:0,z:144,direction:'north',showWeapon:true}));
  const audit = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.runKaldarTraversalAudit());
  assert.equal(audit.ok, true, 'Kaldar player collision/traversal audit failed: ' + JSON.stringify(audit));
  assert.deepEqual(audit.collisionChecks, {
    spawn: true,
    civicPlaza: true,
    powerGate: true,
    nearNorthBoundary: true,
    outsideNorthBoundary: true,
    municipalShellBlocked: true,
    depotBusBlocked: true
  }, 'Kaldar boundary or representative collision checks failed.');
  assert.equal(audit.routes.length, 3, 'All three primary routes must be exercised.');
  for (const route of audit.routes) {
    assert.equal(route.ok, true, route.route + ' did not reach the north city edge.');
    assert.ok(route.frames < 3500, route.route + ' exceeded its traversal frame budget.');
    assert.ok(route.drift <= 0.05, route.route + ' drifted out of its street lane.');
    assert.ok(route.finish[1] <= -143.5, route.route + ' stopped short of the extraction edge.');
  }
  assert.ok(audit.colliderCount >= 80, 'Kaldar must expose building and ground-prop collision boxes.');
  assert.ok(audit.solidMeshCount >= 60, 'Kaldar must expose solid meshes for hitscan blocking.');

  const after = await page.evaluate(() => window.__IRON_VEIL_DEBUG__.getState());
  assert.equal(after.map, 'kaldar', 'The traversal audit must leave Kaldar selected.');
  assert.equal(after.active, true, 'The traversal audit must restore the live player state.');
  await page.screenshot({
    path: join(artifactDir, 'city-01-player-kaldar-traversal-complete.png'),
    fullPage: false
  });

  assert.deepEqual(pageErrors, [], 'The Kaldar player test raised browser runtime errors.');
  console.log('Kaldar player-eye-height sightline audit:', JSON.stringify({
    method:sightlineAudit.method,
    sampleCount:sightlineAudit.samples.length,
    rays:sightlineAudit.rays,
    openCentreSightlinesOver60m:sightlineAudit.openCentreSightlinesOver60m,
    flankRaysBlockedWithin60m:sightlineAudit.flankRaysBlockedWithin60m,
    longestMeasuredCentreSightline:sightlineAudit.longestMeasuredCentreSightline,
    averageCentreSightline:sightlineAudit.averageCentreSightline,
    samplesDetail:sightlineAudit.samples
  }));
  console.log('Sightline screenshots:', sightlineViews.map(view=>view.file).join(', '));
  console.log('Kaldar combat-readability audit:', JSON.stringify({
    method:combatAudit.method,
    coverVehicleCount:combatAudit.coverVehicleCount,
    directionChecks:combatAudit.directionChecks,
    heightRayChecks:combatAudit.heightRayChecks,
    walkableCoverProbes:combatAudit.walkableCoverProbes,
    failedCoverProbes:combatAudit.failedCoverProbes,
    headGlitchPositions:combatAudit.headGlitchPositions,
    objectiveApproaches:combatAudit.objectiveApproaches
  }));
  console.log('Objective approach screenshots:', objectiveViews.map(view=>view.file).join(', '));
  console.log('Kaldar real-player traversal test passed:', JSON.stringify({
    map: before.map,
    districts: before.kaldar.districts,
    buildings: before.kaldar.buildings,
    props: before.kaldar.props,
    collidableProps: before.kaldar.collidableProps,
    collisionChecks: audit.collisionChecks,
    routes: audit.routes,
    colliderCount: audit.colliderCount,
    solidMeshCount: audit.solidMeshCount
  }));
  console.log('Player screenshots:', 'artifacts/city-01-player-kaldar-insertion.png',
    'artifacts/city-01-player-market-streetscape.png',
    'artifacts/city-01-player-kaldar-traversal-complete.png');
} catch (error) {
  console.error(error);
  const diagnosticState = page
    ? await Promise.race([
      page.evaluate(() => window.__IRON_VEIL_DEBUG__?.getState?.() || null).catch(() => null),
      delay(4000).then(() => null)
    ])
    : null;
  if (page) await Promise.race([
    page.screenshot({
      path: join(artifactDir, 'city-01-player-traversal-failure.png'),
      fullPage: false,
      timeout: 5000
    }).catch(() => {}),
    delay(5500)
  ]);
  console.error('Kaldar player diagnostic state:', JSON.stringify(diagnosticState));
  console.error('Browser errors:', JSON.stringify(pageErrors));
  console.error('Failed requests:', JSON.stringify(failedRequests));
  console.error('City player test server output:', serverOutput);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close().catch(() => {});
  server.kill('SIGTERM');
  await Promise.race([
    new Promise(resolveExit => server.once('exit', resolveExit)),
    delay(3000)
  ]);
  await rm(dataDir, { recursive: true, force: true });
}
