import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.getElementById('city-canvas');
const loading = document.getElementById('loading');
const status = document.getElementById('city-status');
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
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8a9a9b);
scene.fog = new THREE.Fog(0x8a9a9b, 360, 620);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(220, 250, 280);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.minDistance = 100;
controls.maxDistance = 560;
controls.maxPolarAngle = Math.PI * 0.49;
controls.update();

scene.add(new THREE.HemisphereLight(0xd9ecf0, 0x50524b, 1.9));
const keyLight = new THREE.DirectionalLight(0xffe0b5, 2.0);
keyLight.position.set(-170, 230, 130);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0x8dc3d8, 0.8);
fillLight.position.set(170, 100, -190);
scene.add(fillLight);

const root = new THREE.Group();
root.name = 'KALDAR_CITY_LEVEL_0';
scene.add(root);
const districtGroup = new THREE.Group();
const roadGroup = new THREE.Group();
const sidewalkGroup = new THREE.Group();
const routeGroup = new THREE.Group();
const buildingGroup = new THREE.Group();
const coverGroup = new THREE.Group();
const objectiveGroup = new THREE.Group();
const labelGroup = new THREE.Group();
root.add(districtGroup, roadGroup, sidewalkGroup, routeGroup, buildingGroup, coverGroup, objectiveGroup, labelGroup);

const materials = {
  ground: new THREE.MeshStandardMaterial({ color: 0x626e69, roughness: 1 }),
  district: [
    new THREE.MeshStandardMaterial({ color: 0x65736e, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0x6b7772, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0x626e75, roughness: 1 })
  ],
  road: new THREE.MeshStandardMaterial({ color: 0x333d42, roughness: 0.95 }),
  sidewalk: new THREE.MeshStandardMaterial({ color: 0x8d928a, roughness: 1 }),
  alley: new THREE.MeshStandardMaterial({ color: 0x4a5556, roughness: 1 }),
  building: [
    new THREE.MeshStandardMaterial({ color: 0x8c9692, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: 0x777f7d, roughness: 0.94 }),
    new THREE.MeshStandardMaterial({ color: 0x9a9b91, roughness: 0.96 }),
    new THREE.MeshStandardMaterial({ color: 0x6f7d7f, roughness: 0.92 })
  ],
  roof: new THREE.MeshStandardMaterial({ color: 0x505b5e, roughness: 0.88 }),
  window: new THREE.MeshStandardMaterial({ color: 0x233b47, roughness: 0.34, metalness: 0.18 }),
  door: new THREE.MeshStandardMaterial({ color: 0x303a3a, roughness: 0.88 }),
  cover: new THREE.MeshStandardMaterial({ color: 0x59645f, roughness: 1 }),
  objective: new THREE.MeshStandardMaterial({ color: 0xf0c66d, emissive: 0x704a16, emissiveIntensity: 0.35, roughness: 0.38 }),
  campaign: new THREE.MeshStandardMaterial({ color: 0x67d4cf, emissive: 0x155a59, emissiveIntensity: 0.5, roughness: 0.32 })
};
const routeColors = { west: 0x62b7ec, central: 0xe9bd69, 'central-bypass': 0xe9bd69, east: 0x83cfa4, cross: 0xabb8bb, alley: 0x7e9298 };
const routeMaterials = Object.fromEntries(Object.entries(routeColors).map(([key, color]) => [
  key,
  new THREE.LineDashedMaterial({ color, dashSize: 5, gapSize: 3, transparent: true, opacity: key === 'cross' || key === 'alley' ? 0.5 : 0.95 })
]));

function addBox(group, width, height, depth, x, y, z, material, name = '') {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  if (name) mesh.name = name;
  group.add(mesh);
  return mesh;
}
function addLabel(text, position, options = {}) {
  const width = 512, height = 128;
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = width;
  labelCanvas.height = height;
  const ctx = labelCanvas.getContext('2d');
  ctx.fillStyle = 'rgba(7,15,21,0.82)';
  ctx.fillRect(8, 12, width - 16, height - 24);
  ctx.strokeStyle = options.color || '#dce9ec';
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 14, width - 20, height - 28);
  ctx.fillStyle = options.color || '#eef5f5';
  ctx.font = '900 39px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.toUpperCase(), width / 2, height / 2);
  const texture = new THREE.CanvasTexture(labelCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
  sprite.position.set(position[0], position[1], position[2]);
  sprite.scale.set(options.width || 20, options.height || 5, 1);
  labelGroup.add(sprite);
  return sprite;
}
function addRouteLine(route) {
  let points;
  if (route.axis === 'x') {
    const x = route.centre;
    points = [new THREE.Vector3(x, 0.23, route.zMin), new THREE.Vector3(x, 0.23, route.zMax)];
  } else {
    const z = route.centre;
    points = [new THREE.Vector3(route.xMin, 0.23, z), new THREE.Vector3(route.xMax, 0.23, z)];
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const line = new THREE.Line(geometry, routeMaterials[route.route] || routeMaterials.cross);
  line.computeLineDistances();
  line.name = 'ROUTE_' + route.id;
  routeGroup.add(line);
}
function addRoadAndSidewalks(route) {
  if (route.axis === 'x') {
    const length = route.zMax - route.zMin;
    const z = (route.zMin + route.zMax) / 2;
    addBox(roadGroup, route.width, 0.22, length, route.centre, -0.015, z,
      route.route === 'alley' ? materials.alley : materials.road, 'ROAD_' + route.id);
    if (route.route !== 'alley') {
      for (const side of [-1, 1]) {
        addBox(sidewalkGroup, 2.5, 0.28, length, route.centre + side * (route.width / 2 + 1.25), 0.015, z,
          materials.sidewalk, 'SIDEWALK_' + route.id);
      }
    }
  } else {
    const length = route.xMax - route.xMin;
    const x = (route.xMin + route.xMax) / 2;
    addBox(roadGroup, length, 0.22, route.width, x, -0.015, route.centre,
      route.route === 'alley' ? materials.alley : materials.road, 'ROAD_' + route.id);
    if (route.route !== 'alley') {
      const sides = route.sidewalkSide === 'north' ? [-1]
        : route.sidewalkSide === 'south' ? [1] : [-1, 1];
      for (const side of sides) {
        addBox(sidewalkGroup, length, 0.28, 2.5, x, 0.015, route.centre + side * (route.width / 2 + 1.25),
          materials.sidewalk, 'SIDEWALK_' + route.id);
      }
    }
  }
  addRouteLine(route);
}
function addDistricts(data) {
  data.districts.forEach((district, index) => {
    const { xMin, xMax, zMin, zMax } = district.bounds;
    const w = xMax - xMin, d = zMax - zMin;
    const tile = new THREE.Mesh(new THREE.PlaneGeometry(w, d), materials.district[index % materials.district.length]);
    tile.rotation.x = -Math.PI / 2;
    tile.position.set((xMin + xMax) / 2, -0.13 + index * 0.0001, (zMin + zMax) / 2);
    tile.name = 'DISTRICT_' + district.id;
    districtGroup.add(tile);
    addLabel(district.id + ' · ' + district.name, [xMin + 12, 1.2, zMin + 12], { width: 29, height: 5.5, color: '#dce8e8' });
  });
}
function addBuilding(building, index) {
  const [x, z] = building.centre;
  const [width, depth] = building.footprint;
  if (building.openSpace) return;
  const height = Math.max(1.5, building.height);
  const bodyMat = materials.building[index % materials.building.length];
  if (building.openSided) {
    const post = 0.8;
    const offsetX = width / 2 - post / 2;
    const offsetZ = depth / 2 - post / 2;
    for (const dx of [-offsetX, offsetX]) for (const dz of [-offsetZ, offsetZ]) {
      addBox(buildingGroup, post, height, post, x + dx, height / 2, z + dz, materials.roof, building.id + '_COLUMN');
    }
    addBox(buildingGroup, width + 1, 0.8, depth + 1, x, height, z, materials.roof, building.id + '_CANOPY');
  } else {
    const body = addBox(buildingGroup, width, height, depth, x, height / 2, z, bodyMat, building.id);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry),
      new THREE.LineBasicMaterial({ color: 0xd5dfdc, transparent: true, opacity: 0.28 }));
    edge.position.copy(body.position);
    buildingGroup.add(edge);
    addBox(buildingGroup, width + 0.7, 0.7, depth + 0.7, x, height + 0.25, z, materials.roof, building.id + '_ROOF');
    const doorWidth = Math.min(2.3, width * 0.12);
    addBox(buildingGroup, doorWidth, Math.min(3.1, height * 0.48), 0.22, x, Math.min(1.55, height * 0.22),
      z + depth / 2 + 0.12, materials.door, building.id + '_ENTRY');
    const windowCount = Math.max(2, Math.min(7, Math.floor(width / 7)));
    for (let i = 0; i < windowCount; i++) {
      const windowX = x - width * 0.38 + i * (width * 0.76 / Math.max(1, windowCount - 1));
      addBox(buildingGroup, 2.2, 1.15, 0.12, windowX, Math.min(height - 1.7, 3.1), z + depth / 2 + 0.08,
        materials.window, building.id + '_WINDOW');
    }
  }
  addLabel(building.name, [x, height + 4, z], { width: Math.max(15, Math.min(29, width * 0.65)), height: 5 });
}
function addPlaza() {
  addBox(coverGroup, 67, 0.18, 61, 0, 0.08, 0, materials.sidewalk, 'CIVIC_PLAZA_PAVING');
  const fountain = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.5, 0.55, 24),
    new THREE.MeshStandardMaterial({ color: 0x626e6b, roughness: 0.72 }));
  fountain.position.set(0, 0.42, -10);
  coverGroup.add(fountain);
  const lowWall = new THREE.MeshStandardMaterial({ color: 0x727b76, roughness: 0.95 });
  for (const [x, z, w, d] of [[-20,-17,9,2.2],[20,-17,9,2.2],[-20,18,9,2.2],[20,18,9,2.2]]) {
    addBox(coverGroup, w, 1.0, d, x, 0.62, z, lowWall, 'PLAZA_LOW_COVER');
  }
  for (const [x, z] of [[-9,11],[10,-11]]) {
    addBox(coverGroup, 4.8, 1.8, 3.8, x, 1.0, z, materials.cover, 'PLAZA_KIOSK');
  }
}
function addObjectives(data) {
  data.objectives.forEach(objective => {
    const [x, z] = objective.position;
    const campaign = objective.mode === 'campaign';
    const mat = campaign ? materials.campaign : materials.objective;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.28, 8, 44), mat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, 0.36, z);
    ring.name = 'OBJECTIVE_' + objective.id;
    objectiveGroup.add(ring);
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, 3.4, 10), mat);
    beacon.position.set(x, 1.95, z);
    objectiveGroup.add(beacon);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 10), mat);
    orb.position.set(x, 3.95, z);
    objectiveGroup.add(orb);
    addLabel(objective.id + ' · ' + objective.name, [x, 7.5, z], { width: 26, height: 6, color: campaign ? '#67d4cf' : '#f0c66d' });
  });
  for (const [name, z] of [['SOUTH ENTRY', 144], ['NORTH EXTRACTION', -144]]) {
    const marker = new THREE.Mesh(new THREE.TorusGeometry(4, 0.3, 8, 36),
      new THREE.MeshStandardMaterial({ color: 0x8de0e8, emissive: 0x155d68, emissiveIntensity: 0.42 }));
    marker.rotation.x = Math.PI / 2;
    marker.position.set(0, 0.35, z);
    objectiveGroup.add(marker);
    addLabel(name, [0, 6, z], { width: 27, height: 6, color: '#8de0e8' });
  }
}
function addCrossings(data) {
  const vertical = data.streets.filter(s => s.axis === 'x' && s.route !== 'alley');
  const horizontal = data.streets.filter(s => s.axis === 'z' && s.route !== 'alley');
  const white = new THREE.MeshStandardMaterial({ color: 0xc7d0c8, roughness: 1 });
  for (const v of vertical) for (const h of horizontal) {
    if (v.centre < h.xMin || v.centre > h.xMax || h.centre < v.zMin || h.centre > v.zMax) continue;
    if (v.id.includes('bypass')) continue;
    for (let i = -2; i <= 2; i++) {
      addBox(coverGroup, 1.1, 0.035, 0.65, v.centre + i * 2.1, 0.125, h.centre, white, 'CROSSWALK_MARK');
    }
  }
}
function makeGrid() {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), materials.ground);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.25;
  ground.name = 'CITY_GROUND_PLANE';
  root.add(ground);
  const grid = new THREE.GridHelper(320, 32, 0x879496, 0x687879);
  grid.position.y = -0.20;
  grid.material.transparent = true;
  grid.material.opacity = 0.22;
  root.add(grid);
  const borderPoints = [
    new THREE.Vector3(-150,0.12,-150),new THREE.Vector3(150,0.12,-150),
    new THREE.Vector3(150,0.12,150),new THREE.Vector3(-150,0.12,150),
    new THREE.Vector3(-150,0.12,-150)
  ];
  const border = new THREE.Line(new THREE.BufferGeometry().setFromPoints(borderPoints),
    new THREE.LineBasicMaterial({ color: 0xd4e2e1, transparent: true, opacity: 0.65 }));
  root.add(border);
}
function setView(mode) {
  if (mode === 'top') {
    camera.up.set(0,0,-1);
    camera.position.set(0, 385, 0.001);
    controls.target.set(0,0,0);
  } else {
    camera.up.set(0,1,0);
    camera.position.set(220,250,280);
    controls.target.set(0,0,0);
  }
  controls.update();
  document.getElementById('view-top').classList.toggle('active', mode === 'top');
  document.getElementById('view-3d').classList.toggle('active', mode !== 'top');
}

async function start() {
  const response = await fetch('./city-level-01-layout.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('Could not load city-level-01-layout.json (' + response.status + ').');
  const data = await response.json();
  if (!data || data.mapId !== 'CITY-01-KALDAR' || !Array.isArray(data.streets) || !Array.isArray(data.buildings)) {
    throw new Error('City layout manifest has an invalid structure.');
  }

  makeGrid();
  addDistricts(data);
  data.streets.forEach(addRoadAndSidewalks);
  data.buildings.forEach(addBuilding);
  addPlaza();
  addCrossings(data);
  addObjectives(data);

  document.getElementById('district-count').textContent = data.districts.length;
  document.getElementById('building-count').textContent = data.buildings.length;
  document.getElementById('street-count').textContent = data.streets.length;
  status.innerHTML = '<b>LEVEL 0 GREYBOX READY</b><br>' +
    data.districts.length + ' districts · ' + data.streets.length + ' street segments · ' +
    data.buildings.length + ' building footprints · ' + data.objectives.length + ' objectives<br>' +
    'Design preview only — not connected to campaign gameplay.';
  loading.classList.add('hide');

  document.getElementById('view-3d').addEventListener('click', () => setView('3d'));
  document.getElementById('view-top').addEventListener('click', () => setView('top'));
  document.getElementById('reset-view').addEventListener('click', () => setView('3d'));
  for (const [buttonId, group] of [['toggle-labels',labelGroup],['toggle-routes',routeGroup],['toggle-objectives',objectiveGroup]]) {
    const button = document.getElementById(buttonId);
    button.addEventListener('click', () => {
      group.visible = !group.visible;
      button.classList.toggle('active', group.visible);
    });
  }

  window.__CITY_BLOCKOUT_DEBUG__ = {
    ready: true,
    getSnapshot() {
      return {
        mapId: data.mapId,
        districts: data.districts.length,
        buildings: data.buildings.length,
        streets: data.streets.length,
        objectives: data.objectives.length,
        buildingNames: data.buildings.map(item => item.name),
        plazaShellPresent: !!root.getObjectByName('PLA-01'),
        plazaPavingPresent: !!root.getObjectByName('CIVIC_PLAZA_PAVING'),
        sceneChildren: root.children.length,
        renderer: {
          width: renderer.domElement.width,
          height: renderer.domElement.height,
          pixelRatio: renderer.getPixelRatio()
        }
      };
    },
    setView
  };
}
start().catch(error => {
  console.error('Kaldar city blockout failed:', error);
  status.innerHTML = '<b style="color:#ff8d82">BLOCKOUT FAILED</b><br>' + String(error.message || error);
  loading.textContent = 'CITY BLOCKOUT FAILED — CHECK CONSOLE';
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
