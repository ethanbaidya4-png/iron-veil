import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const canvas = document.getElementById('visual-canvas');
const loading = document.getElementById('loading');
const smokeMode = new URLSearchParams(location.search).get('smoke') === '1';

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !smokeMode,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, smokeMode ? 1 : 1.6));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x263640);
scene.fog = new THREE.FogExp2(0x35454a, 0.0125);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 260);
camera.position.set(0.2, 2.5, 25.5);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 3.1, -8);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 7;
controls.maxDistance = 82;
controls.maxPolarAngle = Math.PI * 0.48;
controls.update();

const hemi = new THREE.HemisphereLight(0xb9d4df, 0x332d29, 1.45);
scene.add(hemi);
const moon = new THREE.DirectionalLight(0xa8c5d8, 2.15);
moon.position.set(-18, 24, 9);
moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048);
moon.shadow.camera.left = -32;
moon.shadow.camera.right = 32;
moon.shadow.camera.top = 32;
moon.shadow.camera.bottom = -32;
moon.shadow.camera.near = 1;
moon.shadow.camera.far = 90;
moon.shadow.bias = -0.00018;
scene.add(moon);
const warmFill = new THREE.DirectionalLight(0xd98b56, 0.72);
warmFill.position.set(12, 10, -20);
scene.add(warmFill);

const world = new THREE.Group();
world.name = 'KALDAR_OLD_MARKET_VISUAL_STANDARD';
scene.add(world);
const wetGroup = new THREE.Group();
wetGroup.name = 'WET_SURFACE_ACCENTS';
world.add(wetGroup);
const lightGroup = new THREE.Group();
lightGroup.name = 'PRACTICAL_LIGHTS';
scene.add(lightGroup);
const backdropGroup = new THREE.Group();
backdropGroup.name = 'HIMALAYAN_BACKDROP';
scene.add(backdropGroup);
const defaultSceneBackground = scene.background.clone();
const defaultSceneFog = scene.fog;
const modelReviewLights = new THREE.Group();
modelReviewLights.name = 'POLYHAVEN_ASSET_STUDIO_LIGHTING';
const reviewAmbient = new THREE.HemisphereLight(0xf2f6f5, 0x747b7a, 1.85);
const reviewKey = new THREE.DirectionalLight(0xfff1dc, 3.7);
reviewKey.position.set(4.5, 8, 7);
const reviewFill = new THREE.DirectionalLight(0xc9e0ed, 2.7);
reviewFill.position.set(-7, 4, 5);
const reviewRim = new THREE.DirectionalLight(0xffffff, 2.2);
reviewRim.position.set(-2, 6, -7);
modelReviewLights.add(reviewAmbient, reviewKey, reviewFill, reviewRim);
modelReviewLights.visible = false;
scene.add(modelReviewLights);
const authoredGroup = new THREE.Group();
authoredGroup.name = 'POLYHAVEN_CC0_STREET_LAMP_REVIEW';
authoredGroup.visible = false;
scene.add(authoredGroup);
let authoredModelStats = { loaded: false, meshes: 0, triangles: 0, materials: 0, textures: 0, size: [0, 0, 0] };
let authoredMode = false;
let practicalLightsEnabled = true;

const trackedTextures = new Set();
const trackedMaterials = new Set();
let pbrMaterials = 0;

function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function makeSurfaceMaps(kind, seed) {
  const size = 256;
  const random = seeded(seed);
  const albedoCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const heightCanvas = document.createElement('canvas');
  const normalCanvas = document.createElement('canvas');
  for (const item of [albedoCanvas, roughCanvas, heightCanvas, normalCanvas]) {
    item.width = size;
    item.height = size;
  }
  const albedo = albedoCanvas.getContext('2d', { willReadFrequently: true });
  const rough = roughCanvas.getContext('2d', { willReadFrequently: true });
  const heights = new Uint8Array(size * size);
  const colors = albedo.createImageData(size, size);
  const roughness = rough.createImageData(size, size);
  const base = kind === 'asphalt' ? [48, 55, 57] : [125, 119, 105];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = y * size + x;
      const grain = (random() - 0.5) * (kind === 'asphalt' ? 34 : 25);
      const patch = Math.sin((x + seed) * 0.043) * 3 + Math.sin((y - seed) * 0.031) * 4;
      const aggregate = kind === 'asphalt' && random() > 0.965 ? 24 : 0;
      const streak = kind === 'plaster' ? Math.max(0, Math.sin(x * 0.08 + seed) * 5) : 0;
      const value = Math.max(0, Math.min(255, 128 + grain * 2 + patch + streak));
      heights[index] = value;
      const i = index * 4;
      const tone = grain + patch + aggregate;
      colors.data[i] = Math.max(0, Math.min(255, base[0] + tone));
      colors.data[i + 1] = Math.max(0, Math.min(255, base[1] + tone * 0.95));
      colors.data[i + 2] = Math.max(0, Math.min(255, base[2] + tone * 0.84));
      colors.data[i + 3] = 255;
      const r = Math.max(0, Math.min(255, (kind === 'asphalt' ? 205 : 218) + (random() - 0.5) * 42));
      roughness.data[i] = roughness.data[i + 1] = roughness.data[i + 2] = r;
      roughness.data[i + 3] = 255;
    }
  }
  albedo.putImageData(colors, 0, 0);
  rough.putImageData(roughness, 0, 0);
  const normal = normalCanvas.getContext('2d');
  const normalPixels = normal.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const left = heights[y * size + ((x + size - 1) % size)];
      const right = heights[y * size + ((x + 1) % size)];
      const up = heights[((y + size - 1) % size) * size + x];
      const down = heights[((y + 1) % size) * size + x];
      const i = (y * size + x) * 4;
      normalPixels.data[i] = 128 + (left - right) * 1.3;
      normalPixels.data[i + 1] = 128 + (up - down) * 1.3;
      normalPixels.data[i + 2] = 245;
      normalPixels.data[i + 3] = 255;
    }
  }
  normal.putImageData(normalPixels, 0, 0);

  const map = new THREE.CanvasTexture(albedoCanvas);
  const roughMap = new THREE.CanvasTexture(roughCanvas);
  const normalMap = new THREE.CanvasTexture(normalCanvas);
  for (const texture of [map, roughMap, normalMap]) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    trackedTextures.add(texture);
  }
  map.colorSpace = THREE.SRGBColorSpace;
  roughMap.colorSpace = THREE.NoColorSpace;
  normalMap.colorSpace = THREE.NoColorSpace;
  return { map, roughMap, normalMap };
}

function makePbr(kind, seed, repeatX, repeatY, tint = 0xffffff) {
  const maps = makeSurfaceMaps(kind, seed);
  for (const texture of [maps.map, maps.roughMap, maps.normalMap]) texture.repeat.set(repeatX, repeatY);
  const material = new THREE.MeshStandardMaterial({
    color: tint,
    map: maps.map,
    roughnessMap: maps.roughMap,
    normalMap: maps.normalMap,
    normalScale: new THREE.Vector2(kind === 'asphalt' ? 0.62 : 0.42, kind === 'asphalt' ? 0.62 : 0.42),
    roughness: kind === 'asphalt' ? 0.93 : 0.88,
    metalness: 0
  });
  material.name = kind.toUpperCase() + '_PROCEDURAL_PBR';
  trackedMaterials.add(material);
  pbrMaterials++;
  return material;
}

async function loadPolyHavenPbrMaps(assetId) {
  const loader = new THREE.TextureLoader();
  const [map, normalMap, roughMap] = await Promise.all([
    loader.loadAsync('/assets/surfaces/' + assetId + '_Color.jpg'),
    loader.loadAsync('/assets/surfaces/' + assetId + '_NormalGL.jpg'),
    loader.loadAsync('/assets/surfaces/' + assetId + '_Roughness.jpg')
  ]);
  map.colorSpace = THREE.SRGBColorSpace;
  normalMap.colorSpace = THREE.NoColorSpace;
  roughMap.colorSpace = THREE.NoColorSpace;
  for (const texture of [map, normalMap, roughMap]) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    trackedTextures.add(texture);
  }
  return { map, normalMap, roughMap };
}

function makePbrFromMaps(kind, sourceMaps, repeatX, repeatY, tint = 0xffffff) {
  const cloneMap = (source, colorSpace) => {
    const texture = source.clone();
    texture.colorSpace = colorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.needsUpdate = true;
    trackedTextures.add(texture);
    return texture;
  };
  const map = cloneMap(sourceMaps.map, THREE.SRGBColorSpace);
  const roughMap = cloneMap(sourceMaps.roughMap, THREE.NoColorSpace);
  const normalMap = cloneMap(sourceMaps.normalMap, THREE.NoColorSpace);
  const material = new THREE.MeshStandardMaterial({
    color: tint,
    map,
    roughnessMap: roughMap,
    normalMap,
    normalScale: new THREE.Vector2(kind === 'asphalt' ? 0.72 : 0.48, kind === 'asphalt' ? 0.72 : 0.48),
    roughness: kind === 'asphalt' ? 0.94 : 0.9,
    metalness: 0
  });
  material.name = kind.toUpperCase() + '_POLYHAVEN_CC0_PBR';
  trackedMaterials.add(material);
  pbrMaterials++;
  return material;
}

let pbrMapsLoaded = 0;
let materialSource = 'procedural fallback (asset vendor not run)';
let asphalt;
let plaster;
let concrete;
try {
  const [asphaltMaps, concreteMaps] = await Promise.all([
    loadPolyHavenPbrMaps('Asphalt01'),
    loadPolyHavenPbrMaps('Concrete')
  ]);
  pbrMapsLoaded = 6;
  materialSource = 'Poly Haven CC0 1K JPEG surface maps';
  asphalt = makePbrFromMaps('asphalt', asphaltMaps, 3, 9);
  plaster = makePbrFromMaps('plaster', concreteMaps, 2.5, 4);
  concrete = makePbrFromMaps('concrete', concreteMaps, 2, 2, 0xd0c6b3);
} catch (error) {
  console.error('Could not load Poly Haven PBR maps; using procedural preview fallback.', error);
  asphalt = makePbr('asphalt', 31, 3, 9);
  plaster = makePbr('plaster', 71, 2.5, 4);
  concrete = makePbr('plaster', 117, 2, 2, 0xd0c6b3);
}

const authoredLoader = new GLTFLoader();
const authoredGLTF = await authoredLoader.loadAsync('/assets/environment/street_lamp_01/street_lamp_01_1k.gltf');
const authoredRoot = authoredGLTF.scene;
authoredRoot.name = 'POLYHAVEN_STREET_LAMP_01_CC0';
const authoredMaterials = new Set();
const authoredTextures = new Set();
authoredRoot.traverse(object => {
  if (!object.isMesh) return;
  authoredModelStats.meshes++;
  const geometry = object.geometry;
  const position = geometry?.getAttribute('position');
  if (geometry?.index) authoredModelStats.triangles += geometry.index.count / 3;
  else if (position) authoredModelStats.triangles += Math.max(0, position.count - 2);
  object.castShadow = true;
  object.receiveShadow = true;
  const mats = Array.isArray(object.material) ? object.material : [object.material];
  for (const material of mats) {
    if (!material) continue;
    authoredMaterials.add(material);
    for (const value of Object.values(material)) {
      if (value?.isTexture) authoredTextures.add(value);
    }
  }
});
const authoredBounds = new THREE.Box3().setFromObject(authoredRoot);
const authoredCentre = authoredBounds.getCenter(new THREE.Vector3());
const authoredSize = authoredBounds.getSize(new THREE.Vector3());
authoredRoot.position.x -= authoredCentre.x;
authoredRoot.position.y -= authoredBounds.min.y;
authoredRoot.position.z -= authoredCentre.z;

const reviewPlinth = new THREE.Mesh(
  new THREE.CylinderGeometry(1.12, 1.18, 0.12, 48),
  new THREE.MeshStandardMaterial({ color: 0x596368, roughness: 0.82, metalness: 0.18 })
);
reviewPlinth.position.y = -0.07;
reviewPlinth.receiveShadow = true;
authoredGroup.add(reviewPlinth);
authoredModelStats = {
  loaded: true,
  meshes: authoredModelStats.meshes,
  triangles: Math.round(authoredModelStats.triangles),
  materials: authoredMaterials.size,
  textures: authoredTextures.size,
  size: [
    Number(authoredSize.x.toFixed(3)),
    Number(authoredSize.y.toFixed(3)),
    Number(authoredSize.z.toFixed(3))
  ]
};
authoredGroup.add(authoredRoot);
const roofMat = new THREE.MeshStandardMaterial({ color: 0x333d40, roughness: 0.94 });
const darkMetal = new THREE.MeshStandardMaterial({ color: 0x252e32, metalness: 0.62, roughness: 0.48 });
const paintedMetal = new THREE.MeshStandardMaterial({ color: 0x596765, metalness: 0.35, roughness: 0.64 });
const wood = new THREE.MeshStandardMaterial({ color: 0x72513a, roughness: 0.91 });
const glass = new THREE.MeshPhysicalMaterial({ color: 0x6b9299, roughness: 0.19, metalness: 0.12, transmission: 0.08, transparent: true, opacity: 0.82 });
const warmGlass = new THREE.MeshStandardMaterial({ color: 0xffbf79, emissive: 0x9b4f1c, emissiveIntensity: 0.65, roughness: 0.32 });
const fabric = new THREE.MeshStandardMaterial({ color: 0x9d513b, roughness: 0.96, side: THREE.DoubleSide });
const paleFabric = new THREE.MeshStandardMaterial({ color: 0xb8a17c, roughness: 0.98, side: THREE.DoubleSide });
const tire = new THREE.MeshStandardMaterial({ color: 0x171c1e, roughness: 1 });
const puddleMat = new THREE.MeshPhysicalMaterial({
  color: 0x596e73, roughness: 0.12, metalness: 0.18,
  clearcoat: 1, clearcoatRoughness: 0.08, transparent: true, opacity: 0.78
});

function box(width, height, depth, x, y, z, material, name = '') {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  world.add(mesh);
  return mesh;
}

function plane(width, height, x, y, z, material, rotationY = 0, name = '') {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotationY;
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  world.add(mesh);
  return mesh;
}

function signTexture(label, bg, fg = '#f5e8ce') {
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 1024;
  signCanvas.height = 220;
  const ctx = signCanvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 220);
  ctx.strokeStyle = 'rgba(245,225,187,.6)';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 1008, 204);
  ctx.fillStyle = 'rgba(0,0,0,.14)';
  ctx.fillRect(22, 22, 980, 176);
  ctx.fillStyle = fg;
  ctx.font = '900 82px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 512, 111, 920);
  const texture = new THREE.CanvasTexture(signCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  trackedTextures.add(texture);
  return texture;
}

function addSign(label, side, z, color) {
  const tex = signTexture(label, color);
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, toneMapped: false });
  const sign = plane(5.4, 1.15, side * 6.48, 6.45, z, mat, side < 0 ? Math.PI / 2 : -Math.PI / 2, 'MARKET_SIGN_' + label);
  return sign;
}

function addFacade(side, z, label, signColor, variant = 0) {
  const centreX = side * 10.7;
  const frontX = side * 6.6;
  const bodyMat = variant === 1 ? concrete : plaster;
  box(8.1, 9.2, 13.5, centreX, 4.6, z, bodyMat, 'MARKET_' + label + '_BUILDING');
  box(8.35, 0.28, 13.75, centreX, 9.28, z, roofMat, 'MARKET_' + label + '_ROOF_SLAB');
  box(8.4, 0.75, 13.8, centreX, 9.77, z, plaster, 'MARKET_' + label + '_ROOF_PARAPET');

  // Ground-floor storefront: glazed shop window, timber frame and a roller shutter.
  const rotation = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  plane(5.5, 2.25, frontX, 2.25, z - 1.25,
    new THREE.MeshPhysicalMaterial({ color: 0x78969a, roughness: 0.21, metalness: 0.08, transparent: true, opacity: 0.78 }),
    rotation, 'SHOP_WINDOW_' + label);
  const frameX = frontX - side * 0.04;
  box(0.16, 2.25, 0.14, frameX, 2.25, z - 4.0, wood, 'SHOP_WINDOW_JAMB_A_' + label);
  box(0.16, 2.25, 0.14, frameX, 2.25, z + 1.5, wood, 'SHOP_WINDOW_JAMB_B_' + label);
  box(0.16, 0.14, 5.64, frameX, 1.18, z - 1.25, wood, 'SHOP_WINDOW_SILL_' + label);
  box(0.16, 0.14, 5.64, frameX, 3.32, z - 1.25, wood, 'SHOP_WINDOW_HEADER_' + label);
  box(0.12, 2.2, 0.12, frontX - side * 0.04, 2.25, z - 1.25, darkMetal, 'SHOP_WINDOW_MULLION_' + label);
  for (let slat = 0; slat < 13; slat++) {
    box(0.08, 0.065, 2.7, frontX, 1.48 + slat * 0.12, z + 3.45, paintedMetal, 'ROLLER_SHUTTER_SLAT_' + label + '_' + slat);
  }
  box(0.14, 2.45, 2.95, frontX, 1.35, z + 3.45, darkMetal, 'ROLLER_SHUTTER_RECESS_' + label);

  // Upper windows and balcony railing provide real silhouette variation.
  for (const offset of [-3.5, 0, 3.5]) {
    const windowMat = variant === 2 ? warmGlass : glass;
    plane(2.25, 1.75, frontX, 6.65, z + offset, windowMat, rotation, 'UPPER_WINDOW_' + label + '_' + offset);
    box(0.12, 1.95, 2.45, frontX, 6.65, z + offset, darkMetal, 'UPPER_WINDOW_FRAME_' + label + '_' + offset);
  }
  box(1.4, 0.14, 10.6, side * 5.95, 5.35, z, concrete, 'BALCONY_SLIGHT_' + label);
  for (const offset of [-4.8, -2.4, 0, 2.4, 4.8]) {
    box(0.1, 0.85, 0.1, side * 5.95, 5.83, z + offset, darkMetal, 'BALCONY_POST_' + label);
  }
  box(0.1, 0.1, 10.6, side * 5.95, 6.26, z, darkMetal, 'BALCONY_RAIL_' + label);

  // Fabric awning with steel supports.
  const awning = box(1.55, 0.17, 6.1, side * 5.9, 3.72, z - 0.5, variant % 2 ? paleFabric : fabric, 'SHOP_AWNING_' + label);
  awning.rotation.z = side * -0.07;
  for (const offset of [-2.65, 2.65]) {
    box(0.075, 1.6, 0.075, side * 5.25, 2.95, z - 0.5 + offset, darkMetal, 'AWNING_SUPPORT_' + label + '_' + offset);
  }

  addSign(label, side, z - 4.6, signColor);

  // Drain pipe, cable conduit, rooftop vent and water tank.
  box(0.18, 7.8, 0.18, side * 6.58, 4.3, z + 5.75, paintedMetal, 'DRAIN_PIPE_' + label);
  box(1.3, 0.55, 1.3, centreX + side * 1.9, 9.95, z - 4.2, darkMetal, 'ROOF_VENT_' + label);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.78, 1.65, 12), paintedMetal);
  tank.position.set(centreX - side * 2.1, 10.4, z + 3.6);
  tank.castShadow = true;
  world.add(tank);

  if (variant === 2) {
    const lamp = new THREE.PointLight(0xffae68, 2.1, 12, 2);
    lamp.position.set(side * 7.1, 4.1, z - 1.1);
    lightGroup.add(lamp);
  }
}

addFacade(-1, -18, 'HIMALAYA TEA', '#563d31', 0);
addFacade(-1, -2, 'BAIDYA GENERAL', '#39484a', 1);
addFacade(-1, 14, 'KALDAR RADIO', '#584630', 2);
addFacade(1, -18, 'OLD MARKET', '#394a45', 2);
addFacade(1, -2, 'VALLEY SUPPLY', '#5b4532', 1);
addFacade(1, 14, 'MOUNTAIN CAFE', '#493d36', 0);

// Road, footpaths and a wider district ground plane.
const ground = new THREE.Mesh(new THREE.PlaneGeometry(42, 76), concrete);
ground.rotation.x = -Math.PI / 2;
ground.position.set(0, -0.12, -2);
ground.name = 'MARKET_DISTRICT_GROUND';
ground.receiveShadow = true;
world.add(ground);
const road = new THREE.Mesh(new THREE.PlaneGeometry(12, 76), asphalt);
road.rotation.x = -Math.PI / 2;
road.position.set(0, 0.012, -2);
road.name = 'WET_ASPHALT_ROAD';
road.receiveShadow = true;
world.add(road);

const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x9b9689, roughness: 0.93 });
for (const side of [-1, 1]) {
  const footpath = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 76), sidewalkMat);
  footpath.rotation.x = -Math.PI / 2;
  footpath.position.set(side * 7.8, 0.025, -2);
  footpath.receiveShadow = true;
  world.add(footpath);
  box(0.22, 0.17, 76, side * 6.05, 0.085, -2, concrete, 'CONTINUOUS_KERB_' + side);
  for (let index = 0; index < 15; index++) {
    const z = -37 + index * 5;
    box(0.045, 0.035, 2.2, 0, 0.04, z, new THREE.MeshStandardMaterial({ color: 0xe1d9bd, roughness: 0.86 }), 'ROAD_CENTRE_MARK_' + index);
  }
  for (let index = 0; index < 10; index++) {
    box(0.14, 0.08, 0.22, side * 7.4, 0.09, -34 + index * 7, darkMetal, 'PAVING_STONE_JOINT_' + side + '_' + index);
  }
}

// Irregular reflective patches break up the road's uniform roughness.
function addPuddle(x, z, sx, sz, rotation = 0) {
  const shape = new THREE.Shape();
  shape.moveTo(-sx * 0.48, -sz * 0.1);
  shape.quadraticCurveTo(-sx * 0.55, -sz * 0.42, -sx * 0.12, -sz * 0.48);
  shape.quadraticCurveTo(sx * 0.35, -sz * 0.52, sx * 0.49, -sz * 0.08);
  shape.quadraticCurveTo(sx * 0.56, sz * 0.32, sx * 0.12, sz * 0.48);
  shape.quadraticCurveTo(-sx * 0.32, sz * 0.53, -sx * 0.48, -sz * 0.1);
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape, 12), puddleMat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.rotation.z = rotation;
  mesh.position.set(x, 0.035, z);
  mesh.receiveShadow = true;
  mesh.name = 'ROAD_PUDDLE';
  wetGroup.add(mesh);
}
addPuddle(-2.9, -26, 2.8, 1.6, 0.2);
addPuddle(2.1, -19, 2.2, 1.1, -0.3);
addPuddle(-1.2, -9, 3.2, 1.5, 0.1);
addPuddle(3.4, 2, 1.9, 1.0, 0.5);
addPuddle(-3.4, 14, 2.6, 1.4, -0.2);
addPuddle(1.1, 25, 3.1, 1.5, 0.3);

// Street lamps, warm practical light pools and overhead utility cables.
for (const side of [-1, 1]) {
  for (const z of [-26, -6, 15, 31]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.12, 5.1, 9), darkMetal);
    pole.position.set(side * 8.8, 2.55, z);
    pole.castShadow = true;
    world.add(pole);
    const arm = box(1.25, 0.08, 0.08, side * 8.25, 5.0, z, darkMetal, 'STREET_LAMP_ARM');
    arm.rotation.z = side * -0.16;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), warmGlass);
    bulb.position.set(side * 7.65, 4.9, z);
    world.add(bulb);
    const light = new THREE.PointLight(0xffb875, 2.4, 11, 2);
    light.position.copy(bulb.position);
    lightGroup.add(light);
  }
}

function addCable(points, radius = 0.035) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x,y,z]) => new THREE.Vector3(x,y,z)));
  const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, radius, 6, false), darkMetal);
  cable.castShadow = true;
  world.add(cable);
}
addCable([[-7.1, 8.8, -34], [-3.4, 8.2, -20], [0, 8.0, -4], [4.0, 8.3, 15], [7.2, 8.8, 32]]);
addCable([[7.2, 9.7, -34], [3.1, 9.2, -16], [-1.7, 9.1, 2], [-4.7, 9.4, 17], [-7.2, 9.7, 32]]);

// Wooden produce crates, stacked pallets, bins and a market handcart.
function addCrate(x, y, z, scale = 1) {
  box(0.9 * scale, 0.65 * scale, 0.72 * scale, x, y + 0.325 * scale, z, wood, 'MARKET_PRODUCE_CRATE');
  for (let slat = 0; slat < 4; slat++) {
    box(0.035, 0.48 * scale, 0.75 * scale, x - 0.47 * scale + slat * 0.31 * scale, y + 0.34 * scale, z, paleFabric, 'CRATE_SLAT');
  }
}
addCrate(-6.6, 0.15, -11);
addCrate(-7.1, 0.15, -10.2, 0.86);
addCrate(6.65, 0.15, 11);
addCrate(7.25, 0.15, 11.4, 0.9);
box(0.15, 0.55, 0.15, 6.6, 0.28, -30, darkMetal, 'MARKET_SIGN_POST');
box(1.2, 0.65, 0.08, 6.6, 0.68, -30, wood, 'MARKET_WAYFINDING_BOARD');
box(1.3, 0.1, 2.2, -7.8, 0.18, 21, wood, 'STACKED_PALLET');
box(1.3, 0.1, 2.2, -7.8, 0.32, 21, wood, 'STACKED_PALLET_TOP');

function mountain(x, z, radius, height, color) {
  const geometry = new THREE.ConeGeometry(radius, height, 7, 2);
  const material = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, height * 0.43, z);
  mesh.rotation.y = x * 0.017;
  mesh.receiveShadow = true;
  backdropGroup.add(mesh);
}
mountain(-35, -55, 20, 34, 0x647779);
mountain(-8, -68, 27, 48, 0x52666d);
mountain(27, -58, 22, 39, 0x596d70);
mountain(53, -72, 28, 52, 0x465e65);

function setWet(enabled) {
  wetGroup.visible = enabled;
  document.getElementById('toggle-wet').classList.toggle('active', enabled);
  document.getElementById('toggle-wet').textContent = 'WET STREET: ' + (enabled ? 'ON' : 'OFF');
}
function setLights(enabled) {
  lightGroup.visible = enabled;
  lightGroup.traverse(object => { if (object.isLight) object.visible = enabled; });
  document.getElementById('toggle-lights').classList.toggle('active', enabled);
  document.getElementById('toggle-lights').textContent = 'PRACTICAL LIGHTS: ' + (enabled ? 'ON' : 'OFF');
}

document.getElementById('toggle-wet').addEventListener('click', () => setWet(!wetGroup.visible));
document.getElementById('toggle-lights').addEventListener('click', () => {
  practicalLightsEnabled = !practicalLightsEnabled;
  setLights(practicalLightsEnabled);
});
function setAuthoredMode(enabled) {
  authoredMode = enabled;
  world.visible = !enabled;
  backdropGroup.visible = !enabled;
  authoredGroup.visible = enabled;
  modelReviewLights.visible = enabled;
  lightGroup.visible = !enabled && practicalLightsEnabled;
  scene.background = enabled ? new THREE.Color(0x7a888c) : defaultSceneBackground.clone();
  scene.fog = enabled ? null : defaultSceneFog;
  document.getElementById('toggle-authored').classList.toggle('active', enabled);
  document.getElementById('toggle-authored').textContent = 'STREET LAMP: ' + (enabled ? 'ON' : 'OFF');
  document.getElementById('lab-title').textContent = enabled ? 'STREET LAMP 01 — CC0 MODEL REVIEW' : 'KALDAR — OLD MARKET';
  document.getElementById('lab-subtitle').textContent = enabled
    ? 'POLY HAVEN · JOSH DEAN · 3.87 M · ' + authoredModelStats.triangles.toLocaleString('en-US') + ' TRIANGLES'
    : 'WET EVENING · STREET-LEVEL ART DIRECTION TEST';
  document.getElementById('lab-status').innerHTML = enabled
    ? '<strong>POLY HAVEN CC0 MODEL REVIEW · NOT APPROVED FOR GAMEPLAY</strong><br>Street Lamp 01 by Josh Dean. A 3.87 m decorative prop with metal and glass PBR materials. The mesh has no gameplay collision, light logic, wiring or navigation; those must be authored separately.'
    : '<strong>VISUAL QUALITY LAB · PREVIEW ONLY</strong><br>Poly Haven CC0 asphalt and concrete PBR maps, wet-surface accents, modular market facades and practical lighting. Switch to Street Lamp 01 for a measured asset review.';
  if (enabled) {
    camera.position.set(5.4, 4.3, 6.4);
    controls.target.set(0, 1.88, 0);
  } else {
    camera.position.set(0.2, 2.5, 25.5);
    controls.target.set(0, 3.1, -8);
  }
  controls.update();
}
document.getElementById('toggle-authored').addEventListener('click', () => setAuthoredMode(!authoredMode));
document.getElementById('reset-camera').addEventListener('click', () => {
  setAuthoredMode(authoredMode);
});
window.addEventListener('keydown', event => {
  if (event.code === 'KeyR') document.getElementById('reset-camera').click();
});

function snapshot() {
  let meshes = 0;
  scene.traverse(object => { if (object.isMesh) meshes++; });
  return {
    ready: true,
    sceneMeshes: meshes,
    pbrMaterials,
    generatedTextures: trackedTextures.size,
    mappedPbrMaterials: [...trackedMaterials].filter(material => material.map && material.normalMap && material.roughnessMap).length,
    pbrMapsLoaded,
    materialSource,
    authoredModel: authoredModelStats,
    authoredMode,
    authoredVisible: authoredGroup.visible,
    studioLightingVisible: modelReviewLights.visible,
    sceneFogEnabled: !!scene.fog,
    proceduralVisible: world.visible,
    marketBuildings: 6,
    shopSigns: 6,
    streetLights: 8,
    puddles: wetGroup.children.length,
    wetSurfaceVisible: wetGroup.visible,
    practicalLightsVisible: lightGroup.visible,
    shadowsEnabled: renderer.shadowMap.enabled,
    renderer: renderer.info.render.calls,
    library: 'Three.js 0.160.0 local npm dependency',
    authoredSource: 'Poly Haven Street Lamp 01 · CC0'
  };
}
const summary = snapshot();
document.getElementById('metric-meshes').textContent = String(summary.sceneMeshes);
document.getElementById('metric-pbr').textContent = String(summary.mappedPbrMaterials);
document.getElementById('metric-lights').textContent = String(summary.streetLights);
document.getElementById('metric-triangles').textContent = authoredModelStats.triangles.toLocaleString('en-US');
window.__IRON_VEIL_VISUAL_LAB__ = { ready: true, snapshot };
loading.classList.add('hide');

function resize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, smokeMode ? 1 : 1.6));
}
window.addEventListener('resize', resize);

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
