import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { addCitySurfaceDetails } from './city-surface-details.js';
import { addKaldarArchitectureDetails } from './city-architecture-details.js';
import { applyKaldarBoxUvScale, applyKaldarPlaneUvScale, loadKaldarPbrMaterials, addKaldarBuildingWeathering } from './city-pbr-materials.js';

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
const propGroup = new THREE.Group();
const coverGroup = new THREE.Group();
const objectiveGroup = new THREE.Group();
const labelGroup = new THREE.Group();
root.add(districtGroup, roadGroup, sidewalkGroup, routeGroup, buildingGroup, propGroup, coverGroup, objectiveGroup, labelGroup);

const materials = {
  ground: new THREE.MeshStandardMaterial({ color: 0xe1ddd1, roughness: 0.98 }),
  district: [
    new THREE.MeshStandardMaterial({ color: 0xd8d1c1, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0xc9d0cf, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0xd0d0c5, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0xc0c9c2, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0xe0dac8, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0xe5e3d9, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0xd2c4af, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0xc0cbb7, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0xcbd2cd, roughness: 1 })
  ],
  road: new THREE.MeshStandardMaterial({ color: 0xd0d3d0, roughness: 0.95 }),
  sidewalk: new THREE.MeshStandardMaterial({ color: 0xe1ddd1, roughness: 1 }),
  alley: new THREE.MeshStandardMaterial({ color: 0xd6d9d3, roughness: 1 }),
  building: [
    new THREE.MeshStandardMaterial({ color: 0xd9c1a4, roughness: 0.94 }),
    new THREE.MeshStandardMaterial({ color: 0xc6d0d1, roughness: 0.95 }),
    new THREE.MeshStandardMaterial({ color: 0xc9c9bd, roughness: 0.96 }),
    new THREE.MeshStandardMaterial({ color: 0xb7c1b8, roughness: 0.95 }),
    new THREE.MeshStandardMaterial({ color: 0xd9d3c1, roughness: 0.96 }),
    new THREE.MeshStandardMaterial({ color: 0xe3e3d8, roughness: 0.94 }),
    new THREE.MeshStandardMaterial({ color: 0xcbb79d, roughness: 0.96 }),
    new THREE.MeshStandardMaterial({ color: 0xb9c4ad, roughness: 0.96 }),
    new THREE.MeshStandardMaterial({ color: 0xc6d0ca, roughness: 0.95 })
  ],
  roof: new THREE.MeshStandardMaterial({ color: 0x505b5e, roughness: 0.88 }),
  signBacking: new THREE.MeshStandardMaterial({ color: 0x26343a, metalness: 0.32, roughness: 0.72 }),
  lineYellow: new THREE.MeshStandardMaterial({ color: 0xe1bd56, roughness: 0.86 }),
  lineWhite: new THREE.MeshStandardMaterial({ color: 0xd5d9d1, roughness: 0.88 }),
  curb: new THREE.MeshStandardMaterial({ color: 0xd9d4c8, roughness: 0.96 }),
  roadRepair: new THREE.MeshStandardMaterial({ color: 0xb7bdb9, roughness: 1 }),
  window: new THREE.MeshStandardMaterial({ color: 0x233b47, roughness: 0.34, metalness: 0.18 }),
  door: new THREE.MeshStandardMaterial({ color: 0x303a3a, roughness: 0.88 }),
  cover: new THREE.MeshStandardMaterial({ color: 0x59645f, roughness: 1 }),
  props: {
    wood: new THREE.MeshStandardMaterial({ color: 0x805b3f, roughness: 0.96 }),
    timber: new THREE.MeshStandardMaterial({ color: 0x9b7650, roughness: 0.94 }),
    canvas: new THREE.MeshStandardMaterial({ color: 0x9b765b, roughness: 0.98 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xd0ccc1, roughness: 0.96 }),
    painted: new THREE.MeshStandardMaterial({ color: 0x64736f, roughness: 0.88 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x46545a, metalness: 0.48, roughness: 0.56 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x283237, metalness: 0.55, roughness: 0.48 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x6b99a1, roughness: 0.28, metalness: 0.08, transparent: true, opacity: 0.72 }),
    vehicle: new THREE.MeshStandardMaterial({ color: 0x71817b, roughness: 0.72, metalness: 0.12 }),
    bus: new THREE.MeshStandardMaterial({ color: 0x7b887d, roughness: 0.78, metalness: 0.08 }),
    ambulance: new THREE.MeshStandardMaterial({ color: 0xd9ded9, roughness: 0.7, metalness: 0.06 }),
    red: new THREE.MeshStandardMaterial({ color: 0xa14c42, roughness: 0.76 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x202628, roughness: 0.98 }),
    greenery: new THREE.MeshStandardMaterial({ color: 0x566f4e, roughness: 1 }),
    safety: new THREE.MeshStandardMaterial({ color: 0xc69a4f, roughness: 0.9 }),
    electrical: new THREE.MeshStandardMaterial({ color: 0x596b72, roughness: 0.78, metalness: 0.2 })
  },
  objective: new THREE.MeshStandardMaterial({ color: 0xf0c66d, emissive: 0x704a16, emissiveIntensity: 0.35, roughness: 0.38 }),
  campaign: new THREE.MeshStandardMaterial({ color: 0x67d4cf, emissive: 0x155a59, emissiveIntensity: 0.5, roughness: 0.32 })
};
const setTileSize = (material, size) => {
  material.userData ||= {};
  material.userData.kaldarTileSize = size;
};
[materials.road,materials.alley,materials.roadRepair].forEach(material=>setTileSize(material,2.1));
materials.building.forEach(material=>setTileSize(material,4.0));
[materials.ground,...materials.district,materials.sidewalk,materials.props.concrete,materials.curb]
  .forEach(material=>setTileSize(material,1.8));

const signTextures = new Set();
const pbrState = {
  status: 'loading',
  source: 'Poly Haven CC0 1K JPEG · Asphalt 01 + Concrete + Concrete Pavement',
  mapsLoaded: 0,
  asphaltMaterials: 0,
  wallMaterials: 0,
  pavementMaterials: 0,
  error: null
};
let pbrResources = null;
const routeColors = { west: 0x62b7ec, central: 0xe9bd69, 'central-bypass': 0xe9bd69, east: 0x83cfa4, cross: 0xabb8bb, alley: 0x7e9298 };
const routeMaterials = Object.fromEntries(Object.entries(routeColors).map(([key, color]) => [
  key,
  new THREE.LineDashedMaterial({ color, dashSize: 5, gapSize: 3, transparent: true, opacity: key === 'cross' || key === 'alley' ? 0.5 : 0.95 })
]));

function addBox(group, width, height, depth, x, y, z, material, name = '') {
  const geometry = new THREE.BoxGeometry(width,height,depth);
  applyKaldarBoxUvScale(geometry,width,height,depth,material?.userData?.kaldarTileSize || 3.2);
  const mesh = new THREE.Mesh(geometry,material);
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
    const districtIndex = Math.max(0,Number(district.id.slice(1))-1);
    const districtMaterial = materials.district[districtIndex] || materials.district[index % materials.district.length];
    const tileGeometry = applyKaldarPlaneUvScale(new THREE.PlaneGeometry(w,d),w,d,districtMaterial.userData.kaldarTileSize);
    const tile = new THREE.Mesh(tileGeometry,districtMaterial);
    tile.rotation.x = -Math.PI / 2;
    tile.position.set((xMin + xMax) / 2, -0.13 + index * 0.0001, (zMin + zMax) / 2);
    tile.name = 'DISTRICT_' + district.id;
    districtGroup.add(tile);
    addLabel(district.id + ' · ' + district.name, [xMin + 12, 1.2, zMin + 12], { width: 29, height: 5.5, color: '#dce8e8' });
  });
}
function addFacadeSign(building,label){
  const [x,z]=building.centre,[w,d]=building.footprint,h=building.height,width=Math.min(10,Math.max(5.2,w*.66)),height=.82,y=Math.max(2.7,h-1.05);
  addBox(buildingGroup,width+.22,1.02,.18,x,y,z+d/2+.04,materials.signBacking,building.id+'_SIGN_PANEL');
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=128;const ctx=canvas.getContext('2d');
  const colors={D01:'#73523b',D02:'#354d5a',D04:'#526c68',D06:'#e6e6dc',D07:'#465b4e',D08:'#53666c',D09:'#59615f'};
  ctx.fillStyle=colors[building.district]||'#35464b';ctx.fillRect(0,0,640,128);ctx.strokeStyle='#d7d1bd';ctx.lineWidth=7;ctx.strokeRect(7,7,626,114);
  ctx.fillStyle=building.district==='D06'?'#26363a':'#f0ead8';ctx.font='900 43px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label.toUpperCase(),320,66,590);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;signTextures.add(texture);
  const face=new THREE.Mesh(new THREE.PlaneGeometry(width-.18,height),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));face.position.set(x,y,z+d/2+.15);face.name=building.id+'_SIGN_FACE';buildingGroup.add(face);
}

function addBuilding(building, index) {
  const [x, z] = building.centre;
  const [width, depth] = building.footprint;
  if (building.openSpace) return;
  const height = Math.max(1.5, building.height);
  const districtIndex = Math.max(0,Number(building.district.slice(1))-1);
  const bodyMat = materials.building[districtIndex] || materials.building[index % materials.building.length];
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
  }
  const signLabels={'MKT-01':'KALDAR MARKET','MKT-02':'GENERAL STORE','HQ-01':'MUNICIPAL HQ','DEP-01':'BUS TERMINAL','CLI-01':'KALDAR CLINIC','WH-01':'WAREHOUSE 04','PWR-01':'POWER CONTROL','PK-01':'PUBLIC PARKING'};
  if(signLabels[building.id])addFacadeSign(building,signLabels[building.id]);
  addLabel(building.name, [x, height + 4, z], { width: Math.max(15, Math.min(29, width * 0.65)), height: 5 });
}

function addPropLabelAnchor(prop) {
  const anchor = new THREE.Object3D();
  anchor.name = prop.id + '_ANCHOR';
  anchor.position.set(prop.position[0], 0, prop.position[1]);
  propGroup.add(anchor);
}
function addStreetlight(prop) {
  const [x,z]=prop.position, h=prop.height;
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.11,.16,h,10),materials.props.darkMetal);
  pole.position.set(x,h/2,z);pole.name=prop.id+'_POLE';propGroup.add(pole);
  const arm=addBox(propGroup,1.05,.12,.12,x+.48,h-.34,z,materials.props.darkMetal,prop.id+'_ARM');
  arm.rotation.z=-.16;
  addBox(propGroup,.62,.2,.38,x+.86,h-.42,z,materials.props.safety,prop.id+'_LAMP');
  const glow=new THREE.Mesh(new THREE.SphereGeometry(.11,8,6),
    new THREE.MeshBasicMaterial({color:0xffdfa2}));
  glow.position.set(x+.86,h-.55,z);propGroup.add(glow);
}
function addBench(prop) {
  const [x,z]=prop.position,[w,d]=prop.size;
  addBox(propGroup,w,.2,d,x,.5,z,materials.props.wood,prop.id+'_SEAT');
  addBox(propGroup,w,.16,.16,x,.91,z+d*.36,materials.props.wood,prop.id+'_BACK');
  for(const dx of [-w*.38,w*.38]){
    addBox(propGroup,.16,.48,.18,x+dx,.25,z,materials.props.darkMetal,prop.id+'_LEG');
  }
}
function addPlanter(prop) {
  const [x,z]=prop.position,[w,d]=prop.size,h=prop.height;
  addBox(propGroup,w,h*.62,d,x,h*.31,z,materials.props.concrete,prop.id+'_BASE');
  const count=Math.max(3,Math.floor(w/1.8));
  for(let i=0;i<count;i++){
    const px=x-w*.36+i*(w*.72/Math.max(1,count-1));
    const plant=new THREE.Mesh(new THREE.ConeGeometry(.55,.85,7),materials.props.greenery);
    plant.position.set(px,h*.62+.38,z);plant.name=prop.id+'_PLANT_'+i;propGroup.add(plant);
  }
}
function addBollard(prop) {
  const [x,z]=prop.position,r=prop.size[0]*.43,h=prop.height;
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r*.9,r,h,10),materials.props.safety);
  mesh.position.set(x,h/2,z);mesh.name=prop.id;propGroup.add(mesh);
  addBox(propGroup,r*1.1,.12,r*1.1,x,h*.78,z,materials.props.darkMetal,prop.id+'_CAP');
}
function addMarketStall(prop) {
  const [x,z]=prop.position,[w,d]=prop.size,h=prop.height;
  addBox(propGroup,w*.86,.88,d*.42,x,.46,z+d*.12,materials.props.wood,prop.id+'_COUNTER');
  addBox(propGroup,w,.16,d,x,h-.08,z,materials.props.canvas,prop.id+'_AWNING');
  for(const dx of [-w*.43,w*.43])for(const dz of [-d*.4,d*.4]){
    addBox(propGroup,.13,h-.16,.13,x+dx,(h-.16)/2,z+dz,materials.props.wood,prop.id+'_POST');
  }
  addBox(propGroup,w*.78,.12,.18,x,.96,z-d*.16,materials.props.timber,prop.id+'_FRONT_RAIL');
}
function addVehicle(prop, kind) {
  const [x,z]=prop.position,[w,d]=prop.size,h=prop.height;
  const bus=kind==='bus',ambulance=kind==='ambulance';
  const bodyMat=bus?materials.props.bus:ambulance?materials.props.ambulance:materials.props.vehicle;
  const windowMat=materials.props.glass;

  if(bus){
    addBox(propGroup,w,.18,d,x,.34,z,materials.props.darkMetal,prop.id+'_CHASSIS');
    addBox(propGroup,w,h*.79,d,x,h*.425,z,bodyMat,prop.id+'_COACH_BODY');
    addBox(propGroup,w*.96,.12,d*.92,x,h*.84,z,materials.props.metal,prop.id+'_ROOF_RAIL');
    for(const side of [-1,1]){
      for(let i=0;i<5;i++){
        const px=x-w*.36+i*(w*.72/4);
        addBox(propGroup,1.02,.82,.07,px,2.05,z+side*(d*.5+.035),windowMat,prop.id+'_SIDE_WINDOW_'+side+'_'+i);
      }
      addBox(propGroup,.08,1.12,d*.72,x-w*.11,1.98,z+side*(d*.5+.05),materials.props.glass,prop.id+'_DOOR_GLASS_'+side);
      addBox(propGroup,.18,.09,d*.75,x-w*.11,1.38,z+side*(d*.5+.055),materials.props.safety,prop.id+'_DOOR_STEP_'+side);
    }
    addBox(propGroup,.07,1.12,d*.7,x+w*.5+.035,1.98,z,windowMat,prop.id+'_FRONT_WINDSCREEN');
    addBox(propGroup,.07,.82,d*.58,x-w*.5-.035,2.05,z,windowMat,prop.id+'_REAR_WINDOW');
    for(const dz of [-d*.38,d*.38]){
      addBox(propGroup,.1,.2,.5,x+w*.5+.06,.92,z+dz,materials.props.safety,prop.id+'_HEADLIGHT');
      addBox(propGroup,.1,.18,.42,x-w*.5-.06,.9,z+dz,materials.props.red,prop.id+'_TAIL_LIGHT');
    }
    for(const dx of [-w*.31,w*.31])for(const dz of [-d*.44,d*.44]){
      const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.28,14),materials.props.tire);
      wheel.rotation.x=Math.PI/2;wheel.position.set(x+dx,.49,z+dz);wheel.name=prop.id+'_WHEEL';propGroup.add(wheel);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.295,12),materials.props.metal);
      hub.rotation.x=Math.PI/2;hub.position.copy(wheel.position);propGroup.add(hub);
    }
    addBox(propGroup,1.05,.22,.42,x-w*.12,h-.08,z,materials.props.darkMetal,prop.id+'_ROOF_AC');
    addBox(propGroup,1.0,.25,.12,x+w*.18,h*.8,z-d*.5-.06,materials.props.safety,prop.id+'_ROUTE_SIGN');
    return;
  }

  const bodyHeight=h*.54;
  addBox(propGroup,w,bodyHeight,d,x,bodyHeight*.5+.32,z,bodyMat,prop.id+'_BODY');
  const cabinW=w*.54,cabinH=h*.38;
  addBox(propGroup,cabinW,cabinH,d*.84,x+w*.08,bodyHeight+.32+cabinH*.5,z,bodyMat,prop.id+'_CABIN');
  for(let i=0;i<3;i++){
    const px=x-w*.36+i*(w*.72/2);
    addBox(propGroup,.72,cabinH*.5,.06,px,bodyHeight+.32+cabinH*.53,z+d*.43,windowMat,prop.id+'_WINDOW_'+i);
  }
  const wheelRadius=.38;
  for(const dx of [-w*.31,w*.31])for(const dz of [-d*.42,d*.42]){
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius,wheelRadius,.28,12),materials.props.tire);
    wheel.rotation.x=Math.PI/2;wheel.position.set(x+dx,wheelRadius+.14,z+dz);wheel.name=prop.id+'_WHEEL';propGroup.add(wheel);
  }
  if(ambulance){
    addBox(propGroup,w*.74,.2,.05,x,bodyHeight*.68,z-d*.505,materials.props.red,prop.id+'_RED_STRIPE');
    addBox(propGroup,.8,.12,.34,x,h-.2,z,materials.props.red,prop.id+'_LIGHTBAR');
    addBox(propGroup,.15,.3,.07,x-w*.24,bodyHeight*.73,z-d*.52,materials.props.red,prop.id+'_MEDICAL_MARK');
  }
}
function addContainer(prop) {
  const [x,z]=prop.position,[w,d]=prop.size,h=prop.height;
  addBox(propGroup,w,h,d,x,h/2,z,materials.props.painted,prop.id+'_BODY');
  for(let i=0;i<13;i++){
    const px=x-w*.46+i*(w*.92/12);
    addBox(propGroup,.055,h*.9,.06,px,h*.5,z+d*.51,materials.props.metal,prop.id+'_RIB_'+i);
  }
  addBox(propGroup,w*.9,.12,.08,x,h*.84,z-d*.51,materials.props.safety,prop.id+'_TOP_RAIL');
  addBox(propGroup,w*.04,h*.88,.12,x+w*.38,h*.5,z-d*.52,materials.props.darkMetal,prop.id+'_DOOR_SEAM');
}
function addPalletStack(prop) {
  const [x,z]=prop.position,[w,d]=prop.size,h=prop.height;
  addBox(propGroup,w,.16,d,x,.08,z,materials.props.wood,prop.id+'_PALLET_BASE');
  for(let i=0;i<4;i++)addBox(propGroup,w*.82,.22,d*.82,x,.27+i*.25,z,materials.props.timber,prop.id+'_CRATE_'+i);
  addBox(propGroup,w*.9,.08,d*.9,x,h-.08,z,materials.props.wood,prop.id+'_TOP');
}
function addForklift(prop) {
  const [x,z]=prop.position,[w,d]=prop.size,h=prop.height;
  addBox(propGroup,w*.82,.58,d*.5,x,.42,z-d*.12,materials.props.safety,prop.id+'_BODY');
  addBox(propGroup,w*.56,.82,d*.35,x,.91,z-d*.18,materials.props.metal,prop.id+'_ENGINE');
  addBox(propGroup,w*.34,.58,d*.34,x,.88,z-d*.12,materials.props.darkMetal,prop.id+'_SEAT');
  for(const dx of [-w*.36,w*.36]){
    addBox(propGroup,.1,h*.72,.1,x+dx,h*.48,z-d*.12,materials.props.darkMetal,prop.id+'_GUARD_POST');
  }
  addBox(propGroup,w*.82,.12,d*.48,x,h*.83,z-d*.12,materials.props.darkMetal,prop.id+'_OVERHEAD_GUARD');
  for(const dx of [-w*.34,w*.34]){
    addBox(propGroup,.11,h*.82,.13,x+dx,h*.42,z+d*.37,materials.props.darkMetal,prop.id+'_MAST');
    addBox(propGroup,.14,.12,.18,x+dx,h*.84,z+d*.37,materials.props.safety,prop.id+'_MAST_CAP');
    addBox(propGroup,.1,.1,d*.52,x+dx,.16,z+d*.48,materials.props.darkMetal,prop.id+'_FORK');
  }
  addBox(propGroup,w*.82,.12,.13,x,.2,z+d*.45,materials.props.metal,prop.id+'_CARRIAGE');
  for(const dx of [-w*.34,w*.34])for(const dz of [-d*.28,d*.24]){
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.18,12),materials.props.tire);
    wheel.rotation.z=Math.PI/2;wheel.position.set(x+dx,.26,z+dz);
    wheel.name=prop.id+'_WHEEL';propGroup.add(wheel);
  }
}
function addSecurityFence(prop) {
  const [x,z]=prop.position,[w,d]=prop.size,h=prop.height;
  const horizontal=w>=d,length=horizontal?w:d,thickness=horizontal?d:w;
  const count=Math.max(2,Math.ceil(length/2.5));
  for(let i=0;i<=count;i++){
    const t=-length/2+i*(length/count);
    const px=x+(horizontal?t:0),pz=z+(horizontal?0:t);
    addBox(propGroup,horizontal ? .16 : thickness + .04,h,horizontal ? thickness + .04 : .16,
      px,h/2,pz,materials.props.darkMetal,prop.id+'_POST_'+i);
  }
  const railW=horizontal?length:thickness+.04,railD=horizontal?thickness+.04:length;
  addBox(propGroup,railW,.12,railD,x,.62,z,materials.props.metal,prop.id+'_LOW_RAIL');
  addBox(propGroup,railW,.12,railD,x,h-.18,z,materials.props.metal,prop.id+'_TOP_RAIL');
  const meshGeometry=horizontal
    ? new THREE.BoxGeometry(length,h*.44,.035)
    : new THREE.BoxGeometry(.035,h*.44,length);
  const mesh=new THREE.Mesh(meshGeometry,materials.props.glass);
  mesh.position.set(x,h*.52,z);mesh.name=prop.id+'_MESH';propGroup.add(mesh);
}
function addTransformer(prop) {
  const [x,z]=prop.position,[w,d]=prop.size,h=prop.height;
  addBox(propGroup,w,h*.72,d,x,h*.36,z,materials.props.electrical,prop.id+'_TANK');
  for(let i=0;i<5;i++){
    const px=x-w*.36+i*(w*.72/4);
    addBox(propGroup,.18,h*.48,d*.9,px,h*.75,z,materials.props.metal,prop.id+'_COOLING_'+i);
  }
  for(const dx of [-w*.26,w*.26]){
    const insulator=new THREE.Mesh(new THREE.CylinderGeometry(.16,.2,.72,8),materials.props.safety);
    insulator.position.set(x+dx,h+.25,z);propGroup.add(insulator);
  }
}
function addCableGantry(prop) {
  const [x,z]=prop.position,[w,d]=prop.size,h=prop.height;
  for(const dx of [-w*.46,w*.46])addBox(propGroup,.42,h,.42,x+dx,h/2,z,materials.props.darkMetal,prop.id+'_LEG');
  addBox(propGroup,w,.5,.55,x,h,z,materials.props.metal,prop.id+'_BEAM');
  for(let i=0;i<5;i++)addBox(propGroup,.08,.8,.08,x-w*.36+i*(w*.72/4),h-.25,z,materials.props.safety,prop.id+'_INSULATOR_'+i);
}
function addBusShelter(prop) {
  const [x,z]=prop.position,[w,d]=prop.size,h=prop.height;
  for(const dx of [-w*.46,w*.46])for(const dz of [-d*.42,d*.42]){
    addBox(propGroup,.12,h,.12,x+dx,h/2,z+dz,materials.props.darkMetal,prop.id+'_POST');
  }
  addBox(propGroup,w,.16,d,x,h,z,materials.props.metal,prop.id+'_ROOF');
  addBox(propGroup,w*.9,h*.55,.08,x,h*.43,z+d*.42,materials.props.glass,prop.id+'_BACK');
  addBox(propGroup,w*.82,.18,.85,x,.62,z-d*.08,materials.props.wood,prop.id+'_BENCH');
}
function addBikeRack(prop) {
  const [x,z]=prop.position,[w,d]=prop.size;
  for(let i=0;i<3;i++){
    const px=x-w*.34+i*(w*.34);
    addBox(propGroup,.11,.95,.11,px,.48,z,materials.props.metal,prop.id+'_UPRIGHT');
    addBox(propGroup,.11,.11,d,px,.94,z,materials.props.metal,prop.id+'_BAR');
  }
}
function addRamp(prop) {
  const [x,z]=prop.position,[w,d]=prop.size;
  const slab=addBox(propGroup,w,.3,d,x,.46,z,materials.props.concrete,prop.id+'_SLAB');
  slab.rotation.x=-.12;
  for(let i=0;i<4;i++)addBox(propGroup,.16,.14,d*.9,x-w*.4+i*(w*.8/3),.7,z,materials.props.safety,prop.id+'_EDGE_'+i);
}
function addMarketCrate(prop){
  const[x,z]=prop.position,[w,d]=prop.size,h=prop.height;
  addBox(propGroup,w,.16,d,x,.08,z,materials.props.wood,prop.id+'_BASE');
  addBox(propGroup,w*.9,h*.72,d*.9,x,h*.52,z,materials.props.timber,prop.id+'_BODY');
  for(const y of [.28,.56])addBox(propGroup,w*.94,.07,.1,x,y,z-d*.43,materials.props.wood,prop.id+'_FRONT_SLAT');
  addBox(propGroup,w*.94,.07,.1,x,.42,z+d*.43,materials.props.wood,prop.id+'_BACK_SLAT');
}
function addWheelStop(prop) {
  const [x,z]=prop.position,[w,d]=prop.size;
  addBox(propGroup,w,.22,d,x,.11,z,materials.props.concrete,prop.id);
  for(let i=0;i<3;i++)addBox(propGroup,.22,.08,.08,x-w*.32+i*(w*.32),.23,z,materials.props.safety,prop.id+'_MARK_'+i);
}
function addGroundProp(prop) {
  const type=prop.type;
  if(type==='market-stall')return addMarketStall(prop);
  if(type==='market-crate')return addMarketCrate(prop);
  if(type==='street-barrier'){
    const [x,z]=prop.position,[w,d]=prop.size;
    return addBox(propGroup,w,prop.height,d,x,prop.height/2,z,materials.props.concrete,prop.id);
  }
  if(type==='bollard')return addBollard(prop);
  if(type==='streetlight')return addStreetlight(prop);
  if(type==='bench')return addBench(prop);
  if(type==='planter'||type==='roadside-planter')return addPlanter(prop);
  if(type==='bike-rack')return addBikeRack(prop);
  if(type==='bus'||type==='ambulance'||type==='car'||type==='roadside-car')return addVehicle(prop,type==='roadside-car'?'car':type);
  if(type==='bus-shelter')return addBusShelter(prop);
  if(type==='container')return addContainer(prop);
  if(type==='pallet-stack')return addPalletStack(prop);
  if(type==='forklift')return addForklift(prop);
  if(type==='security-fence')return addSecurityFence(prop);
  if(type==='transformer')return addTransformer(prop);
  if(type==='cable-gantry')return addCableGantry(prop);
  if(type==='ramp')return addRamp(prop);
  if(type==='wheel-stop')return addWheelStop(prop);
  throw new Error('Unknown Level 0 prop type: '+type+' ('+prop.id+')');
}
function addGroundProps(data) {
  if(!Array.isArray(data.props))throw new Error('The city prop manifest is missing.');
  data.props.forEach(addGroundProp);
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
function makeGrid() {
  const groundGeometry = applyKaldarPlaneUvScale(new THREE.PlaneGeometry(320,320),320,320,materials.ground.userData.kaldarTileSize);
  const ground = new THREE.Mesh(groundGeometry,materials.ground);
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

  // Keep the city review interactive while local 1K PBR images decode.
  const pbrLoad = loadKaldarPbrMaterials(THREE, {
    asphaltMaterials: [materials.road,materials.alley,materials.roadRepair],
    wallMaterials: materials.building,
    pavementMaterials: [
      materials.ground, ...materials.district, materials.sidewalk, materials.props.concrete, materials.curb
    ]
  }).then(result => {
    pbrResources = result;
    Object.assign(pbrState,{
      status:result.status,
      source:result.source,
      mapsLoaded:result.mapsLoaded,
      asphaltMaterials:result.asphaltMaterials,
      wallMaterials:result.wallMaterials,
      pavementMaterials:result.pavementMaterials
    });
  }).catch(error => {
    pbrState.status='fallback';
    pbrState.error=error.message;
    console.error('Kaldar review PBR maps unavailable; keeping calibrated fallback.',error);
  });

  makeGrid();
  addDistricts(data);
  data.streets.forEach(addRoadAndSidewalks);
  const surfaceDetails=addCitySurfaceDetails(THREE,roadGroup,data,{surfaceY:.095,lineYellow:materials.lineYellow,lineWhite:materials.lineWhite,curb:materials.curb,roadRepair:materials.roadRepair,hazard:materials.props.safety});
  data.buildings.forEach(addBuilding);
  const architectureDetails = addKaldarArchitectureDetails(THREE, buildingGroup, data.buildings);
  const weatheringDetails = addKaldarBuildingWeathering(THREE, buildingGroup, data.buildings);
  addGroundProps(data);
  addPlaza();
  addObjectives(data);

  document.getElementById('district-count').textContent = data.districts.length;
  document.getElementById('building-count').textContent = data.buildings.length;
  document.getElementById('street-count').textContent = data.streets.length;
  document.getElementById('prop-count').textContent = data.props.length;
  const coverCount = data.props.filter(prop => prop.coverClass !== 'none').length;
  const colliderCount = data.props.filter(prop => prop.collider).length;
  status.innerHTML = '<b>LEVEL 0 GROUND-COVER PASS</b><br>' +
    data.districts.length + ' districts · ' + data.streets.length + ' street segments · ' +
    data.buildings.length + ' building shells · ' + data.props.length + ' ground props<br>' +
    coverCount + ' cover pieces · ' + colliderCount + ' collision candidates<br>' +
    'Design preview only — not connected to campaign gameplay.';
  loading.classList.add('hide');

  document.getElementById('view-3d').addEventListener('click', () => setView('3d'));
  document.getElementById('view-top').addEventListener('click', () => setView('top'));
  document.getElementById('reset-view').addEventListener('click', () => setView('3d'));
  for (const [buttonId, group] of [['toggle-labels',labelGroup],['toggle-routes',routeGroup],['toggle-objectives',objectiveGroup],['toggle-props',propGroup]]) {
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
        props: data.props.length,
        coverProps: data.props.filter(item => item.coverClass !== 'none').length,
        colliderProps: data.props.filter(item => item.collider).length,
        surfaceDetails,
        architectureDetails,
        weatheringDetails: { ...weatheringDetails, texture: undefined },
        pbr: pbrState,
        propMeshCount: propGroup.children.length,
        propNames: data.props.map(item => item.name),
        propDistricts: [...new Set(data.props.map(item => item.district))].sort(),
        propTypes: data.props.reduce((counts,item) => {
          counts[item.type]=(counts[item.type]||0)+1;
          return counts;
        }, {}),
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
    setView,
    setFocus(cameraPosition,targetPosition) {
      camera.up.set(0,1,0);
      camera.position.set(cameraPosition[0],cameraPosition[1],cameraPosition[2]);
      controls.target.set(targetPosition[0],targetPosition[1],targetPosition[2]);
      controls.update();
    },
    setReviewLayers({labels=true,routes=true,objectives=true}={}) {
      labelGroup.visible=labels;
      routeGroup.visible=routes;
      objectiveGroup.visible=objectives;
    }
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
