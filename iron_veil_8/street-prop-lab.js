import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const canvas = document.getElementById('prop-canvas');
const loading = document.getElementById('loading');
const catalog = document.getElementById('catalog');
const inspector = document.getElementById('inspector');
const smokeMode = new URLSearchParams(location.search).get('smoke') === '1';

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !smokeMode,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, smokeMode ? 1 : 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x17242b);
scene.fog = new THREE.Fog(0x17242b, 30, 74);
const camera = new THREE.PerspectiveCamera(47, window.innerWidth / window.innerHeight, 0.1, 120);
camera.position.set(24, 21, 27);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.5, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.minDistance = 12;
controls.maxDistance = 56;
controls.maxPolarAngle = Math.PI * 0.48;
controls.update();

scene.add(new THREE.HemisphereLight(0xc8dbe1, 0x3a312b, 1.45));
const key = new THREE.DirectionalLight(0xffe4c2, 3.25);
key.position.set(-12, 24, 14);
key.castShadow = true;
key.shadow.mapSize.set(smokeMode ? 1024 : 2048, smokeMode ? 1024 : 2048);
key.shadow.camera.left = -28;
key.shadow.camera.right = 28;
key.shadow.camera.top = 26;
key.shadow.camera.bottom = -26;
key.shadow.camera.near = 1;
key.shadow.camera.far = 70;
key.shadow.bias = -0.0002;
scene.add(key);
const fill = new THREE.DirectionalLight(0xa5c5d6, 1.35);
fill.position.set(15, 11, -15);
scene.add(fill);
const warmRim = new THREE.DirectionalLight(0xd79a67, 0.9);
warmRim.position.set(-18, 7, -18);
scene.add(warmRim);

const world = new THREE.Group();
world.name = 'KALDAR_STREET_PROP_REVIEW_STAGE';
scene.add(world);
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(42, 24),
  new THREE.MeshStandardMaterial({ color: 0x343a3a, roughness: 0.92, metalness: 0.02 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.18;
ground.receiveShadow = true;
world.add(ground);

const concrete = new THREE.MeshStandardMaterial({ color: 0x73736d, roughness: 0.93 });
const edgeConcrete = new THREE.MeshStandardMaterial({ color: 0x454a49, roughness: 0.86 });
const wood = new THREE.MeshStandardMaterial({ color: 0x694a30, roughness: 0.91 });
const darkWood = new THREE.MeshStandardMaterial({ color: 0x34271f, roughness: 0.96 });
const galvanized = new THREE.MeshStandardMaterial({ color: 0x5a676a, metalness: 0.72, roughness: 0.42 });
const redPaint = new THREE.MeshStandardMaterial({ color: 0x982f24, roughness: 0.76 });
const yellowPaint = new THREE.MeshStandardMaterial({ color: 0xd69a34, roughness: 0.72 });
const stripeFabric = (() => {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b9a07c';
  ctx.fillRect(0, 0, c.width, c.height);
  for (let x = 0; x < c.width; x += 32) {
    ctx.fillStyle = x % 64 === 0 ? '#7c3026' : '#d4c0a0';
    ctx.fillRect(x, 0, 18, c.height);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.94, side: THREE.DoubleSide });
})();

const positions = [
  [-15, -5], [-7.5, -5], [0, -5], [7.5, -5], [15, -5],
  [-15, 5], [-7.5, 5], [0, 5], [7.5, 5], [15, 5]
];
const slots = [];
const cards = [];
const modelSpecs = [
  { id: 'concrete_road_barrier_02', title: 'Concrete Road Barrier 02', category: 'security', group: 'BARRIERS', fit: 2.8, path: 'concrete_road_barrier_02/concrete_road_barrier_02_1k.gltf' },
  { id: 'portable_generator', title: 'Portable Generator', category: 'utility', group: 'UTILITIES', fit: 0.82, path: 'portable_generator/portable_generator_1k.gltf' },
  { id: 'utility_box_02', title: 'Utility Box 02', category: 'utility', group: 'UTILITIES', fit: 1.2, path: 'utility_box_02/utility_box_02_1k.gltf' },
  { id: 'metal_trash_can', title: 'Metal Trash Can', category: 'street', group: 'STREET FURNITURE', fit: 0.86, path: 'metal_trash_can/metal_trash_can_1k.gltf' },
  { id: 'plastic_crate_01', title: 'Plastic Crate 01', category: 'market', group: 'MARKET', fit: 0.46, path: 'plastic_crate_01/plastic_crate_01_1k.gltf' },
  { id: 'wooden_crate_01', title: 'Wooden Crate 01', category: 'market', group: 'MARKET', fit: 0.78, path: 'wooden_crate_01/wooden_crate_01_1k.gltf' },
  { id: 'wicker_basket_01', title: 'Wicker Basket 01', category: 'market', group: 'MARKET', fit: 0.48, path: 'wicker_basket_01/wicker_basket_01_1k.gltf' },
  { id: 'round_wooden_table_01', title: 'Round Wooden Table 01', category: 'market', group: 'MARKET', fit: 1.12, path: 'round_wooden_table_01/round_wooden_table_01_1k.gltf' }
];

function makeCard(title, group, category, credit) {
  const card = document.createElement('article');
  card.className = 'asset-card';
  card.dataset.category = category;
  card.setAttribute('role', 'button');
  card.tabIndex = 0;
  const slotIndex = slots.length - 1;
  card.addEventListener('click', () => focusSlot(slotIndex));
  card.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); focusSlot(slotIndex); }
  });
  card.innerHTML = '<div class="asset-name"></div><div class="asset-meta"><span class="asset-kind"></span> · ' + credit + '</div>';
  card.querySelector('.asset-name').textContent = title;
  card.querySelector('.asset-kind').textContent = group;
  catalog.appendChild(card);
  cards.push(card);
  return card;
}

function makeSlot(index, title, group, category, credit) {
  const holder = new THREE.Group();
  holder.name = 'REVIEW_SLOT_' + String(index + 1).padStart(2, '0') + '_' + title.replace(/[^A-Z0-9]+/gi, '_').toUpperCase();
  holder.position.set(positions[index][0], 0, positions[index][1]);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 4.05), concrete);
  plinth.position.y = -0.04;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  holder.add(plinth);
  const inset = new THREE.Mesh(new THREE.BoxGeometry(4.42, 0.045, 3.87), edgeConcrete);
  inset.position.y = 0.095;
  holder.add(inset);
  world.add(holder);
  slots.push({ holder, category, title, plinth, inset });
  makeCard(title, group, category, credit);
  return holder;
}

function countTriangles(root) {
  let count = 0;
  let meshCount = 0;
  root.traverse(node => {
    if (!node.isMesh || !node.geometry) return;
    meshCount++;
    const geometry = node.geometry;
    const position = geometry.getAttribute('position');
    const index = geometry.getIndex();
    count += index ? index.count / 3 : (position?.count || 0) / 3;
  });
  return { triangles: Math.round(count), meshes: meshCount };
}

async function loadAuthoredModels() {
  const loader = new GLTFLoader();
  const stats = [];
  for (let i = 0; i < modelSpecs.length; i++) {
    const spec = modelSpecs[i];
    const slot = makeSlot(i, spec.title, spec.group, spec.category, 'CC0 / Poly Haven');
    const gltf = await loader.loadAsync('/assets/environment/street_prop_kit/' + spec.path);
    const model = gltf.scene;
    model.name = 'POLYHAVEN_CC0_' + spec.id.toUpperCase();
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const largestAxis = Math.max(size.x, size.y, size.z) || 1;
    const scale = spec.fit / largestAxis;
    model.scale.setScalar(scale);
    model.position.set(-center.x * scale, -bounds.min.y * scale + 0.13, -center.z * scale);
    model.traverse(node => {
      if (!node.isMesh) return;
      node.castShadow = true;
      node.receiveShadow = true;
      if (Array.isArray(node.material)) node.material.forEach(material => { if (material) material.needsUpdate = true; });
      else if (node.material) node.material.needsUpdate = true;
    });
    slot.add(model);
    // Box3.setFromObject needs fresh ancestor matrices as well as model-local matrices.
    // Updating only the model leaves its slot's world transform stale during async loading.
    world.updateMatrixWorld(true);
    const fittedBounds = new THREE.Box3().setFromObject(model);
    slots[i].modelRoot = model;
    const meshStats = countTriangles(model);
    const materialMap = new Map();
    model.traverse(node => {
      if (!node.isMesh || !node.material) return;
      for (const material of (Array.isArray(node.material) ? node.material : [node.material])) {
        if (material) materialMap.set(material.uuid, material.name || material.type || 'Unnamed material');
      }
    });
    const dimensionsM = {
      x: Number((size.x * scale).toFixed(3)),
      y: Number((size.y * scale).toFixed(3)),
      z: Number((size.z * scale).toFixed(3))
    };
    const stageWidth = THREE.MathUtils.clamp(dimensionsM.x + 0.82, 2.2, 4.3);
    const stageDepth = THREE.MathUtils.clamp(dimensionsM.z + 0.82, 2.2, 4.3);
    slots[i].plinth.geometry.dispose();
    slots[i].plinth.geometry = new THREE.BoxGeometry(stageWidth, 0.22, stageDepth);
    slots[i].inset.geometry.dispose();
    slots[i].inset.geometry = new THREE.BoxGeometry(stageWidth - 0.18, 0.045, stageDepth - 0.18);
    slots[i].focusBounds = fittedBounds.clone();
    const reviewData = {
      id: spec.id,
      title: spec.title,
      meshes: meshStats.meshes,
      triangles: meshStats.triangles,
      materials: materialMap.size,
      materialNames: [...materialMap.values()],
      sourceDimensionsM: { x: Number(size.x.toFixed(3)), y: Number(size.y.toFixed(3)), z: Number(size.z.toFixed(3)) },
      dimensionsM,
      source: 'Poly Haven CC0 1K glTF',
      loaded: true,
      visualApproval: 'PENDING',
      damageDetailApproval: 'PENDING',
      devicePerformanceApproval: 'PENDING'
    };
    slots[i].reviewData = reviewData;
    stats.push(reviewData);
    console.log('Loaded Kaldar prop:', spec.id, meshStats);
  }
  return stats;
}

function addBollardVariant(parent, x, material, style) {
  const post = new THREE.Group();
  post.position.set(x, 0.13, 0);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.16, 16), galvanized);
  base.position.y = 0.08;
  post.add(base);
  const bodyHeight = style === 'concrete' ? 0.72 : 0.82;
  const bodyRadius = style === 'slim' ? 0.085 : 0.13;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(bodyRadius * 0.94, bodyRadius, bodyHeight, 16), material);
  body.position.y = 0.16 + bodyHeight / 2;
  post.add(body);
  if (style !== 'concrete') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(bodyRadius * 1.02, 0.022, 6, 18), style === 'painted' ? yellowPaint : concrete);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.16 + bodyHeight * 0.68;
    post.add(ring);
  }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(bodyRadius * 0.94, bodyRadius, 0.065, 16), style === 'concrete' ? concrete : galvanized);
  cap.position.y = 0.16 + bodyHeight + 0.02;
  post.add(cap);
  post.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
  parent.add(post);
}

function buildBollardSet(slot) {
  const group = new THREE.Group();
  group.name = 'AUTHORED_KALDAR_BOLLARD_VARIANTS';
  addBollardVariant(group, -1.05, edgeConcrete, 'concrete');
  addBollardVariant(group, 0, redPaint, 'painted');
  addBollardVariant(group, 1.05, galvanized, 'slim');
  slot.add(group);
}

function addBox(parent, material, size, position, name) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), material);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildMarketStall(slot) {
  const group = new THREE.Group();
  group.name = 'AUTHORED_KALDAR_MARKET_STALL_FRAME';
  const legPositions = [[-1.05, -0.42], [1.05, -0.42], [-1.05, 0.42], [1.05, 0.42]];
  for (const [x, z] of legPositions) {
    addBox(group, wood, [0.11, 1.68, 0.11], [x, 0.97, z], 'MARKET_STALL_TIMBER_LEG');
    addBox(group, galvanized, [0.14, 0.05, 0.14], [x, 0.14, z], 'MARKET_STALL_FOOT_PLATE');
  }
  addBox(group, darkWood, [2.55, 0.12, 1.12], [0, 1.8, 0], 'MARKET_STALL_TABLE_FRAME');
  for (let i = 0; i < 7; i++) {
    addBox(group, wood, [2.48, 0.045, 0.13], [0, 1.89, -0.48 + i * 0.16], 'MARKET_STALL_TABLE_SLAT');
  }
  addBox(group, wood, [2.7, 0.08, 1.46], [0, 2.75, 0], 'MARKET_STALL_CANOPY_FRAME');
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.035, 1.5), stripeFabric);
  canopy.position.y = 2.82;
  canopy.castShadow = true;
  group.add(canopy);
  for (const x of [-1.36, 1.36]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.4, 1.52), stripeFabric);
    side.position.set(x, 2.56, 0);
    group.add(side);
  }
  group.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
  slot.add(group);
}

function buildProceduralProps() {
  const bollardSlot = makeSlot(8, 'Bollard Set — Three Street Types', 'STREET FURNITURE', 'street', 'AUTHORED / PROCEDURAL');
  buildBollardSet(bollardSlot);
  const stallSlot = makeSlot(9, 'Kaldar Market Stall Frame', 'MARKET', 'market', 'AUTHORED / PROCEDURAL');
  buildMarketStall(stallSlot);
}

let loadedModels = [];
let allReady = false;
let activeFilter = 'all';
let focusedSlot = null;

function renderInspector(index) {
  const slot = slots[index];
  if (!slot) return;
  const data = slot.reviewData;
  inspector.hidden = false;
  document.getElementById('inspect-title').textContent = slot.title;
  const size = data?.dimensionsM;
  document.getElementById('inspect-size').textContent = size
    ? size.x.toFixed(2) + ' × ' + size.y.toFixed(2) + ' × ' + size.z.toFixed(2)
    : 'Procedural';
  document.getElementById('inspect-meshes').textContent = data ? String(data.meshes) : String(countTriangles(slot.holder).meshes);
  document.getElementById('inspect-tris').textContent = data ? data.triangles.toLocaleString() : countTriangles(slot.holder).triangles.toLocaleString();
  document.getElementById('inspect-materials').textContent = data ? String(data.materials) : 'Authored';
  document.getElementById('inspect-gate').textContent = data
    ? 'VISUAL: PENDING · DAMAGE DETAIL: PENDING · DEVICE PERFORMANCE: PENDING'
    : 'AUTHORED REVIEW GROUP · VISUAL, DAMAGE-DETAIL AND DEVICE-PERFORMANCE APPROVAL: PENDING';
}

function getSlotFocusBounds(slot) {
  // Refresh the scene ancestry first. This makes every returned Box3 world-space,
  // including slots that were populated before the first render frame.
  world.updateMatrixWorld(true);
  if (slot.modelRoot) return new THREE.Box3().setFromObject(slot.modelRoot);
  const bounds = new THREE.Box3();
  for (const child of slot.holder.children) {
    if (child === slot.plinth || child === slot.inset) continue;
    bounds.expandByObject(child);
  }
  return bounds.isEmpty() ? new THREE.Box3().setFromObject(slot.holder) : bounds;
}

function measureProjectedBounds(bounds) {
  if (!bounds || bounds.isEmpty()) return null;
  const corners = [
    new THREE.Vector3(bounds.min.x, bounds.min.y, bounds.min.z),
    new THREE.Vector3(bounds.min.x, bounds.min.y, bounds.max.z),
    new THREE.Vector3(bounds.min.x, bounds.max.y, bounds.min.z),
    new THREE.Vector3(bounds.min.x, bounds.max.y, bounds.max.z),
    new THREE.Vector3(bounds.max.x, bounds.min.y, bounds.min.z),
    new THREE.Vector3(bounds.max.x, bounds.min.y, bounds.max.z),
    new THREE.Vector3(bounds.max.x, bounds.max.y, bounds.min.z),
    new THREE.Vector3(bounds.max.x, bounds.max.y, bounds.max.z)
  ];
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  const projected = corners.map(point => point.project(camera));
  const projectedCenter = bounds.getCenter(new THREE.Vector3()).project(camera);
  const minX = Math.min(...projected.map(point => point.x));
  const maxX = Math.max(...projected.map(point => point.x));
  const minY = Math.min(...projected.map(point => point.y));
  const maxY = Math.max(...projected.map(point => point.y));
  const minZ = Math.min(...projected.map(point => point.z));
  const maxZ = Math.max(...projected.map(point => point.z));
  return {
    widthFraction: Number(((maxX - minX) / 2).toFixed(3)),
    heightFraction: Number(((maxY - minY) / 2).toFixed(3)),
    centerX: Number(projectedCenter.x.toFixed(3)),
    centerY: Number(projectedCenter.y.toFixed(3)),
    boundsCenterX: Number(((minX + maxX) / 2).toFixed(3)),
    boundsCenterY: Number(((minY + maxY) / 2).toFixed(3)),
    visible: minX >= -1 && maxX <= 1 && minY >= -1 && maxY <= 1 && minZ >= -1 && maxZ <= 1
  };
}

function focusSlot(index) {
  const slot = slots[index];
  if (!slot) return;
  if (!slot.holder.visible) applyFilter('all');
  focusedSlot = index;
  const bounds = getSlotFocusBounds(slot);
  slot.currentFocusBounds = bounds;
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const radius = Math.max(size.length() * 0.5, 0.18);
  const verticalHalfFov = THREE.MathUtils.degToRad(camera.fov) * 0.5;
  const horizontalHalfFov = Math.atan(Math.tan(verticalHalfFov) * camera.aspect);
  const limitingHalfFov = Math.min(verticalHalfFov, horizontalHalfFov);
  const distance = Math.max(0.8, radius / Math.sin(limitingHalfFov) * 1.35);
  const viewDirection = new THREE.Vector3(0.82, 0.58, 1).normalize();
  controls.target.copy(center);
  camera.position.copy(center).addScaledVector(viewDirection, distance);
  controls.minDistance = Math.max(0.28, distance * 0.45);
  controls.maxDistance = Math.max(16, distance * 4.5);
  controls.update();
  camera.updateMatrixWorld(true);
  renderInspector(index);
}

function applyFilter(filter) {
  activeFilter = filter;
  for (const slot of slots) slot.holder.visible = filter === 'all' || slot.category === filter;
  for (const card of cards) card.hidden = filter !== 'all' && card.dataset.category !== filter;
  document.querySelectorAll('[data-filter]').forEach(button => {
    button.classList.toggle('active', button.dataset.filter === filter);
  });
  return {
    filter,
    visibleSlots: slots.filter(slot => slot.holder.visible).length,
    visibleCards: cards.filter(card => !card.hidden).length
  };
}

document.querySelectorAll('[data-filter]').forEach(button => {
  button.addEventListener('click', () => applyFilter(button.dataset.filter));
});

try {
  loadedModels = await loadAuthoredModels();
  buildProceduralProps();
  allReady = true;
  loading.style.display = 'none';
} catch (error) {
  loading.innerHTML = 'Street prop review could not load<small>' + String(error.message || error).replace(/[<>]/g, '') + '</small>';
  console.error(error);
}

function snapshot() {
  const filterState = applyFilter(activeFilter);
  world.updateMatrixWorld(true);
  return {
    ready: allReady,
    expectedImportedAssets: modelSpecs.length,
    loadedAssets: loadedModels.length,
    authoredProceduralGroups: slots.filter(slot => slot.title.startsWith('Bollard') || slot.title.startsWith('Kaldar Market')).length,
    triangles: loadedModels.reduce((sum, item) => sum + item.triangles, 0),
    meshes: loadedModels.reduce((sum, item) => sum + item.meshes, 0),
    models: loadedModels,
    slotCount: slots.length,
    filter: activeFilter,
    focusedSlot,
    focusedTitle: focusedSlot === null ? null : slots[focusedSlot]?.title || null,
    focusedModel: focusedSlot === null ? null : slots[focusedSlot]?.reviewData || null,
    focusedPosition: focusedSlot === null ? null : slots[focusedSlot]?.holder.position.toArray() || null,
    focusedCenter: focusedSlot === null ? null : slots[focusedSlot]?.currentFocusBounds?.getCenter(new THREE.Vector3()).toArray() || null,
    focusedProjection: focusedSlot === null ? null : measureProjectedBounds(slots[focusedSlot]?.currentFocusBounds),
    cameraTarget: controls.target.toArray(),
    render: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures },
    filterState
  };
}
window.__IRON_VEIL_STREET_PROP_LAB__ = { snapshot };

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

