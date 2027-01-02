import { addCitySurfaceDetails } from './city-surface-details.js';
import { addKaldarArchitectureDetails } from './city-architecture-details.js';
import { applyKaldarBoxUvScale, applyKaldarPlaneUvScale, loadKaldarPbrMaterials, addKaldarBuildingWeathering } from './city-pbr-materials.js';
import { addKaldarMarketStreetscape } from './city-market-streetscape.js';

// Kaldar City Level 0 environment builder.
// This module is deliberately independent from Mission 01: it returns its own
// collision boxes and solid meshes so the legacy arena bounds stay unchanged.

export function createKaldarEnvironment(THREE, scene, layout) {
  if (!layout || layout.mapId !== 'CITY-01-KALDAR') {
    throw new Error('A valid CITY-01-KALDAR layout manifest is required.');
  }
  const group = new THREE.Group();
  group.name = 'KALDAR_CITY_LEVEL_0';
  scene.add(group);

  const colliders = [];
  const solidMeshes = [];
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
  let disposed = false;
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
    road: new THREE.MeshStandardMaterial({ color: 0xd0d3d0, roughness: 0.96 }),
    alley: new THREE.MeshStandardMaterial({ color: 0xd6d9d3, roughness: 0.96 }),
    sidewalk: new THREE.MeshStandardMaterial({ color: 0xe1ddd1, roughness: 0.98 }),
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
    roof: new THREE.MeshStandardMaterial({ color: 0x4b575b, roughness: 0.9 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x365660, metalness: 0.18, roughness: 0.36 }),
    door: new THREE.MeshStandardMaterial({ color: 0x303a3d, roughness: 0.91 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x856345, roughness: 0.96 }),
    timber: new THREE.MeshStandardMaterial({ color: 0x9b7954, roughness: 0.96 }),
    canvas: new THREE.MeshStandardMaterial({ color: 0xa18a69, roughness: 0.98 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xd0ccc1, roughness: 0.98 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x4b585c, metalness: 0.42, roughness: 0.64 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x283236, metalness: 0.46, roughness: 0.58 }),
    bus: new THREE.MeshStandardMaterial({ color: 0x6f8986, roughness: 0.8, metalness: 0.08 }),
    vehicle: new THREE.MeshStandardMaterial({ color: 0x75817d, roughness: 0.76, metalness: 0.08 }),
    ambulance: new THREE.MeshStandardMaterial({ color: 0xd8dedb, roughness: 0.72 }),
    red: new THREE.MeshStandardMaterial({ color: 0xa34d43, roughness: 0.78 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x202629, roughness: 0.98 }),
    greenery: new THREE.MeshStandardMaterial({ color: 0x5d7454, roughness: 1 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xc69a4c, roughness: 0.92 }),
    electrical: new THREE.MeshStandardMaterial({ color: 0x596a70, roughness: 0.84, metalness: 0.18 }),
    fence: new THREE.MeshStandardMaterial({ color: 0x4c5b60, roughness: 0.84, metalness: 0.34 }),
    signBacking: new THREE.MeshStandardMaterial({ color: 0x26343a, metalness: 0.32, roughness: 0.72 }),
    lineYellow: new THREE.MeshStandardMaterial({ color: 0xe1bd56, roughness: 0.86 }),
    lineWhite: new THREE.MeshStandardMaterial({ color: 0xd5d9d1, roughness: 0.88 }),
    curb: new THREE.MeshStandardMaterial({ color: 0xd9d4c8, roughness: 0.96 }),
    roadRepair: new THREE.MeshStandardMaterial({ color: 0xb7bdb9, roughness: 1 }),
    fenceMesh: new THREE.MeshStandardMaterial({
      color: 0x779095, roughness: 0.82, metalness: 0.12,
      transparent: true, opacity: 0.36, side: THREE.DoubleSide
    })
  };

  const setTileSize = (material, size) => {
    material.userData ||= {};
    material.userData.kaldarTileSize = size;
  };
  [materials.road,materials.alley,materials.roadRepair].forEach(material=>setTileSize(material,2.1));
  materials.building.forEach(material=>setTileSize(material,4.0));
  [materials.ground,...materials.district,materials.sidewalk,materials.concrete,materials.curb]
    .forEach(material=>setTileSize(material,1.8));

  const addBox = (width,height,depth,x,y,z,material,name,blocks=false) => {
    const geometry = new THREE.BoxGeometry(width,height,depth);
    applyKaldarBoxUvScale(geometry,width,height,depth,material?.userData?.kaldarTileSize || 3.2);
    const mesh = new THREE.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    mesh.name = name || '';
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    if (blocks) solidMeshes.push(mesh);
    return mesh;
  };
  const addCollider = (x,z,width,depth,id) => {
    colliders.push({ x, z, hx: width/2, hz: depth/2, id });
  };
  const addCylinder = (radius,height,x,y,z,material,name,blocks=false) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,height,10),material);
    mesh.position.set(x,y,z);
    mesh.name = name || '';
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    if (blocks) solidMeshes.push(mesh);
    return mesh;
  };
  const rectForProp = p => ({
    x: p.position[0], z: p.position[1],
    width: p.size[0], depth: p.size[1]
  });

  // Base ground and lightly differentiated district floors.
  const groundGeometry = new THREE.PlaneGeometry(300,300);
  applyKaldarPlaneUvScale(groundGeometry,300,300,materials.ground.userData.kaldarTileSize);
  const ground = new THREE.Mesh(groundGeometry,materials.ground);
  ground.rotation.x = -Math.PI/2;
  ground.position.y = -0.24;
  ground.name = 'KALDAR_GROUND';
  group.add(ground);
  layout.districts.forEach((district,index) => {
    const b = district.bounds;
    const districtMaterial = materials.district[Math.max(0,Number(district.id.slice(1))-1)] || materials.district[index % materials.district.length];
    const tileGeometry = applyKaldarPlaneUvScale(
      new THREE.PlaneGeometry(b.xMax-b.xMin,b.zMax-b.zMin),
      b.xMax-b.xMin,b.zMax-b.zMin,districtMaterial.userData.kaldarTileSize
    );
    const tile = new THREE.Mesh(tileGeometry,districtMaterial);
    tile.rotation.x = -Math.PI/2;
    tile.position.set((b.xMin+b.xMax)/2,-0.13,(b.zMin+b.zMax)/2);
    tile.name = 'DISTRICT_' + district.id;
    group.add(tile);
  });

  // Roads and public sidewalks.
  for (const street of layout.streets) {
    if (street.axis === 'x') {
      const length = street.zMax-street.zMin;
      const z = (street.zMin+street.zMax)/2;
      addBox(street.width,.18,length,street.centre,-.045,z,
        street.route==='alley'?materials.alley:materials.road,'ROAD_'+street.id);
      if (street.route !== 'alley') {
        for (const side of [-1,1]) {
          addBox(2.5,.22,length,street.centre+side*(street.width/2+1.25),.015,z,
            materials.sidewalk,'SIDEWALK_'+street.id);
        }
      }
    } else {
      const length = street.xMax-street.xMin;
      const x = (street.xMin+street.xMax)/2;
      addBox(length,.18,street.width,x,-.045,street.centre,
        street.route==='alley'?materials.alley:materials.road,'ROAD_'+street.id);
      if (street.route !== 'alley') {
        const sides = street.sidewalkSide==='north'?[-1]
          : street.sidewalkSide==='south'?[1]:[-1,1];
        for (const side of sides) {
          addBox(length,.22,2.5,x,.015,street.centre+side*(street.width/2+1.25),
            materials.sidewalk,'SIDEWALK_'+street.id);
        }
      }
    }
  }

  const addFacadeSign = (building,label) => {
    const [x,z]=building.centre,[w,d]=building.footprint,h=building.height;
    const width=Math.min(10,Math.max(5.2,w*.66)),height=.82,y=Math.max(2.7,h-1.05),frontZ=z+d/2+.15;
    addBox(width+.22,1.02,.18,x,y,z+d/2+.04,materials.signBacking,building.id+'_SIGN_PANEL');
    if(typeof document==='undefined')return;
    const canvas=document.createElement('canvas');canvas.width=640;canvas.height=128;const ctx=canvas.getContext('2d');
    const colors={D01:'#73523b',D02:'#354d5a',D04:'#526c68',D06:'#e6e6dc',D07:'#465b4e',D08:'#53666c',D09:'#59615f'};
    ctx.fillStyle=colors[building.district]||'#35464b';ctx.fillRect(0,0,640,128);ctx.strokeStyle='#d7d1bd';ctx.lineWidth=7;ctx.strokeRect(7,7,626,114);
    ctx.fillStyle=building.district==='D06'?'#26363a':'#f0ead8';ctx.font='900 43px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label.toUpperCase(),320,66,590);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;signTextures.add(texture);
    const face=new THREE.Mesh(new THREE.PlaneGeometry(width-.18,height),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));face.position.set(x,y,frontZ);face.name=building.id+'_SIGN_FACE';group.add(face);
  };

  const surfaceDetails=addCitySurfaceDetails(THREE,group,layout,{surfaceY:.045,lineYellow:materials.lineYellow,lineWhite:materials.lineWhite,curb:materials.curb,roadRepair:materials.roadRepair,hazard:materials.yellow});

  // Building shells. The plaza is an open public space and never receives a shell.
  layout.buildings.forEach((building,index) => {
    if (building.openSpace) return;
    const [x,z] = building.centre;
    const [w,d] = building.footprint;
    const h = building.height;
    const districtIndex = Math.max(0,Number(building.district.slice(1))-1);
    const bodyMaterial = materials.building[districtIndex] || materials.building[index % materials.building.length];
    if (building.openSided) {
      const post = 0.8;
      for (const dx of [-w/2+post/2,w/2-post/2]) {
        for (const dz of [-d/2+post/2,d/2-post/2]) {
          const col = addBox(post,h,post,x+dx,h/2,z+dz,materials.roof,building.id+'_COLUMN',true);
          addCollider(x+dx,z+dz,post,post,building.id+'_COLUMN');
        }
      }
      addBox(w+1,.8,d+1,x,h,z,materials.roof,building.id+'_CANOPY');
    } else {
      const body = addBox(w,h,d,x,h/2,z,bodyMaterial,building.id,true);
      addCollider(x,z,w,d,building.id);
      addBox(w+.7,.7,d+.7,x,h+.25,z,materials.roof,building.id+'_ROOF');
      addBox(Math.min(2.3,w*.12),Math.min(3.1,h*.48),.22,x,Math.min(1.55,h*.22),z+d/2+.12,
        materials.door,building.id+'_ENTRY');
    }
    const signLabels={'MKT-01':'KALDAR MARKET','MKT-02':'GENERAL STORE','HQ-01':'MUNICIPAL HQ','DEP-01':'BUS TERMINAL','CLI-01':'KALDAR CLINIC','WH-01':'WAREHOUSE 04','PWR-01':'POWER CONTROL','PK-01':'PUBLIC PARKING'};
    if(signLabels[building.id])addFacadeSign(building,signLabels[building.id]);
  });

  const architectureDetails = addKaldarArchitectureDetails(THREE, group, layout.buildings);
  const weatheringDetails = addKaldarBuildingWeathering(THREE, group, layout.buildings);
  const marketStreetscape = addKaldarMarketStreetscape(THREE, group, layout.buildings);

  // Load locally vendored CC0 maps after the synchronous scene build. Existing
  // collision rectangles and hitscan solids are never replaced by material meshes.
  const pbrPromise = loadKaldarPbrMaterials(THREE, {
    asphaltMaterials: [materials.road,materials.alley,materials.roadRepair],
    wallMaterials: materials.building,
    pavementMaterials: [
      materials.ground, ...materials.district, materials.sidewalk, materials.concrete, materials.curb
    ]
  }).then(result => {
    if (disposed) {
      result.dispose();
      return;
    }
    pbrResources = result;
    pbrState.status = result.status;
    pbrState.source = result.source;
    pbrState.mapsLoaded = result.mapsLoaded;
    pbrState.asphaltMaterials = result.asphaltMaterials;
    pbrState.wallMaterials = result.wallMaterials;
    pbrState.pavementMaterials = result.pavementMaterials;
  }).catch(error => {
    pbrState.status = 'fallback';
    pbrState.error = error.message;
    console.error('Kaldar PBR maps unavailable; keeping calibrated material fallback.',error);
  });

  function addVehicle(prop,kind) {
    const [x,z]=prop.position,[w,d]=prop.size,h=prop.height;
    if (kind==='bus') {
      const body=addBox(w,h*.79,d,x,h*.425,z,materials.bus,prop.id+'_COACH',true);
      addBox(w,.18,d,x,.34,z,materials.darkMetal,prop.id+'_CHASSIS');
      for(const side of [-1,1]){
        for(let i=0;i<5;i++){
          const px=x-w*.36+i*(w*.72/4);
          addBox(1.02,.82,.07,px,2.05,z+side*(d*.5+.035),materials.glass,prop.id+'_WINDOW');
        }
        addBox(.08,1.12,d*.72,x-w*.11,1.98,z+side*(d*.5+.05),materials.glass,prop.id+'_DOOR');
      }
      addBox(.07,1.12,d*.7,x+w*.5+.035,1.98,z,materials.glass,prop.id+'_WINDSCREEN');
      for(const dx of [-w*.31,w*.31])for(const dz of [-d*.44,d*.44]){
        addCylinder(.48,.28,x+dx,.49,z+dz,materials.tire,prop.id+'_WHEEL');
      }
      addBox(1.05,.22,.42,x-w*.12,h-.08,z,materials.darkMetal,prop.id+'_ROOF_AC');
      return;
    }
    const body=addBox(w,h*.54,d,x,h*.27+.32,z,
      kind==='ambulance'?materials.ambulance:materials.vehicle,prop.id+'_BODY',true);
    addBox(w*.54,h*.38,d*.84,x+w*.08,h*.54+.32+h*.19,z,
      kind==='ambulance'?materials.ambulance:materials.vehicle,prop.id+'_CABIN',true);
    for(let i=0;i<3;i++){
      const px=x-w*.36+i*(w*.72/2);
      addBox(.72,.64,.06,px,h*.54+.32+h*.27,z+d*.43,materials.glass,prop.id+'_WINDOW');
    }
    for(const dx of [-w*.31,w*.31])for(const dz of [-d*.42,d*.42]){
      addCylinder(.38,.28,x+dx,.52,z+dz,materials.tire,prop.id+'_WHEEL');
    }
    if(kind==='ambulance'){
      addBox(w*.74,.2,.05,x,h* .62,z-d*.505,materials.red,prop.id+'_RED_STRIPE');
      addBox(.8,.12,.34,x,h-.2,z,materials.red,prop.id+'_LIGHTBAR');
    }
  }

  function renderProp(prop) {
    const [x,z]=prop.position,[w,d]=prop.size,h=prop.height;
    const rect=rectForProp(prop);
    if(prop.collider){
      addCollider(rect.x,rect.z,rect.width,rect.depth,prop.id);
    }
    switch(prop.type){
      case 'market-stall':
        addBox(w*.86,.88,d*.42,x,.46,z+d*.12,materials.wood,prop.id+'_COUNTER',prop.collider);
        addBox(w,.16,d,x,h-.08,z,materials.canvas,prop.id+'_AWNING');
        for(const dx of [-w*.43,w*.43])for(const dz of [-d*.4,d*.4])
          addBox(.13,h-.16,.13,x+dx,(h-.16)/2,z+dz,materials.wood,prop.id+'_POST');
        break;
      case 'market-crate':
        addBox(w,.16,d,x,.08,z,materials.wood,prop.id+'_BASE',prop.collider);
        addBox(w*.9,h*.72,d*.9,x,h*.52,z,materials.timber,prop.id+'_CRATE_BODY',prop.collider);
        addBox(w*.96,.08,.1,x,h*.84,z-d*.38,materials.wood,prop.id+'_FRONT_RAIL');
        addBox(w*.96,.08,.1,x,h*.84,z+d*.38,materials.wood,prop.id+'_BACK_RAIL');
        break;
      case 'street-barrier':
        addBox(w,h,d,x,h/2,z,materials.concrete,prop.id,prop.collider);
        break;
      case 'bollard':
        addCylinder(w*.43,h,x,h/2,z,materials.yellow,prop.id,prop.collider);
        break;
      case 'streetlight':
        addCylinder(.12,h,x,h/2,z,materials.darkMetal,prop.id+'_POLE',prop.collider);
        addBox(1.05,.16,.18,x+.47,h-.34,z,materials.darkMetal,prop.id+'_ARM');
        addBox(.62,.2,.38,x+.85,h-.42,z,materials.yellow,prop.id+'_LAMP');
        break;
      case 'bench':
        addBox(w,.2,d,x,.5,z,materials.wood,prop.id+'_SEAT',prop.collider);
        addBox(w,.16,.16,x,.91,z+d*.36,materials.wood,prop.id+'_BACK');
        for(const dx of [-w*.38,w*.38])addBox(.16,.48,.18,x+dx,.25,z,materials.darkMetal,prop.id+'_LEG');
        break;
      case 'roadside-planter':
      case 'planter':
        addBox(w,h*.62,d,x,h*.31,z,materials.concrete,prop.id+'_BASE',prop.collider);
        for(let i=0;i<Math.max(3,Math.floor(w/1.8));i++){
          const px=x-w*.36+i*(w*.72/Math.max(1,Math.floor(w/1.8)-1));
          const plant=new THREE.Mesh(new THREE.ConeGeometry(.55,.85,7),materials.greenery);
          plant.position.set(px,h*.62+.38,z);group.add(plant);
        }
        break;
      case 'bike-rack':
        for(let i=0;i<3;i++){
          const px=x-w*.34+i*w*.34;
          addBox(.11,.95,.11,px,.48,z,materials.metal,prop.id+'_UPRIGHT',prop.collider);
          addBox(.11,.11,d,px,.94,z,materials.metal,prop.id+'_BAR');
        }
        break;
      case 'bus':
      case 'ambulance':
      case 'car':
      case 'roadside-car':
        addVehicle(prop,prop.type==='roadside-car'?'car':prop.type);
        break;
      case 'bus-shelter':
        for(const dx of [-w*.46,w*.46])for(const dz of [-d*.42,d*.42])
          addBox(.12,h,.12,x+dx,h/2,z+dz,materials.darkMetal,prop.id+'_POST',prop.collider);
        addBox(w,.16,d,x,h,z,materials.metal,prop.id+'_ROOF');
        addBox(w*.9,h*.55,.08,x,h*.43,z+d*.42,materials.glass,prop.id+'_BACK');
        addBox(w*.82,.18,.85,x,.62,z-d*.08,materials.wood,prop.id+'_BENCH');
        break;
      case 'container':
        addBox(w,h,d,x,h/2,z,materials.vehicle,prop.id+'_BODY',prop.collider);
        for(let i=0;i<13;i++)addBox(.055,h*.9,.06,x-w*.46+i*w*.92/12,h*.5,z+d*.51,materials.metal,prop.id+'_RIB');
        break;
      case 'pallet-stack':
        addBox(w,.16,d,x,.08,z,materials.wood,prop.id+'_BASE',prop.collider);
        for(let i=0;i<4;i++)addBox(w*.82,.22,d*.82,x,.27+i*.25,z,materials.timber,prop.id+'_CRATE');
        break;
      case 'forklift':
        addBox(w*.82,.58,d*.5,x,.42,z-d*.12,materials.yellow,prop.id+'_BODY',prop.collider);
        addBox(w*.56,.82,d*.35,x,.91,z-d*.18,materials.metal,prop.id+'_ENGINE');
        for(const dx of [-w*.36,w*.36]){
          addBox(.1,h*.72,.1,x+dx,h*.48,z-d*.12,materials.darkMetal,prop.id+'_GUARD');
          addBox(.11,h*.82,.13,x+dx,h*.42,z+d*.37,materials.darkMetal,prop.id+'_MAST');
          addBox(.1,.1,d*.52,x+dx,.16,z+d*.48,materials.darkMetal,prop.id+'_FORK');
        }
        addBox(w*.82,.12,d*.48,x,h*.83,z-d*.12,materials.darkMetal,prop.id+'_OVERHEAD');
        break;
      case 'security-fence': {
        const horizontal=w>=d,length=horizontal?w:d,thickness=horizontal?d:w;
        const count=Math.max(2,Math.ceil(length/2.5));
        for(let i=0;i<=count;i++){
          const t=-length/2+i*length/count;
          const px=x+(horizontal?t:0),pz=z+(horizontal?0:t);
          addBox(horizontal ? .16 : thickness + .04,h,horizontal ? thickness + .04 : .16,
            px,h/2,pz,materials.fence,prop.id+'_POST',prop.collider&&i===0);
        }
        const panel=new THREE.Mesh(
          horizontal?new THREE.BoxGeometry(length,h*.44,.035):new THREE.BoxGeometry(.035,h*.44,length),
          materials.fenceMesh
        );
        panel.position.set(x,h*.52,z);panel.name=prop.id+'_MESH';group.add(panel);solidMeshes.push(panel);
        addBox(horizontal?length:thickness+.04,.12,horizontal?thickness+.04:length,
          x,h-.18,z,materials.fence,prop.id+'_TOP_RAIL');
        break;
      }
      case 'transformer':
        addBox(w,h*.72,d,x,h*.36,z,materials.electrical,prop.id+'_TANK',prop.collider);
        for(let i=0;i<5;i++){
          const px=x-w*.36+i*w*.72/4;
          addBox(.18,h*.48,d*.9,px,h*.75,z,materials.metal,prop.id+'_FIN');
        }
        break;
      case 'cable-gantry':
        for(const dx of [-w*.46,w*.46])addBox(.42,h,.42,x+dx,h/2,z,materials.darkMetal,prop.id+'_LEG');
        addBox(w,.5,.55,x,h,z,materials.metal,prop.id+'_BEAM');
        break;
      case 'ramp': {
        const slab=addBox(w,.3,d,x,.46,z,materials.concrete,prop.id+'_SLAB',prop.collider);
        slab.rotation.x=-.12;
        for(let i=0;i<4;i++)addBox(.16,.14,d*.9,x-w*.4+i*w*.8/3,.7,z,materials.yellow,prop.id+'_EDGE');
        break;
      }
      case 'wheel-stop':
        addBox(w,.22,d,x,.11,z,materials.concrete,prop.id,prop.collider);
        break;
      default:
        throw new Error('Unsupported Kaldar prop type: '+prop.type);
    }
  }

  for (const prop of layout.props) renderProp(prop);

  // Objective and entry markers are subtle scene guides, not collision surfaces.
  for (const objective of layout.objectives) {
    const [x,z]=objective.position;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.2,.11,8,36),
      new THREE.MeshBasicMaterial({color:objective.mode==='campaign'?0x67d4cf:0xf0c66d,transparent:true,opacity:.72}));
    ring.rotation.x=Math.PI/2;ring.position.set(x,.12,z);ring.name='OBJECTIVE_'+objective.id;group.add(ring);
  }

  const materialSet = new Set();
  group.traverse(object => {
    if (object.geometry) object.geometry.computeBoundingSphere?.();
    if (object.material) {
      for (const material of Array.isArray(object.material)?object.material:[object.material]) materialSet.add(material);
    }
  });

  return {
    group,
    colliders,
    solidMeshes,
    snapshot: {
      districts: layout.districts.length,
      streets: layout.streets.length,
      buildings: layout.buildings.length,
      props: layout.props.length,
      collidableProps: layout.props.filter(prop=>prop.collider).length,
      surfaceDetails,
      architectureDetails,
      marketStreetscape,
      weatheringDetails: { ...weatheringDetails, texture: undefined },
      pbr: pbrState,
      objectives: layout.objectives.length,
      bounds: layout.bounds
    },
    dispose() {
      disposed = true;
      if (pbrResources) pbrResources.dispose();
      if (weatheringDetails.texture) weatheringDetails.texture.dispose();
      scene.remove(group);
      group.traverse(object => { if(object.geometry)object.geometry.dispose(); });
      for (const material of materialSet) material.dispose();
      for (const texture of signTextures) texture.dispose();
      group.clear();
      colliders.length=0;
      solidMeshes.length=0;
    }
  };
}
