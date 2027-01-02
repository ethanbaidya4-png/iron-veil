// Shared Level 0 façade-detail pass for Kaldar.
// All generated pieces are visual-only: they are deliberately not registered
// with the player collider grid or the hitscan solid-mesh list.
export function addKaldarArchitectureDetails(THREE, target, buildings) {
  if (!Array.isArray(buildings)) throw new Error('Kaldar architecture details require a building list.');

  const materials = {
    glass: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.2,
      roughness: 0.3,
      emissive: 0x10232a,
      emissiveIntensity: 0.12
    }),
    trim: new THREE.MeshStandardMaterial({ color: 0xb0aca0, roughness: 0.92 }),
    band: new THREE.MeshStandardMaterial({ color: 0x707a75, roughness: 0.94 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x3e4a4e, metalness: 0.58, roughness: 0.55 }),
    awning: new THREE.MeshStandardMaterial({ color: 0x8b4738, roughness: 0.95 }),
    slab: new THREE.MeshStandardMaterial({ color: 0x7d8780, roughness: 0.96 }),
    equipment: new THREE.MeshStandardMaterial({ color: 0x59666a, metalness: 0.42, roughness: 0.68 })
  };

  const batches = {
    glass: [],
    trim: [],
    band: [],
    metal: [],
    awning: [],
    slab: [],
    equipment: []
  };
  const counts = {
    buildingsDetailed: 0,
    windows: 0,
    windowFrameElements: 0,
    floorBands: 0,
    cornerPilasters: 0,
    downpipes: 0,
    doorwayFrames: 0,
    roofUtilityUnits: 0,
    roofVentGrilles: 0,
    balconies: 0,
    balconyRailElements: 0,
    marketAwnings: 0,
    instanceBatches: 0,
    visualOnly: true
  };

  const push = (batch, x, y, z, width, height, depth, extra = {}) => {
    batches[batch].push({ x, y, z, width, height, depth, ...extra });
  };
  const signBuildings = new Set(['MKT-01', 'MKT-02', 'HQ-01', 'DEP-01', 'CLI-01', 'WH-01', 'PWR-01', 'PK-01']);
  const windowTints = [0x314a54, 0x405860, 0x293f49, 0x5e625b];

  for (const building of buildings) {
    if (building.openSpace || building.openSided || !Number.isFinite(building.height) || building.height < 3) continue;

    const [x, z] = building.centre;
    const [width, depth] = building.footprint;
    const height = building.height;
    const floors = height >= 9.5 ? 3 : height >= 6 ? 2 : 1;
    const floorPitch = height / floors;
    const windowHeight = Math.min(1.35, Math.max(0.92, floorPitch * 0.42));
    const facades = [
      { side: 'north', span: width, xAxis: true, plane: z - depth / 2 - 0.085 },
      { side: 'south', span: width, xAxis: true, plane: z + depth / 2 + 0.085 },
      { side: 'west', span: depth, xAxis: false, plane: x - width / 2 - 0.085 },
      { side: 'east', span: depth, xAxis: false, plane: x + width / 2 + 0.085 }
    ];

    counts.buildingsDetailed++;

    // Four corner pilasters give the flat shell a readable structural rhythm.
    for (const dx of [-width / 2 + 0.08, width / 2 - 0.08]) {
      for (const dz of [-depth / 2 + 0.08, depth / 2 - 0.08]) {
        push('trim', x + dx, height / 2, z + dz, 0.28, height, 0.28);
        counts.cornerPilasters++;
      }
    }

    // Subtle horizontal belt courses divide the storeys and break up tall walls.
    for (let floor = 1; floor <= floors; floor++) {
      const y = floor === floors ? height - 0.16 : floor * floorPitch;
      push('band', x, y, z - depth / 2 - 0.045, width + 0.18, 0.14, 0.16);
      push('band', x, y, z + depth / 2 + 0.045, width + 0.18, 0.14, 0.16);
      push('band', x - width / 2 - 0.045, y, z, 0.16, 0.14, depth + 0.18);
      push('band', x + width / 2 + 0.045, y, z, 0.16, 0.14, depth + 0.18);
      counts.floorBands += 4;
    }

    // Downpipes are placed on the public-facing corners; they remain non-solid.
    for (const dx of [-width / 2 + 0.28, width / 2 - 0.28]) {
      push('metal', x + dx, height / 2, z + depth / 2 + 0.13, 0.075, height, 0.075);
      counts.downpipes++;
    }

    // A framed entry gives each shell a clear ground-level scale reference.
    const doorWidth = Math.min(2.3, width * 0.12);
    const doorHeight = Math.min(3.1, height * 0.48);
    const doorY = Math.min(1.55, height * 0.22);
    const doorZ = z + depth / 2 + 0.18;
    push('trim', x - doorWidth / 2 - 0.07, doorY, doorZ, 0.12, doorHeight + 0.14, 0.16);
    push('trim', x + doorWidth / 2 + 0.07, doorY, doorZ, 0.12, doorHeight + 0.14, 0.16);
    push('trim', x, doorY + doorHeight / 2 + 0.07, doorZ, doorWidth + 0.26, 0.12, 0.16);
    counts.doorwayFrames += 3;

    for (const facade of facades) {
      // The small kiosks only need their front/back openings; side walls stay solid.
      if (!facade.xAxis && facade.span < 10) continue;
      const columns = Math.max(2, Math.min(6, Math.floor((facade.span - 1.6) / 5.2)));
      const step = columns > 1 ? Math.min(5.4, (facade.span - 2.8) / (columns - 1)) : 0;
      const windowWidth = Math.min(1.8, Math.max(1.1, (facade.span - 2.2) / columns * 0.58));

      for (let floor = 0; floor < floors; floor++) {
        const windowY = floorPitch * (floor + 0.56);
        for (let column = 0; column < columns; column++) {
          const offset = (column - (columns - 1) / 2) * step;
          // Keep the centred ground-floor doorway clear.
          if (facade.side === 'south' && floor === 0 && Math.abs(offset) < windowWidth * 0.72) continue;
          // Leave the top-centre of signed buildings clear for the district signboard.
          if (facade.side === 'south' && floor === floors - 1 && signBuildings.has(building.id) &&
              Math.abs(offset) < 2.8) continue;

          const pane = facade.xAxis
            ? { x: x + offset, y: windowY, z: facade.plane, width: windowWidth, height: windowHeight, depth: 0.1 }
            : { x: facade.plane, y: windowY, z: z + offset, width: 0.1, height: windowHeight, depth: windowWidth };
          push('glass', pane.x, pane.y, pane.z, pane.width, pane.height, pane.depth, {
            tint: windowTints[(column + floor + counts.buildingsDetailed) % windowTints.length]
          });

          const frame = 0.095;
          const projection = facade.xAxis ? 0.17 : 0.17;
          if (facade.xAxis) {
            push('trim', pane.x, pane.y - windowHeight / 2 - frame / 2, pane.z,
              windowWidth + frame * 2, frame, projection);
            push('trim', pane.x, pane.y + windowHeight / 2 + frame / 2, pane.z,
              windowWidth + frame * 2, frame, projection);
            push('trim', pane.x - windowWidth / 2 - frame / 2, pane.y, pane.z,
              frame, windowHeight + frame * 2, projection);
            push('trim', pane.x + windowWidth / 2 + frame / 2, pane.y, pane.z,
              frame, windowHeight + frame * 2, projection);
            push('metal', pane.x, pane.y, pane.z + 0.012, 0.045, windowHeight, projection + 0.02);
          } else {
            push('trim', pane.x, pane.y - windowHeight / 2 - frame / 2, pane.z,
              projection, frame, windowWidth + frame * 2);
            push('trim', pane.x, pane.y + windowHeight / 2 + frame / 2, pane.z,
              projection, frame, windowWidth + frame * 2);
            push('trim', pane.x, pane.y, pane.z - windowWidth / 2 - frame / 2,
              projection, windowHeight + frame * 2, frame);
            push('trim', pane.x, pane.y, pane.z + windowWidth / 2 + frame / 2,
              projection, windowHeight + frame * 2, frame);
            push('metal', pane.x + 0.012, pane.y, pane.z, projection + 0.02, windowHeight, 0.045);
          }
          counts.windows++;
          counts.windowFrameElements += 5;

          // Cloth shop shades distinguish the market arcade from civic/industrial shells.
          if (building.district === 'D01' && facade.side === 'south' && floor === 0) {
            push('awning', pane.x, pane.y + windowHeight * 0.62, pane.z + 0.48,
              windowWidth + 0.38, 0.12, 0.82);
            push('metal', pane.x - windowWidth * 0.34, pane.y + windowHeight * 0.55, pane.z + 0.3,
              0.055, 0.42, 0.055);
            push('metal', pane.x + windowWidth * 0.34, pane.y + windowHeight * 0.55, pane.z + 0.3,
              0.055, 0.42, 0.055);
            counts.marketAwnings++;
          }
        }
      }
    }

    // Apartment blocks receive shallow, non-walkable balconies on upper floors.
    if (building.id === 'APT-01' || building.id === 'APT-02') {
      for (let floor = 1; floor < floors; floor++) {
        for (const side of [-1, 1]) {
          const balconyWidth = 2.8;
          const offsetX = side * Math.min(width * 0.23, width / 2 - balconyWidth / 2 - 0.6);
          const balconyY = floorPitch * floor + floorPitch * 0.34;
          const balconyZ = z + depth / 2 + 0.44;
          push('slab', x + offsetX, balconyY - 0.04, balconyZ, balconyWidth, 0.16, 0.9);
          const railZ = balconyZ + 0.44;
          const railY = balconyY + 0.42;
          push('metal', x + offsetX, railY, railZ, balconyWidth, 0.075, 0.075);
          push('metal', x + offsetX, balconyY + 0.18, railZ, balconyWidth, 0.055, 0.055);
          for (let post = 0; post < 5; post++) {
            const px = x + offsetX - balconyWidth / 2 + post * balconyWidth / 4;
            push('metal', px, balconyY + 0.29, railZ, 0.055, 0.62, 0.055);
          }
          // Short return rails keep the balcony silhouette visually coherent.
          for (const returnSide of [-1, 1]) {
            const rx = x + offsetX + returnSide * (balconyWidth / 2 - 0.03);
            push('metal', rx, railY, balconyZ, 0.065, 0.075, 0.9);
            push('metal', rx, balconyY + 0.18, balconyZ, 0.055, 0.055, 0.9);
          }
          counts.balconies++;
          counts.balconyRailElements += 11;
        }
      }
    }

    // A small rooftop plant/ventilation cluster gives the flat roof a service purpose.
    const units = width >= 28 ? 2 : 1;
    for (let unit = 0; unit < units; unit++) {
      const offsetX = units === 1 ? 0 : (unit === 0 ? -1 : 1) * width * 0.2;
      const unitX = x + offsetX;
      const unitZ = z + depth * 0.12;
      const unitY = height + 0.92;
      push('equipment', unitX, unitY, unitZ, 1.45, 0.5, 0.95);
      for (let grille = 0; grille < 3; grille++) {
        push('metal', unitX, unitY + 0.27, unitZ - 0.25 + grille * 0.25, 1.0, 0.035, 0.035);
        counts.roofVentGrilles++;
      }
      counts.roofUtilityUnits++;
    }
  }

  const dummy = new THREE.Object3D();
  for (const [name, items] of Object.entries(batches)) {
    if (!items.length) continue;
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), materials[name], items.length);
    mesh.name = 'KALDAR_ARCHITECTURE_' + name.toUpperCase();
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    items.forEach((item, index) => {
      dummy.position.set(item.x, item.y, item.z);
      dummy.rotation.set(item.rx || 0, item.ry || 0, item.rz || 0);
      dummy.scale.set(item.width, item.height, item.depth);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      if (item.tint && mesh.setColorAt) mesh.setColorAt(index, new THREE.Color(item.tint));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere?.();
    target.add(mesh);
    counts.instanceBatches++;
  }

  return counts;
}
