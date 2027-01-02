// OPERATION ASCENSION — Mission 02: THE DEAD FREQUENCY
// Mission-specific set pieces for the playable Kaldar Level 0 environment.
// Decorative parts are grouped here; collision and hitscan proxies are registered
// separately with the active Kaldar environment.
export function addCampaignMission02SetPieces(THREE, environment) {
  if (!environment?.group || !Array.isArray(environment.colliders) ||
      !Array.isArray(environment.solidMeshes)) {
    throw new Error('Mission 02 requires a live Kaldar environment.');
  }

  const group = new THREE.Group();
  group.name = 'CAMPAIGN_MISSION_02_SET_PIECES';
  environment.group.add(group);

  const materials = {
    frame: new THREE.MeshStandardMaterial({ color: 0x303a3d, metalness: 0.62, roughness: 0.62 }),
    wornMetal: new THREE.MeshStandardMaterial({ color: 0x68706c, metalness: 0.48, roughness: 0.78 }),
    olive: new THREE.MeshStandardMaterial({ color: 0x424b3b, metalness: 0.18, roughness: 0.88 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x191f20, roughness: 0.98 }),
    screen: new THREE.MeshStandardMaterial({
      color: 0x173f45, emissive: 0x0c6667, emissiveIntensity: 0.62,
      metalness: 0.08, roughness: 0.34
    }),
    amber: new THREE.MeshStandardMaterial({
      color: 0xffb85e, emissive: 0xe77b28, emissiveIntensity: 0.85,
      roughness: 0.4
    }),
    red: new THREE.MeshStandardMaterial({
      color: 0xc94d3f, emissive: 0x66130e, emissiveIntensity: 0.38
    }),
    cable: new THREE.MeshStandardMaterial({ color: 0x161c1e, roughness: 0.95 }),
    canvas: new THREE.MeshStandardMaterial({ color: 0x81704f, roughness: 0.98 }),
    paper: new THREE.MeshStandardMaterial({ color: 0xbeb08f, roughness: 0.94 })
  };

  const colliders = [];
  const solidMeshes = [];
  const addBox = (width, height, depth, x, y, z, material, name, blocksHitscan = true) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    if (blocksHitscan) {
      solidMeshes.push(mesh);
      environment.solidMeshes.push(mesh);
    }
    return mesh;
  };
  const addCylinder = (radiusTop, radiusBottom, height, x, y, z, material, name, segments = 12) => {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
      material
    );
    mesh.position.set(x, y, z);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const addCollider = (x, z, width, depth, id) => {
    const collider = { x, z, hx: width / 2, hz: depth / 2, id };
    environment.colliders.push(collider);
    colliders.push(collider);
  };
  const addCable = (from, to, radius = 0.045, name = 'MISSION02_SIGNAL_CABLE') => {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const delta = end.clone().sub(start);
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, delta.length(), 8),
      materials.cable
    );
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    mesh.name = name;
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };

  // Market signal cache: a field workbench with a hard receiver case,
  // exposed antenna rods, a small scan screen and a cable reel.
  const market = { x: -121, z: -93 };
  addBox(2.25, 0.14, 1.12, market.x, 0.92, market.z,
    materials.wornMetal, 'MISSION02_MARKET_RECEIVER_BENCH');
  for (const dx of [-0.88, 0.88]) {
    for (const dz of [-0.36, 0.36]) {
      addBox(0.12, 0.88, 0.12, market.x + dx, 0.44, market.z + dz,
        materials.frame, 'MISSION02_MARKET_BENCH_LEG');
    }
  }
  const receiver = addBox(0.88, 0.46, 0.62, market.x - 0.32, 1.22, market.z,
    materials.olive, 'MISSION02_HIDDEN_RECEIVER_CASE');
  receiver.rotation.y = -0.12;
  addBox(0.62, 0.055, 0.42, market.x - 0.32, 1.49, market.z,
    materials.frame, 'MISSION02_RECEIVER_LID');
  const receiverScreen = addBox(0.34, 0.22, 0.035, market.x - 0.32, 1.36, market.z - 0.33,
    materials.screen, 'MISSION02_RECEIVER_SCREEN', false);
  receiverScreen.rotation.x = -0.12;
  addBox(0.095, 0.055, 0.035, market.x + 0.2, 1.38, market.z - 0.335,
    materials.amber, 'MISSION02_RECEIVER_STATUS');
  addCylinder(0.035, 0.035, 0.72, market.x + 0.42, 1.72, market.z + 0.12,
    materials.frame, 'MISSION02_RECEIVER_ANTENNA');
  addCylinder(0.025, 0.025, 0.48, market.x + 0.58, 1.61, market.z - 0.18,
    materials.wornMetal, 'MISSION02_RECEIVER_WHip_ANTENNA');
  addCylinder(0.18, 0.18, 0.12, market.x + 0.78, 0.18, market.z + 0.35,
    materials.frame, 'MISSION02_CABLE_REEL');
  addCylinder(0.09, 0.09, 0.14, market.x + 0.78, 0.18, market.z + 0.35,
    materials.amber, 'MISSION02_CABLE_REEL_HUB');
  addCable([market.x + 0.62, 0.26, market.z + 0.35],
    [market.x + 0.48, 1.03, market.z + 0.18], 0.035, 'MISSION02_RECEIVER_POWER_CABLE');
  addCollider(market.x, market.z, 2.25, 1.12, 'MISSION02_MARKET_RECEIVER_COLLISION');

  // Municipal archive uplink: rugged console, twin battery packs and a small
  // mast that gives the second objective a clear silhouette at street level.
  const archive = { x: 29, z: -93 };
  addBox(2.05, 0.16, 0.92, archive.x, 1.0, archive.z,
    materials.frame, 'MISSION02_ARCHIVE_CONSOLE_TABLE');
  for (const dx of [-0.78, 0.78]) {
    addBox(0.14, 0.96, 0.14, archive.x + dx, 0.48, archive.z,
      materials.wornMetal, 'MISSION02_ARCHIVE_CONSOLE_LEG');
  }
  addBox(1.08, 0.52, 0.68, archive.x - 0.12, 1.34, archive.z,
    materials.olive, 'MISSION02_ARCHIVE_DECRYPTION_UNIT');
  const archiveDisplay = addBox(0.58, 0.32, 0.035, archive.x - 0.12, 1.64, archive.z - 0.35,
    materials.screen, 'MISSION02_ARCHIVE_DISPLAY', false);
  archiveDisplay.rotation.x = -0.16;
  for (let i = 0; i < 3; i++) {
    addBox(0.12, 0.045, 0.045, archive.x + 0.34 + i * 0.16, 1.43, archive.z - 0.36,
      i === 0 ? materials.amber : materials.red, 'MISSION02_ARCHIVE_INDICATOR_' + i, false);
  }
  for (const dx of [-0.72, 0.72]) {
    addBox(0.34, 0.48, 0.42, archive.x + dx, 0.33, archive.z + 0.72,
      materials.olive, 'MISSION02_ARCHIVE_BATTERY');
    addBox(0.24, 0.045, 0.035, archive.x + dx, 0.38, archive.z + 0.49,
      materials.amber, 'MISSION02_ARCHIVE_BATTERY_STATUS', false);
  }
  addCylinder(0.045, 0.055, 2.15, archive.x + 0.78, 1.25, archive.z + 0.18,
    materials.frame, 'MISSION02_ARCHIVE_UPLINK_MAST');
  addCylinder(0.16, 0.16, 0.12, archive.x + 0.78, 2.36, archive.z + 0.18,
    materials.amber, 'MISSION02_ARCHIVE_UPLINK_BEACON');
  addCable([archive.x - 0.72, 0.27, archive.z + 0.72],
    [archive.x - 0.35, 1.08, archive.z + 0.28], 0.035, 'MISSION02_ARCHIVE_POWER_CABLE');
  addCollider(archive.x, archive.z, 2.05, 0.92, 'MISSION02_ARCHIVE_CONSOLE_COLLISION');

  // Low-profile antenna tripod and canvas-wrapped relay crate dress the approach.
  const tripodX = archive.x + 3.1;
  const tripodZ = archive.z + 0.5;
  addBox(0.76, 0.58, 0.64, tripodX, 0.33, tripodZ,
    materials.canvas, 'MISSION02_ARCHIVE_RELAY_CRATE');
  for (const dx of [-0.26, 0.26]) {
    const leg = addCylinder(0.025, 0.032, 1.48, tripodX + dx, 1.12, tripodZ + 0.36,
      materials.frame, 'MISSION02_ARCHIVE_TRIPOD_LEG');
    leg.rotation.x = dx > 0 ? -0.16 : 0.16;
  }
  addCylinder(0.035, 0.035, 1.05, tripodX, 1.82, tripodZ,
    materials.wornMetal, 'MISSION02_ARCHIVE_TRIPOD_MAST');
  addBox(0.58, 0.045, 0.16, tripodX, 2.36, tripodZ,
    materials.wornMetal, 'MISSION02_ARCHIVE_DIRECTIONAL_ANTENNA');
  addCollider(tripodX, tripodZ, 0.9, 0.8, 'MISSION02_ARCHIVE_RELAY_CRATE_COLLISION');

  const snapshot = {
    visualSetPieces: 3,
    missionInteractables: 2,
    collisionProxies: colliders.length,
    hitscanSolids: solidMeshes.length,
    marketReceiver: [market.x, market.z],
    archiveConsole: [archive.x, archive.z],
    visualOnlyExtras: group.children.length - solidMeshes.length
  };

  return {
    group,
    colliders,
    solidMeshes,
    snapshot,
    dispose() {
      for (const collider of colliders) {
        const index = environment.colliders.indexOf(collider);
        if (index >= 0) environment.colliders.splice(index, 1);
      }
      for (const mesh of solidMeshes) {
        const index = environment.solidMeshes.indexOf(mesh);
        if (index >= 0) environment.solidMeshes.splice(index, 1);
      }
      group.traverse(object => {
        if (object.geometry) object.geometry.dispose();
      });
      for (const material of new Set(Object.values(materials))) material.dispose();
      environment.group.remove(group);
    }
  };
}
