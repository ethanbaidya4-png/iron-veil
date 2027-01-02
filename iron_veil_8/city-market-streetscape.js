// Visual-only Old Market streetscape finish for playable Kaldar Level 0.
// Uses instancing for repeated textile, glazing and shop-light details.
// No mesh from this module is registered as a player collider or hitscan solid.
export function addKaldarMarketStreetscape(THREE, target, buildings) {
  if (!Array.isArray(buildings)) {
    throw new Error('Kaldar market streetscape requires a building list.');
  }

  const marketBuildings = buildings.filter(building =>
    building && building.district === 'D01' &&
    ['MKT-01', 'MKT-02', 'MKT-03'].includes(building.id) &&
    !building.openSpace && !building.openSided &&
    Array.isArray(building.centre) && Array.isArray(building.footprint) &&
    Number.isFinite(building.height) && building.height >= 3
  );

  const stripeWarm = [];
  const stripeCream = [];
  const valanceWarm = [];
  const valanceCream = [];
  const warmWindows = [];
  const coolWindows = [];
  const shopLights = [];
  let storefrontWindows = 0;
  let awningBays = 0;

  const push = (batch, x, y, z, width, height, depth) => {
    batch.push({ x, y, z, width, height, depth });
  };

  // Keep this layout calculation aligned with the ground-floor window rhythm
  // in city-architecture-details.js so the new finish sits on real shop bays.
  marketBuildings.forEach((building, buildingIndex) => {
    const [x, z] = building.centre;
    const [width, depth] = building.footprint;
    const height = building.height;
    const floors = height >= 9.5 ? 3 : height >= 6 ? 2 : 1;
    const floorPitch = height / floors;
    const windowHeight = Math.min(1.35, Math.max(0.92, floorPitch * 0.42));
    const span = width;
    const columns = Math.max(2, Math.min(6, Math.floor((span - 1.6) / 5.2)));
    const step = columns > 1 ? Math.min(5.4, (span - 2.8) / (columns - 1)) : 0;
    const windowWidth = Math.min(1.8, Math.max(1.1, (span - 2.2) / columns * 0.58));
    const paneZ = z + depth / 2 + 0.085;
    const windowY = floorPitch * 0.56;
    const awningY = windowY + windowHeight * 0.62;
    const awningWidth = windowWidth + 0.38;
    const stripeCount = 7;
    const stripeWidth = awningWidth / stripeCount;

    for (let column = 0; column < columns; column++) {
      const offset = (column - (columns - 1) / 2) * step;

      // Match the existing clear doorway and top-floor sign gaps.
      if (Math.abs(offset) < windowWidth * 0.72) continue;
      if (floors === 1 && building.id === 'MKT-03' &&
          Math.abs(offset) < 2.8) continue;

      storefrontWindows++;
      awningBays++;

      const seed = buildingIndex * 7 + column;
      if (seed % 4 === 0) {
        push(warmWindows, x + offset, windowY, paneZ + 0.071,
          windowWidth * 0.68, windowHeight * 0.68, 0.018);
      } else if (seed % 4 === 2) {
        push(coolWindows, x + offset, windowY, paneZ + 0.071,
          windowWidth * 0.68, windowHeight * 0.68, 0.018);
      }

      // Fine alternating textile strips sit on top of the existing awning mesh.
      // The short matching valance strips hang from its street-facing edge.
      for (let stripe = 0; stripe < stripeCount; stripe++) {
        const stripeX = x + offset - awningWidth / 2 + (stripe + 0.5) * stripeWidth;
        const stripeBatch = stripe % 2 === 0 ? stripeWarm : stripeCream;
        const valanceBatch = stripe % 2 === 0 ? valanceWarm : valanceCream;
        push(stripeBatch, stripeX, awningY + 0.072, paneZ + 0.48,
          stripeWidth - 0.012, 0.014, 0.79);
        push(valanceBatch, stripeX, awningY - 0.018, paneZ + 0.48 + 0.402,
          stripeWidth - 0.012, 0.12, 0.034);
      }

      // A compact warm LED strip gives the canopy a practical shop-light cue
      // without adding a point light per bay.
      push(shopLights, x + offset, awningY - 0.13, paneZ + 0.12,
        awningWidth * 0.78, 0.035, 0.035);
    }
  });

  const materials = {
    stripeWarm: new THREE.MeshStandardMaterial({
      color: 0x98503d, roughness: 0.96, metalness: 0
    }),
    stripeCream: new THREE.MeshStandardMaterial({
      color: 0xd4c4a1, roughness: 0.98, metalness: 0
    }),
    valanceWarm: new THREE.MeshStandardMaterial({
      color: 0x844536, roughness: 0.98, metalness: 0
    }),
    valanceCream: new THREE.MeshStandardMaterial({
      color: 0xc8b895, roughness: 0.98, metalness: 0
    }),
    warmWindow: new THREE.MeshStandardMaterial({
      color: 0xdba66b,
      emissive: 0x9e5425,
      emissiveIntensity: 0.55,
      roughness: 0.42,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      side: THREE.DoubleSide
    }),
    coolWindow: new THREE.MeshStandardMaterial({
      color: 0x7598a0,
      emissive: 0x345d66,
      emissiveIntensity: 0.38,
      roughness: 0.38,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      side: THREE.DoubleSide
    }),
    shopLight: new THREE.MeshBasicMaterial({
      color: 0xffc47a,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      toneMapped: false
    })
  };

  const dummy = new THREE.Object3D();
  let instanceBatches = 0;
  const addBatch = (name, items, material, castShadow = false) => {
    if (!items.length) return;
    const mesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      material,
      items.length
    );
    mesh.name = name;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = false;
    items.forEach((item, index) => {
      dummy.position.set(item.x, item.y, item.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(item.width, item.height, item.depth);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere?.();
    target.add(mesh);
    instanceBatches++;
  };

  addBatch('KALDAR_MARKET_AWNING_STRIPES_RUST', stripeWarm, materials.stripeWarm);
  addBatch('KALDAR_MARKET_AWNING_STRIPES_CREAM', stripeCream, materials.stripeCream);
  addBatch('KALDAR_MARKET_AWNING_VALANCE_RUST', valanceWarm, materials.valanceWarm);
  addBatch('KALDAR_MARKET_AWNING_VALANCE_CREAM', valanceCream, materials.valanceCream);
  addBatch('KALDAR_MARKET_WINDOW_GLOW_WARM', warmWindows, materials.warmWindow);
  addBatch('KALDAR_MARKET_WINDOW_GLOW_COOL', coolWindows, materials.coolWindow);
  addBatch('KALDAR_MARKET_SHOP_LIGHTS', shopLights, materials.shopLight);

  return {
    visualOnly: true,
    marketBuildings: marketBuildings.length,
    storefrontWindows,
    awningBays,
    awningStripeInstances: stripeWarm.length + stripeCream.length,
    awningValanceInstances: valanceWarm.length + valanceCream.length,
    warmWindowPanels: warmWindows.length,
    coolWindowPanels: coolWindows.length,
    shopLightStrips: shopLights.length,
    instanceBatches,
    colliderCount: 0,
    hitscanSolidCount: 0
  };
}
