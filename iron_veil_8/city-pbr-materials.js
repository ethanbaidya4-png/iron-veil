// Kaldar Level 0 PBR surfaces and non-solid architectural weathering.
const SURFACE_ROOT = '/assets/surfaces/';

export function applyKaldarBoxUvScale(geometry, width, height, depth, tileSize = 3.2) {
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const uvs = geometry.getAttribute('uv');
  if (!positions || !normals || !uvs || !(tileSize > 0)) return geometry;

  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const nx = Math.abs(normals.getX(i));
    const ny = Math.abs(normals.getY(i));
    const nz = Math.abs(normals.getZ(i));
    let u;
    let v;
    if (ny >= nx && ny >= nz) {
      // Top/bottom faces: asphalt and concrete tile in the X/Z world plane.
      u = x / tileSize;
      v = z / tileSize;
    } else if (nx >= nz) {
      // End faces: tile along depth and height.
      u = z / tileSize;
      v = y / tileSize;
    } else {
      // Long faces: tile along width and height.
      u = x / tileSize;
      v = y / tileSize;
    }
    uvs.setXY(i, u, v);
  }
  uvs.needsUpdate = true;
  return geometry;
}

export function applyKaldarPlaneUvScale(geometry, width, depth, tileSize = 3.2) {
  const positions = geometry.getAttribute('position');
  const uvs = geometry.getAttribute('uv');
  if (!positions || !uvs || !(tileSize > 0)) return geometry;
  for (let i = 0; i < positions.count; i++) {
    uvs.setXY(i, positions.getX(i) / tileSize, positions.getY(i) / tileSize);
  }
  uvs.needsUpdate = true;
  return geometry;
}

export async function loadKaldarPbrMaterials(THREE, {
  asphaltMaterials = [],
  wallMaterials = [],
  pavementMaterials = []
} = {}) {
  const definitions = [
    ['Asphalt01_Color.jpg', 'asphalt', 'color'],
    ['Asphalt01_NormalGL.jpg', 'asphalt', 'normal'],
    ['Asphalt01_Roughness.jpg', 'asphalt', 'roughness'],
    ['Concrete_Color.jpg', 'wall', 'color'],
    ['Concrete_NormalGL.jpg', 'wall', 'normal'],
    ['Concrete_Roughness.jpg', 'wall', 'roughness'],
    ['ConcretePavement_Color.jpg', 'pavement', 'color'],
    ['ConcretePavement_NormalGL.jpg', 'pavement', 'normal'],
    ['ConcretePavement_Roughness.jpg', 'pavement', 'roughness']
  ];
  const loader = new THREE.TextureLoader();
  const results = await Promise.allSettled(
    definitions.map(([file]) => loader.loadAsync(SURFACE_ROOT + file))
  );
  const loadedTextures = results.filter(result => result.status === 'fulfilled').map(result => result.value);
  const failed = results.filter(result => result.status === 'rejected');
  if (failed.length) {
    for (const texture of loadedTextures) texture.dispose();
    const reason = failed[0].reason?.message || 'A local PBR map could not be loaded.';
    throw new Error('Kaldar CC0 PBR texture load failed: ' + reason);
  }

  const textures = {};
  definitions.forEach(([file, asset, kind], index) => {
    const texture = results[index].value;
    texture.colorSpace = kind === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    textures[asset] ||= {};
    textures[asset][kind] = texture;
  });

  const apply = (materials, maps, kind) => {
    let count = 0;
    const normalStrength = { asphalt: 0.5, wall: 0.26, pavement: 0.24 }[kind];
    for (const material of materials) {
      if (!material) continue;
      material.map = maps.color;
      material.normalMap = maps.normal;
      material.roughnessMap = maps.roughness;
      material.normalScale = new THREE.Vector2(normalStrength, normalStrength);
      material.roughness = kind === 'asphalt' ? 0.96 : 0.94;
      material.metalness = 0;
      material.userData ||= {};
      material.userData.kaldarPbr = kind;
      material.needsUpdate = true;
      count++;
    }
    return count;
  };

  const asphaltCount = apply(asphaltMaterials, textures.asphalt, 'asphalt');
  const wallCount = apply(wallMaterials, textures.wall, 'wall');
  const pavementCount = apply(pavementMaterials, textures.pavement, 'pavement');
  return {
    status: 'loaded',
    source: 'Poly Haven CC0 1K JPEG · Asphalt 01 + Concrete + Concrete Pavement',
    assets: ['Asphalt 01', 'Concrete', 'Concrete Pavement'],
    mapsLoaded: loadedTextures.length,
    textureCount: loadedTextures.length,
    asphaltMaterials: asphaltCount,
    wallMaterials: wallCount,
    pavementMaterials: pavementCount,
    textures: loadedTextures,
    dispose() {
      for (const texture of loadedTextures) texture.dispose();
    }
  };
}

function createWeatheringTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 512, 512);

  const base = ctx.createLinearGradient(0, 0, 0, 512);
  base.addColorStop(0, 'rgba(35,34,28,0)');
  base.addColorStop(0.48, 'rgba(39,36,29,0.025)');
  base.addColorStop(0.78, 'rgba(39,34,27,0.16)');
  base.addColorStop(1, 'rgba(25,24,20,0.32)');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Deterministic vertical rain streaks, localized damp staining and a dirty plinth line.
  let seed = 0x4b414c44;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 74; i++) {
    const x = 8 + random() * 496;
    const startY = 24 + random() * 290;
    const length = 28 + random() * 150;
    const width = 1 + random() * 4.5;
    const alpha = 0.035 + random() * 0.11;
    const gradient = ctx.createLinearGradient(x, startY, x + (random() - 0.5) * 5, startY + length);
    gradient.addColorStop(0, 'rgba(34,32,26,' + alpha.toFixed(3) + ')');
    gradient.addColorStop(0.72, 'rgba(43,39,31,' + (alpha * 0.55).toFixed(3) + ')');
    gradient.addColorStop(1, 'rgba(43,39,31,0)');
    ctx.strokeStyle = gradient;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, startY);
    ctx.bezierCurveTo(x - 2, startY + length * 0.3, x + 3, startY + length * 0.72, x + (random() - 0.5) * 4, startY + length);
    ctx.stroke();
  }
  for (let i = 0; i < 28; i++) {
    const x = random() * 512;
    const y = 285 + random() * 205;
    const rx = 8 + random() * 34;
    const ry = 4 + random() * 15;
    const stain = ctx.createRadialGradient(x, y, 1, x, y, rx);
    stain.addColorStop(0, 'rgba(34,32,27,0.16)');
    stain.addColorStop(1, 'rgba(34,32,27,0)');
    ctx.fillStyle = stain;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (random() - 0.5) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  return texture;
}

export function addKaldarBuildingWeathering(THREE, target, buildings) {
  const enclosed = buildings.filter(building =>
    !building.openSpace && !building.openSided && Number.isFinite(building.height) && building.height >= 3
  );
  const texture = createWeatheringTexture(THREE);
  if (!texture || !enclosed.length) {
    if (texture) texture.dispose();
    return { buildingsWeathered: 0, facadeSides: 0, weatheringInstances: 0, visualOnly: true, texture: null };
  }

  const districtTints = {
    D01: 0x927256, // Market dust and old masonry
    D02: 0x748187, // Municipal soot and rain wash
    D03: 0x7c8278, // Residential rain streaks
    D04: 0x59645f, // Depot exhaust and oil residue
    D06: 0x84958a, // Clinic pale mineral staining
    D07: 0x786856, // Warehouse loading dust
    D08: 0x5e7162, // Power-yard moss/oxidation tint
    D09: 0x66716f  // Parking structure runoff
  };
  const geometry = new THREE.PlaneGeometry(1, 1);
  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: texture,
    transparent: true,
    opacity: 0.36,
    alphaTest: 0.025,
    depthWrite: false,
    roughness: 1,
    metalness: 0,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1
  });
  material.name = 'KALDAR_DISTRICT_RAIN_DUST_WEATHERING';
  const sides = [];
  for (const building of enclosed) {
    const [x, z] = building.centre;
    const [width, depth] = building.footprint;
    const height = building.height;
    const offset = 0.036;
    const tint = districtTints[building.district] || 0x778078;
    sides.push({ x, y: height / 2, z: z + depth / 2 + offset, width, height, rotation: 0, tint });
    sides.push({ x, y: height / 2, z: z - depth / 2 - offset, width, height, rotation: Math.PI, tint });
    sides.push({ x: x + width / 2 + offset, y: height / 2, z, width: depth, height, rotation: Math.PI / 2, tint });
    sides.push({ x: x - width / 2 - offset, y: height / 2, z, width: depth, height, rotation: -Math.PI / 2, tint });
  }

  const mesh = new THREE.InstancedMesh(geometry, material, sides.length);
  mesh.name = 'KALDAR_DISTRICT_WEATHERING_DECALS';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  const dummy = new THREE.Object3D();
  sides.forEach((side, index) => {
    dummy.position.set(side.x, side.y, side.z);
    dummy.rotation.set(0, side.rotation, 0);
    dummy.scale.set(side.width, side.height, 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    mesh.setColorAt(index, new THREE.Color(side.tint));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere?.();
  target.add(mesh);

  return {
    buildingsWeathered: enclosed.length,
    facadeSides: sides.length,
    weatheringInstances: sides.length,
    visualOnly: true,
    texture
  };
}
