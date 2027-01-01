import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function createMissionEnvironment({ THREE, scene, renderer = null, player, camera = null, onThunder = null, getThreats = null, getCombatActive = null, onSquadFire = null }) {
  const root = new THREE.Group();
  root.name = 'IRON_VEIL_FIRST_CONTACT_ENVIRONMENT';
  scene.add(root);
  root.visible = false;

  const material = (color, roughness = 0.82, metalness = 0.08, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  // Small generated tileable maps add surface variation without remote texture requests.
  function makeSurfaceTexture(kind, size = 256) {
    const canvas = document.createElement('canvas');
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d');
    const palettes = {
      ground: { base: '#37413e', light: 'rgba(160,169,151,', dark: 'rgba(5,12,13,' },
      concrete: { base: '#596264', light: 'rgba(190,194,181,', dark: 'rgba(12,20,21,' },
      rock: { base: '#343d40', light: 'rgba(139,151,148,', dark: 'rgba(3,8,11,' },
      metal: { base: '#465150', light: 'rgba(204,214,206,', dark: 'rgba(4,10,12,' }
    };
    const palette = palettes[kind] || palettes.ground;
    let seed = ({ ground: 173, concrete: 293, rock: 419, metal: 557 }[kind] || 71);
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    ctx.fillStyle = palette.base;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < (kind === 'metal' ? 720 : 1450); i++) {
      const x = random() * size, y = random() * size;
      const alpha = 0.025 + random() * 0.095;
      ctx.fillStyle = (random() > 0.48 ? palette.light : palette.dark) + alpha + ')';
      if (kind === 'metal') {
        ctx.fillRect(x, y, 3 + random() * 18, 0.5 + random() * 1.2);
      } else {
        const radius = kind === 'ground' ? 0.5 + random() * 2.5 : 1 + random() * 4;
        ctx.beginPath();
        ctx.ellipse(x, y, radius * (0.7 + random()), radius * 0.55, random() * 3.14, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (kind === 'concrete') {
      ctx.strokeStyle = 'rgba(9,17,18,.19)';
      ctx.lineWidth = 1;
      for (let x = 42; x < size; x += 86) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, size); ctx.stroke();
      }
      for (let y = 60; y < size; y += 96) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(4,10,11,.2)';
      for (let i = 0; i < 7; i++) {
        const x = random() * size;
        ctx.beginPath(); ctx.moveTo(x, random() * 30); ctx.lineTo(x + (random() - .5) * 8, 65 + random() * 120); ctx.stroke();
      }
      // Rain runoff and mineral staining break up the clean, uniform concrete panels.
      for (let i = 0; i < 18; i++) {
        const x = random() * size;
        const y = random() * size;
        const length = 12 + random() * 74;
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(5,12,14,.19)' : 'rgba(190,197,188,.075)';
        ctx.lineWidth = 1 + random() * 3.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + (random() - .5) * 5, y + length * .28,
          x + (random() - .5) * 6, y + length * .72,
          x + (random() - .5) * 3, y + length);
        ctx.stroke();
      }
      // Small spalls expose lighter aggregate at chipped panel edges.
      for (let i = 0; i < 42; i++) {
        const x = random() * size, y = random() * size;
        ctx.fillStyle = random() > .5 ? 'rgba(207,207,193,.13)' : 'rgba(6,12,14,.12)';
        ctx.fillRect(x, y, 1 + random() * 3, 1 + random() * 2);
      }
    } else if (kind === 'ground') {
      // Break up the old full-width horizontal strokes: repeated long lines made
      // the valley floor read like a tiled grid at gameplay distance.
      for (let i = 0; i < 112; i++) {
        const x = 7 + random() * (size - 14);
        const y = 7 + random() * (size - 14);
        const length = 4 + random() * 24;
        const angle = (random() - 0.5) * Math.PI * 0.8;
        ctx.strokeStyle = random() > 0.46
          ? 'rgba(7,14,13,.09)'
          : 'rgba(172,177,160,.075)';
        ctx.lineWidth = 0.45 + random() * 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
        ctx.stroke();
      }
      for (let i = 0; i < 34; i++) {
        const x = 8 + random() * (size - 16);
        const y = 8 + random() * (size - 16);
        const radius = 2 + random() * 7;
        ctx.fillStyle = random() > 0.5 ? 'rgba(8,14,13,.055)' : 'rgba(176,179,163,.045)';
        ctx.beginPath();
        ctx.ellipse(x, y, radius * (0.8 + random() * 0.5), radius * 0.35, random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'metal') {
      ctx.strokeStyle = 'rgba(226,232,220,.12)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 16; i++) {
        const x = 16 + random() * (size - 32), y = 16 + random() * (size - 32);
        ctx.beginPath(); ctx.arc(x, y, 1.2, 0, Math.PI * 2); ctx.stroke();
      }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
  }

  // Generate lightweight, tileable tangent-space normals and roughness maps alongside
  // the colour maps. These are procedural PBR detail maps, not flat colour noise.
  function makeSurfaceRelief(kind, size = 256) {
    const normalCanvas = document.createElement('canvas');
    const roughnessCanvas = document.createElement('canvas');
    normalCanvas.width = normalCanvas.height = size;
    roughnessCanvas.width = roughnessCanvas.height = size;
    const normalCtx = normalCanvas.getContext('2d');
    const roughnessCtx = roughnessCanvas.getContext('2d');
    const normalImage = normalCtx.createImageData(size, size);
    const roughnessImage = roughnessCtx.createImageData(size, size);
    const heights = new Float32Array(size * size);
    const tau = Math.PI * 2;
    const seed = ({ ground: 1.7, concrete: 3.1, rock: 4.9, metal: 6.3, skin: 8.1, fabric: 9.7, gear: 11.3 }[kind] || 2.4);
    const baseRoughness = ({ ground: 0.94, concrete: 0.86, rock: 0.97, metal: 0.48, skin: 0.68, fabric: 0.91, gear: 0.74 }[kind] || 0.82);
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const broad = Math.sin(tau * (u * 3 + seed)) * Math.cos(tau * (v * 4 - seed * 0.31));
        const medium = Math.sin(tau * (u * 13 + v * 7 + seed)) * Math.cos(tau * (v * 11 - u * 5));
        const fine = Math.sin(tau * (u * 37 + seed * 0.7)) * Math.cos(tau * (v * 31 - seed * 0.4));
        const brushed = kind === 'metal'
          ? Math.sin(tau * (v * 82 + Math.sin(u * tau * 5) * 0.025 + seed))
          : 0;
        const skinPores = Math.sin(tau * (u * 89 + seed * 0.23))
          * Math.cos(tau * (v * 83 - seed * 0.17));
        heights[y * size + x] = kind === 'metal'
          ? broad * 0.035 + medium * 0.018 + brushed * 0.012
          : kind === 'skin'
            ? broad * 0.004 + medium * 0.006 + fine * 0.006 + skinPores * 0.009
            : kind === 'fabric'
              ? broad * 0.045 + medium * 0.035 + fine * 0.025
              : kind === 'gear'
                ? broad * 0.035 + medium * 0.028 + fine * 0.018
                : broad * 0.075 + medium * 0.052 + fine * 0.022;
      }
    }
    const normalStrength = kind === 'skin' ? 8.4
      : kind === 'fabric' ? 6.8
        : kind === 'gear' ? 6.2
          : kind === 'metal' ? 5.2 : kind === 'concrete' ? 7.2 : 6.0;
    for (let y = 0; y < size; y++) {
      const ym = (y + size - 1) % size, yp = (y + 1) % size;
      for (let x = 0; x < size; x++) {
        const xm = (x + size - 1) % size, xp = (x + 1) % size;
        const index = (y * size + x) * 4;
        const dx = (heights[y * size + xp] - heights[y * size + xm]) * normalStrength;
        const dy = (heights[yp * size + x] - heights[ym * size + x]) * normalStrength;
        const nx = -dx, ny = -dy, nz = 1;
        const length = Math.hypot(nx, ny, nz) || 1;
        normalImage.data[index] = Math.round((nx / length * 0.5 + 0.5) * 255);
        normalImage.data[index + 1] = Math.round((ny / length * 0.5 + 0.5) * 255);
        normalImage.data[index + 2] = Math.round((nz / length * 0.5 + 0.5) * 255);
        normalImage.data[index + 3] = 255;
        const detailStrength = kind === 'skin' ? 0.018 : kind === 'fabric' ? 0.035 : 0.045;
        const detail = Math.sin(tau * (x / size * (kind === 'skin' ? 47 : 19) + y / size * (kind === 'skin' ? 43 : 23) + seed)) * detailStrength;
        const variation = Math.max(0, Math.min(1, baseRoughness + detail - heights[y * size + x] * 0.12));
        const roughness = Math.round(variation * 255);
        roughnessImage.data[index] = roughness;
        roughnessImage.data[index + 1] = roughness;
        roughnessImage.data[index + 2] = roughness;
        roughnessImage.data[index + 3] = 255;
      }
    }
    normalCtx.putImageData(normalImage, 0, 0);
    roughnessCtx.putImageData(roughnessImage, 0, 0);
    const normalMap = new THREE.CanvasTexture(normalCanvas);
    const roughnessMap = new THREE.CanvasTexture(roughnessCanvas);
    for (const texture of [normalMap, roughnessMap]) {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = 4;
      texture.needsUpdate = true;
    }
    normalMap.colorSpace = THREE.NoColorSpace;
    roughnessMap.colorSpace = THREE.NoColorSpace;
    return { normalMap, roughnessMap };
  }

  const groundTexture = makeSurfaceTexture('ground');
  groundTexture.repeat.set(14, 14);
  const concreteTexture = makeSurfaceTexture('concrete');
  concreteTexture.repeat.set(2.2, 1.6);
  const rockTexture = makeSurfaceTexture('rock');
  rockTexture.repeat.set(1.6, 1.6);
  const metalTexture = makeSurfaceTexture('metal');
  metalTexture.repeat.set(2, 1.5);

  const groundRelief = makeSurfaceRelief('ground');
  groundRelief.normalMap.repeat.copy(groundTexture.repeat);
  groundRelief.roughnessMap.repeat.copy(groundTexture.repeat);
  const concreteRelief = makeSurfaceRelief('concrete');
  concreteRelief.normalMap.repeat.copy(concreteTexture.repeat);
  concreteRelief.roughnessMap.repeat.copy(concreteTexture.repeat);
  const rockRelief = makeSurfaceRelief('rock');
  rockRelief.normalMap.repeat.copy(rockTexture.repeat);
  rockRelief.roughnessMap.repeat.copy(rockTexture.repeat);
  const metalRelief = makeSurfaceRelief('metal');
  metalRelief.normalMap.repeat.copy(metalTexture.repeat);
  metalRelief.roughnessMap.repeat.copy(metalTexture.repeat);
  // Character-only detail maps are deliberately subtle: skin pores, woven cloth
  // and worn equipment breakup fill missing PBR channels without replacing GLB maps.
  const characterSkinRelief = makeSurfaceRelief('skin');
  const characterFabricRelief = makeSurfaceRelief('fabric');
  const characterGearRelief = makeSurfaceRelief('gear');

  const rock = material(0xffffff, 0.96, 0.02, {
    map: rockTexture, normalMap: rockRelief.normalMap, roughnessMap: rockRelief.roughnessMap,
    normalScale: new THREE.Vector2(0.72, 0.72)
  });
  const darkRock = material(0xb9c3c3, 0.98, 0.01, {
    map: rockTexture, normalMap: rockRelief.normalMap, roughnessMap: rockRelief.roughnessMap,
    normalScale: new THREE.Vector2(0.82, 0.82)
  });
  const wetConcrete = material(0xffffff, 0.48, 0.24, {
    map: concreteTexture, normalMap: concreteRelief.normalMap, roughnessMap: concreteRelief.roughnessMap,
    normalScale: new THREE.Vector2(0.58, 0.58)
  });
  const steel = material(0xffffff, 0.42, 0.62, {
    map: metalTexture, normalMap: metalRelief.normalMap, roughnessMap: metalRelief.roughnessMap,
    normalScale: new THREE.Vector2(0.34, 0.34)
  });
  const darkSteel = material(0xb9c2c0, 0.54, 0.48, {
    map: metalTexture, normalMap: metalRelief.normalMap, roughnessMap: metalRelief.roughnessMap,
    normalScale: new THREE.Vector2(0.38, 0.38)
  });

  // Light mineral-toned reinforced concrete keeps station blocks readable in
  // storm lighting while retaining procedural PBR surface relief.
  const stationWallMaterial = material(0xc3c6bd, 0.91, 0.025, {
    map: concreteTexture,
    normalMap: concreteRelief.normalMap,
    roughnessMap: concreteRelief.roughnessMap,
    normalScale: new THREE.Vector2(0.48, 0.48)
  });

  // Local photographic PBR sets replace the generated-noise look on man-made
  // surfaces: cast concrete, painted industrial metal and weathered asphalt.
  const stationPhotoTextureState = {
    concreteLoaded: 0, metalLoaded: 0, asphaltLoaded: 0, failed: 0
  };
  const stationPhotoLoader = new THREE.TextureLoader();
  function loadStationPbrSet(kind, files, targets, repeat) {
    for (const [slot, filename, colorSpace] of files) {
      const url = new URL('./assets/environment/' + filename, import.meta.url).href;
      stationPhotoLoader.load(url, texture => {
        texture.colorSpace = colorSpace;
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(repeat[0], repeat[1]);
        texture.anisotropy = Math.min(4, renderer?.capabilities?.getMaxAnisotropy?.() || 4);
        texture.generateMipmaps = true;
        texture.needsUpdate = true;
        for (const target of targets) {
          target[slot] = texture;
          if (slot === 'map') target.color.setHex(0xffffff);
          target.needsUpdate = true;
        }
        stationPhotoTextureState[kind + 'Loaded']++;
      }, undefined, () => {
        stationPhotoTextureState.failed++;
      });
    }
  }

  // Photo-based PBR rock maps are downloaded locally by "npm run assets:vendor".
  // The generated maps remain a safe fallback for users who have not vendored them.
  const mountainRock = material(0xffffff, 0.96, 0.015, {
    map: rockTexture,
    normalMap: rockRelief.normalMap,
    roughnessMap: rockRelief.roughnessMap,
    normalScale: new THREE.Vector2(0.86, 0.86),
    displacementScale: 0.28,
    displacementBias: -0.12
  });
  const photoRockTextureState = { loaded: 0, failed: 0 };
  const photoRockTextureLoader = new THREE.TextureLoader();
  const photoRockTextureAssets = [
    ['map', 'dark-rock-albedo-2k.jpg', THREE.SRGBColorSpace],
    ['normalMap', 'dark-rock-normal-2k.jpg', THREE.NoColorSpace],
    ['roughnessMap', 'dark-rock-roughness-2k.jpg', THREE.NoColorSpace],
    ['displacementMap', 'dark-rock-displacement-2k.jpg', THREE.NoColorSpace]
  ];
  for (const [slot, filename, colorSpace] of photoRockTextureAssets) {
    const url = new URL('./assets/environment/' + filename, import.meta.url).href;
    photoRockTextureLoader.load(url, texture => {
      texture.colorSpace = colorSpace;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(6, 3);
      texture.anisotropy = 4;
      texture.generateMipmaps = true;
      mountainRock[slot] = texture;
      if (slot === 'displacementMap') {
        mountainRock.displacementScale = 0.32;
        mountainRock.displacementBias = -0.15;
      }
      mountainRock.needsUpdate = true;
      photoRockTextureState.loaded++;
    }, undefined, () => {
      photoRockTextureState.failed++;
    });
  }

  // Foreground cliffs use a lighter weathered boulder scan so wet-night lighting
  // still reveals real surface colour, chips and fracture detail.
  const weatheredBoulder = material(0xffffff, 0.78, 0.01, {
    map: rockTexture,
    normalMap: rockRelief.normalMap,
    roughnessMap: rockRelief.roughnessMap,
    normalScale: new THREE.Vector2(0.92, 0.92),
    displacementScale: 0.18,
    displacementBias: -0.07
  });
  const photoBoulderTextureState = { loaded: 0, failed: 0 };
  const photoBoulderTextureAssets = [
    ['map', 'weathered-rock-albedo-2k.jpg', THREE.SRGBColorSpace],
    ['normalMap', 'weathered-rock-normal-2k.jpg', THREE.NoColorSpace],
    ['roughnessMap', 'weathered-rock-roughness-2k.jpg', THREE.NoColorSpace],
    ['displacementMap', 'weathered-rock-displacement-2k.jpg', THREE.NoColorSpace]
  ];
  for (const [slot, filename, colorSpace] of photoBoulderTextureAssets) {
    const url = new URL('./assets/environment/' + filename, import.meta.url).href;
    photoRockTextureLoader.load(url, texture => {
      texture.colorSpace = colorSpace;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(3.2, 2.6);
      texture.anisotropy = 4;
      texture.generateMipmaps = true;
      weatheredBoulder[slot] = texture;
      if (slot === 'displacementMap') {
        weatheredBoulder.displacementScale = 0.2;
        weatheredBoulder.displacementBias = -0.08;
      }
      weatheredBoulder.needsUpdate = true;
      photoBoulderTextureState.loaded++;
    }, undefined, () => {
      photoBoulderTextureState.failed++;
    });
  }
  const glass = new THREE.MeshStandardMaterial({
    color: 0x385d68, emissive: 0x172c34, roughness: 0.22, metalness: 0.58
  });
  const amber = new THREE.MeshStandardMaterial({
    color: 0xd9a75d, emissive: 0x6a3514, emissiveIntensity: 0.9, roughness: 0.4
  });
  const colliders = [];
  const environmentAssetState = {
    requested: 0, loaded: 0, failed: 0,
    controlRoomLoaded: false, workshopLoaded: false, generatorHallLoaded: false,
    guardTowerLoaded: false, substationLoaded: false,
    screeSlopeInstances: 0, screeSlopeTriangles: 0,
    juniperShrubInstances: 0, grassClumpInstances: 0, errors: []
  };
  // Configure both GLTFLoaders for the KTX2/Basis and meshopt payloads used by the vendored GLBs.
  const ktx2Loader = new KTX2Loader();
  ktx2Loader.setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/basis/');
  if (renderer) ktx2Loader.detectSupport(renderer);
  const configureModelLoader = loader => {
    loader.setKTX2Loader(ktx2Loader);
    loader.setMeshoptDecoder(MeshoptDecoder);
    return loader;
  };
  const environmentModelLoader = configureModelLoader(new GLTFLoader());
  const environmentSurfaceState = {
    modelsTuned: 0,
    materialsTuned: 0,
    detailNormalMapsAdded: 0,
    detailRoughnessMapsAdded: 0
  };
  function countModelTriangles(model) {
    let triangles = 0;
    model.traverse(node => {
      if (!node.isMesh || !node.geometry) return;
      triangles += node.geometry.index ? node.geometry.index.count / 3
        : (node.geometry.attributes.position?.count || 0) / 3;
    });
    return Math.round(triangles);
  }
  function tuneEnvironmentModelMaterials(model, filename) {
    const assetName = String(filename || '').toLowerCase();
    model.traverse(node => {
      if (!node.isMesh || !node.material) return;
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      for (const entry of materials) {
        if (!entry) continue;
        const name = String(entry.name || '').toLowerCase();
        const glassLike = /glass|glazing|window/.test(name);
        const concreteLike = /concrete|wall|body|plinth|apron|floor|liner/.test(name);
        const metalLike = /metal|steel|galvan|roof|shutter|trim|aluminium|conductor|transformer|kiosk_paint|chain_link/.test(name);
        const rockLike = /rock|gravel|scree/.test(name);

        // Preserve every embedded GLB colour/normal/roughness texture. Add the
        // local tileable detail maps only where the source material has no map.
        if (concreteLike) {
          if (!entry.normalMap) {
            entry.normalMap = concreteRelief.normalMap;
            entry.normalScale?.set(0.42, 0.42);
            if (!entry.normalScale) entry.normalScale = new THREE.Vector2(0.42, 0.42);
            environmentSurfaceState.detailNormalMapsAdded++;
          }
          if (!entry.roughnessMap) {
            entry.roughnessMap = concreteRelief.roughnessMap;
            environmentSurfaceState.detailRoughnessMapsAdded++;
          }
          entry.roughness = Math.max(0.72, entry.roughness ?? 0.82);
          entry.metalness = Math.min(0.12, entry.metalness ?? 0);
          entry.envMapIntensity = Math.min(0.82, entry.envMapIntensity ?? 0.82);
        } else if (metalLike) {
          if (!entry.normalMap) {
            entry.normalMap = metalRelief.normalMap;
            entry.normalScale?.set(0.3, 0.3);
            if (!entry.normalScale) entry.normalScale = new THREE.Vector2(0.3, 0.3);
            environmentSurfaceState.detailNormalMapsAdded++;
          }
          if (!entry.roughnessMap) {
            entry.roughnessMap = metalRelief.roughnessMap;
            environmentSurfaceState.detailRoughnessMapsAdded++;
          }
          entry.roughness = Math.max(0.46, entry.roughness ?? 0.58);
          entry.metalness = Math.max(0.22, Math.min(0.82, entry.metalness ?? 0.48));
          entry.envMapIntensity = Math.min(0.9, entry.envMapIntensity ?? 0.9);
        } else if (rockLike) {
          if (!entry.normalMap) {
            entry.normalMap = rockRelief.normalMap;
            entry.normalScale?.set(0.52, 0.52);
            if (!entry.normalScale) entry.normalScale = new THREE.Vector2(0.52, 0.52);
            environmentSurfaceState.detailNormalMapsAdded++;
          }
          if (!entry.roughnessMap) {
            entry.roughnessMap = rockRelief.roughnessMap;
            environmentSurfaceState.detailRoughnessMapsAdded++;
          }
          entry.roughness = Math.max(0.86, entry.roughness ?? 0.9);
          entry.metalness = Math.min(0.08, entry.metalness ?? 0);
          entry.envMapIntensity = Math.min(0.68, entry.envMapIntensity ?? 0.68);
        } else if (glassLike) {
          entry.roughness = Math.max(0.14, Math.min(0.32, entry.roughness ?? 0.2));
          entry.envMapIntensity = Math.min(0.88, entry.envMapIntensity ?? 0.88);
        } else {
          entry.envMapIntensity = Math.min(1.0, entry.envMapIntensity ?? 0.9);
        }
        entry.needsUpdate = true;
        environmentSurfaceState.materialsTuned++;
      }
    });
    environmentSurfaceState.modelsTuned++;
  }
  function requestEnvironmentModel(filename, onLoaded) {
    environmentAssetState.requested++;
    const url = new URL('./assets/environment/models/' + filename, import.meta.url).href;
    environmentModelLoader.load(url, gltf => {
      environmentAssetState.loaded++;
      tuneEnvironmentModelMaterials(gltf.scene, filename);
      onLoaded(gltf.scene, gltf);
    }, undefined, error => {
      environmentAssetState.failed++;
      const message = error?.message || error?.target?.statusText || String(error || 'unknown loader error');
      environmentAssetState.errors.push({ filename, message });
      console.warn('IRON VEIL: environment GLB failed to load:', filename, message);
    });
  }

  function addBox(parent, x, y, z, sx, sy, sz, mat, collision = false) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (collision) colliders.push({ x, y, z, hx: sx / 2, hy: sy / 2, hz: sz / 2 });
    return mesh;
  }

  // Radiused cast-concrete and folded-metal edges catch highlights rather than
  // exposing the razor-sharp silhouette of primitive box geometry.
  function addRoundedBox(parent, x, y, z, sx, sy, sz, mat, collision = false, radius = 0.055) {
    const bevel = Math.min(radius, sx * 0.2, sy * 0.2, sz * 0.2);
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(sx, sy, sz, 3, bevel), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (collision) colliders.push({ x, y, z, hx: sx / 2, hy: sy / 2, hz: sz / 2 });
    return mesh;
  }

  function addCylinder(parent, x, y, z, radius, height, mat, segments = 12) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, segments), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Rook's tags are a physical mission pickup, revealed only after his loss sequence.
  const rookDogTags = new THREE.Group();
  rookDogTags.name = 'ROOK_DOG_TAGS';
  rookDogTags.position.set(0, 0.055, 15);
  rookDogTags.visible = false;
  root.add(rookDogTags);
  let rookDogTagsCollected = false;
  const dogTagMetal = new THREE.MeshStandardMaterial({
    color: 0xd7dfdc, metalness: 0.72, roughness: 0.24,
    emissive: 0x78613b, emissiveIntensity: 0.38, side: THREE.DoubleSide
  });
  const dogTagDark = new THREE.MeshStandardMaterial({
    color: 0x303b3d, metalness: 0.74, roughness: 0.42
  });
  const dogTagGlow = new THREE.MeshBasicMaterial({
    color: 0xd7b36e, transparent: true, opacity: 0.28,
    side: THREE.DoubleSide, depthWrite: false
  });
  const pickupRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.42, 32), dogTagGlow);
  pickupRing.rotation.x = -Math.PI / 2;
  pickupRing.position.y = -0.025;
  rookDogTags.add(pickupRing);
  const tagChain = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.009, 6, 24), dogTagMetal);
  tagChain.rotation.x = -Math.PI / 2;
  tagChain.position.set(0, 0.008, -0.055);
  rookDogTags.add(tagChain);
  function makeDogTag(x, z, rotation) {
    const shape = new THREE.Shape();
    shape.moveTo(-0.075, 0.12);
    shape.quadraticCurveTo(-0.11, 0.12, -0.11, 0.075);
    shape.lineTo(-0.11, -0.075);
    shape.quadraticCurveTo(-0.11, -0.12, -0.065, -0.12);
    shape.lineTo(0.065, -0.12);
    shape.quadraticCurveTo(0.11, -0.12, 0.11, -0.075);
    shape.lineTo(0.11, 0.075);
    shape.quadraticCurveTo(0.11, 0.12, 0.075, 0.12);
    shape.lineTo(-0.075, 0.12);
    const tag = new THREE.Mesh(new THREE.ShapeGeometry(shape, 10), dogTagMetal);
    tag.rotation.x = -Math.PI / 2;
    tag.rotation.z = rotation;
    tag.scale.setScalar(1.22);
    tag.position.set(x, 0.024, z);
    rookDogTags.add(tag);
    const hole = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.006, 6, 12), dogTagDark);
    hole.rotation.x = -Math.PI / 2;
    hole.position.set(x, 0.019, z - 0.082);
    rookDogTags.add(hole);
    const stamp = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.008, 0.018), dogTagDark);
    stamp.position.set(x, 0.02, z + 0.022);
    rookDogTags.add(stamp);
  }
  makeDogTag(-0.09, 0.015, -0.16);
  makeDogTag(0.09, -0.035, 0.18);
  function resetRookDogTags() {
    rookDogTagsCollected = false;
    rookDogTags.visible = false;
  }
  function collectRookDogTags() {
    if (!rookDogTags.visible || rookDogTagsCollected) return false;
    rookDogTagsCollected = true;
    rookDogTags.visible = false;
    return true;
  }

  // Wet valley floor and distant angular ridgelines.
  const terrainGeometry = new THREE.PlaneGeometry(92, 92, 48, 48);
  const terrainPositions = terrainGeometry.attributes.position;
  for (let i = 0; i < terrainPositions.count; i++) {
    const x = terrainPositions.getX(i);
    const y = terrainPositions.getY(i);
    const edge = Math.max(Math.abs(x), Math.abs(y)) / 46;
    const broadSlope = Math.sin(x * 0.12) * Math.cos(y * 0.15) * 0.17;
    const drainage = Math.sin(x * 0.31 + y * 0.14) * 0.055;
    const shelf = Math.cos(y * 0.27 - x * 0.11) * 0.045;
    const height = (broadSlope + drainage + shelf) * Math.min(1, edge * 1.35);
    terrainPositions.setZ(i, height);
  }
  terrainGeometry.computeVertexNormals();
  // Broad biome tinting gives the existing terrain mesh damp channels, mineral
  // shoulders and softer soil transitions without adding another material pass.
  const terrainColorData = new Float32Array(terrainPositions.count * 3);
  const soilTint = new THREE.Color(0xe2dfcb);
  const wetSoilTint = new THREE.Color(0xb7c6c5);
  const exposedRockTint = new THREE.Color(0xd1d4d1);
  const terrainVertexColor = new THREE.Color();
  for (let i = 0; i < terrainPositions.count; i++) {
    const x = terrainPositions.getX(i);
    const z = -terrainPositions.getY(i);
    const edge = Math.max(Math.abs(x), Math.abs(z)) / 46;
    const height = terrainPositions.getZ(i);
    const drainage = 0.5 + 0.5 * Math.sin(x * 0.145 + z * 0.105 + Math.sin(z * 0.07));
    const wetMask = THREE.MathUtils.clamp(0.07 + drainage * 0.19 + Math.max(0, 0.55 - edge) * 0.045, 0.06, 0.29);
    const rockMask = THREE.MathUtils.clamp((edge - 0.43) * 0.72 + Math.max(0, height + 0.015) * 0.42, 0, 0.3);
    terrainVertexColor.copy(soilTint).lerp(wetSoilTint, wetMask).lerp(exposedRockTint, rockMask);
    terrainVertexColor.multiplyScalar(0.975 + 0.025 * Math.sin(x * 0.21 - z * 0.17));
    const offset = i * 3;
    terrainColorData[offset] = terrainVertexColor.r;
    terrainColorData[offset + 1] = terrainVertexColor.g;
    terrainColorData[offset + 2] = terrainVertexColor.b;
  }
  terrainGeometry.setAttribute('color', new THREE.Float32BufferAttribute(terrainColorData, 3));
  const terrainMaterial = material(0xffffff, 0.82, 0.08, {
    map: groundTexture, normalMap: groundRelief.normalMap, roughnessMap: groundRelief.roughnessMap,
    normalScale: new THREE.Vector2(0.36, 0.36), vertexColors: true
  });
  const terrain = new THREE.Mesh(terrainGeometry, terrainMaterial);
  terrain.rotation.x = -Math.PI / 2;
  terrain.position.y = -0.02;
  terrain.receiveShadow = true;
  root.add(terrain);

  const peaks = [
    [-52, -44, 34, 31], [-30, -56, 39, 34], [2, -60, 44, 36],
    [37, -53, 40, 32], [59, -26, 36, 30], [-58, 10, 38, 32],
    [57, 23, 40, 34], [-42, 49, 35, 30], [6, 58, 42, 35], [42, 49, 36, 30]
  ];


  // Continuous mountain landform: one connected height field rises out of the
  // playable valley floor. The old isolated ridge blobs looked like giant rocks
  // sitting on the horizon; this mesh gives every massif a proper foot, shoulder,
  // long slope and crest.
  const clampMountain = value => Math.max(0, Math.min(1, value));
  const smoothMountain = value => {
    const t = clampMountain(value);
    return t * t * (3 - 2 * t);
  };
  function mountainHeightAt(x, z) {
    const edgeDistance = Math.max(Math.abs(x), Math.abs(z));
    const climb = clampMountain((edgeDistance - 42) / 84);
    const slopeBlend = smoothMountain(climb);
    const slopeExponent = 0.9
      + 0.95 * (0.5 + 0.5 * Math.sin(x * 0.026 + z * 0.019 + Math.sin(z * 0.012) * 0.6));
    const mainRise = 36 * Math.pow(slopeBlend, slopeExponent);

    // Broad geological shoulders, long gullies and folded terrain vary the
    // gradient continuously across the four valley faces (no disconnected domes).
    const broadShoulders = (
      Math.sin(x * 0.043 + z * 0.029) * 2.8
      + Math.sin(x * 0.018 - z * 0.025) * 2.0
      + Math.cos((x + z) * 0.022) * 1.6
    ) * slopeBlend;
    const erodedFaces = (
      Math.sin(x * 0.07 + z * 0.044) * 0.8
      + Math.cos(x * 0.11 - z * 0.065) * 0.45
    ) * slopeBlend;

    // The ten peak controls shape the upper ridge line, but remain part of the
    // same height field instead of becoming separate floating meshes.
    let peakLift = 0;
    for (const [peakX, peakZ, radius, height] of peaks) {
      const dx = (x - peakX) / (radius * 0.95);
      const dz = (z - peakZ) / (radius * 0.82);
      const influence = Math.exp(-0.5 * (dx * dx + dz * dz));
      peakLift = Math.max(peakLift, influence * height * 0.32 * slopeBlend);
    }
    return -0.12 + mainRise + peakLift + broadShoulders + erodedFaces;
  }

  const mountainLandscapeGeometry = new THREE.PlaneGeometry(320, 320, 192, 192);
  const mountainLandscapePositions = mountainLandscapeGeometry.attributes.position;
  const mountainLandscapeColors = new Float32Array(mountainLandscapePositions.count * 3);
  const mountainRockBaseTint = new THREE.Color(0xe1e0d7);
  const mountainRockCoolTint = new THREE.Color(0xc5cbc7);
  const mountainRockVertexTint = new THREE.Color();
  let lowerSlopeHeightSum = 0, lowerSlopeSamples = 0;
  let upperSlopeHeightSum = 0, upperSlopeSamples = 0;
  let mountainMaxHeight = -Infinity;
  for (let i = 0; i < mountainLandscapePositions.count; i++) {
    const x = mountainLandscapePositions.getX(i);
    const z = -mountainLandscapePositions.getY(i);
    const height = mountainHeightAt(x, z);
    const edgeDistance = Math.max(Math.abs(x), Math.abs(z));
    mountainLandscapePositions.setZ(i, height);
    mountainMaxHeight = Math.max(mountainMaxHeight, height);
    if (edgeDistance >= 52 && edgeDistance <= 78) {
      lowerSlopeHeightSum += height;
      lowerSlopeSamples++;
    }
    if (edgeDistance >= 100 && edgeDistance <= 135) {
      upperSlopeHeightSum += height;
      upperSlopeSamples++;
    }
    const strata = 0.5 + 0.5 * Math.sin(x * 0.075 + z * 0.052 + Math.sin(z * 0.025));
    const tintBlend = 0.08 + 0.12 * strata;
    mountainRockVertexTint.copy(mountainRockBaseTint).lerp(mountainRockCoolTint, tintBlend);
    mountainRockVertexTint.multiplyScalar(0.96 + 0.04 * Math.sin(x * 0.037 - z * 0.029));
    const colorOffset = i * 3;
    mountainLandscapeColors[colorOffset] = mountainRockVertexTint.r;
    mountainLandscapeColors[colorOffset + 1] = mountainRockVertexTint.g;
    mountainLandscapeColors[colorOffset + 2] = mountainRockVertexTint.b;
  }
  mountainLandscapeGeometry.setAttribute('color', new THREE.Float32BufferAttribute(mountainLandscapeColors, 3));
  mountainLandscapeGeometry.computeVertexNormals();
  mountainLandscapeGeometry.computeBoundingSphere();
  mountainRock.vertexColors = true;
  mountainRock.needsUpdate = true;
  const mountainLandscape = new THREE.Mesh(mountainLandscapeGeometry, mountainRock);
  mountainLandscape.name = 'CONTINUOUS_MOUNTAIN_LANDSCAPE';
  mountainLandscape.rotation.x = -Math.PI / 2;
  mountainLandscape.position.y = 0;
  mountainLandscape.castShadow = false;
  mountainLandscape.receiveShadow = true;
  root.add(mountainLandscape);

  const continuousMountainVertices = mountainLandscapeGeometry.attributes.position.count;
  // Retain the legacy diagnostic key while changing its meaning to the single
  // connected mountain surface, not a sum of separate ridge objects.
  const distantRidgeVertices = continuousMountainVertices;
  const mountainSlopeProfile = {
    lowerSlopeMean: lowerSlopeSamples ? Number((lowerSlopeHeightSum / lowerSlopeSamples).toFixed(2)) : null,
    upperSlopeMean: upperSlopeSamples ? Number((upperSlopeHeightSum / upperSlopeSamples).toFixed(2)) : null,
    highestPoint: Number(mountainMaxHeight.toFixed(2))
  };


  // Lightweight environmental dressing: one instanced batch of gravel and one
  // instanced batch of hardy alpine scrub. Instances do not add collision bodies.
  let scatterSeed = 8213;
  const scatterRandom = () => {
    scatterSeed = (scatterSeed * 1664525 + 1013904223) >>> 0;
    return scatterSeed / 4294967296;
  };
  const terrainHeightAt = (x, z) => {
    const edge = Math.max(Math.abs(x), Math.abs(z)) / 46;
    return (Math.sin(x * 0.12) * Math.cos(z * 0.15) * 0.17
      + Math.sin(x * 0.31 - z * 0.14) * 0.055
      + Math.cos(z * 0.27 + x * 0.11) * 0.045) * Math.min(1, edge * 1.35);
  };
  const keepOuts = [
    { x: -5, z: -15, rx: 6.5, rz: 5.2 },
    { x: 9, z: -6, rx: 5.8, rz: 5.8 },
    { x: -1, z: -10, rx: 2.1, rz: 1.8 },
    { x: 12.3, z: -1.9, rx: 1.6, rz: 1.6 },
    { x: -17, z: -19, rx: 2.6, rz: 2.6 },
    { x: 0, z: 15, rx: 2.7, rz: 2.7 },
    { x: 5.5, z: 12.5, rx: 3.2, rz: 3.2 }
  ];
  const isClearScatterPoint = (x, z, margin = 0) =>
    keepOuts.every(zone => Math.abs(x - zone.x) > zone.rx + margin || Math.abs(z - zone.z) > zone.rz + margin);
  function placeEnvironmentModel(model, { x, z, scale = 1, yaw = 0, groundY = 0, castShadow = true }) {
    model.rotation.y = yaw;
    model.scale.setScalar(scale);
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    model.position.set(x, groundY - bounds.min.y, z);
    model.updateMatrixWorld(true);
    model.traverse(node => {
      if (!node.isMesh) return;
      node.castShadow = castShadow;
      node.receiveShadow = true;
      node.frustumCulled = true;
    });
    root.add(model);
    return model;
  }

  const gravelGeometry = new THREE.DodecahedronGeometry(0.16, 0);
  const gravelInstances = new THREE.InstancedMesh(gravelGeometry, weatheredBoulder, 112);
  gravelInstances.name = 'VALLEY_GRAVEL_INSTANCED';
  gravelInstances.castShadow = false;
  gravelInstances.receiveShadow = true;
  const scatterDummy = new THREE.Object3D();
  const gravelTint = new THREE.Color();
  const gravelPalette = [0xb9c0b8, 0x939c98, 0xd0c9b7, 0x7f8987];
  let gravelPlaced = 0, attempts = 0;
  while (gravelPlaced < gravelInstances.count && attempts < 1800) {
    attempts++;
    const x = (scatterRandom() - 0.5) * 68;
    const z = (scatterRandom() - 0.5) * 68;
    if (!isClearScatterPoint(x, z, 0.35)) continue;
    const scale = 0.28 + scatterRandom() * 1.18;
    scatterDummy.position.set(x, terrainHeightAt(x, z) + 0.035, z);
    scatterDummy.rotation.set(scatterRandom() * 0.45, scatterRandom() * Math.PI, scatterRandom() * 0.45);
    scatterDummy.scale.set(scale * (0.8 + scatterRandom() * 0.7), scale * (0.35 + scatterRandom() * 0.35), scale * (0.7 + scatterRandom() * 0.7));
    scatterDummy.updateMatrix();
    gravelInstances.setMatrixAt(gravelPlaced, scatterDummy.matrix);
    gravelInstances.setColorAt(gravelPlaced, gravelTint.setHex(gravelPalette[gravelPlaced % gravelPalette.length]));
    gravelPlaced++;
  }
  gravelInstances.count = gravelPlaced;
  gravelInstances.instanceMatrix.needsUpdate = true;
  if (gravelInstances.instanceColor) gravelInstances.instanceColor.needsUpdate = true;
  root.add(gravelInstances);

  const juniperSites = [
    [-31, -13], [-30, -2], [-31, 10], [-27, 21],
    [29, -25], [31, -12], [30, 2], [28, 18]
  ];
  const grassSites = [
    [-33, -18], [-32, -8], [-34, 4], [-32, 16], [-24, 25],
    [-16, 28], [-6, 30], [7, 31], [18, 28], [27, 24],
    [33, 14], [34, 3], [33, -8], [30, -20], [21, -29], [-24, -26]
  ];
  requestEnvironmentModel('juniper-shrub-v1-lod2.glb', source => {
    for (let i = 0; i < juniperSites.length; i++) {
      const [x, z] = juniperSites[i];
      if (!isClearScatterPoint(x, z, 1.1)) continue;
      placeEnvironmentModel(source.clone(true), {
        x, z, scale: 0.42 + (i % 3) * 0.035, yaw: i * 0.83,
        groundY: terrainHeightAt(x, z), castShadow: false
      });
      environmentAssetState.juniperShrubInstances++;
    }
  });
  requestEnvironmentModel('grass-clump-v1-lod1.glb', source => {
    for (let i = 0; i < grassSites.length; i++) {
      const [x, z] = grassSites[i];
      if (!isClearScatterPoint(x, z, 0.5) || (Math.abs(x) < 8 && Math.abs(z) < 12)) continue;
      placeEnvironmentModel(source.clone(true), {
        x, z, scale: 0.76 + (i % 4) * 0.08, yaw: i * 1.17,
        groundY: terrainHeightAt(x, z), castShadow: false
      });
      environmentAssetState.grassClumpInstances++;
    }
  });

  // Rock shoulders frame the playable approach without closing the sightline.
  requestEnvironmentModel('scree-slope-v1-lod2.glb', source => {
    const sourceTriangles = countModelTriangles(source);
    for (const [index, [x, z]] of [[-56, -5], [56, -10]].entries()) {
      const scree = source.clone(true);
      placeEnvironmentModel(scree, {
        x, z, scale: 1.08, yaw: index ? Math.PI : 0,
        groundY: mountainHeightAt(x, z), castShadow: true
      });
      scree.name = 'CC0_MOUNTAIN_SCREE_SLOPE_' + index;
      environmentAssetState.screeSlopeInstances++;
      environmentAssetState.screeSlopeTriangles += sourceTriangles;
    }
  });

  addRoundedBox(root, -5, 0.13, -15, 9.4, 0.26, 7.4, wetConcrete, false, 0.045);
  colliders.push({ x: -5, y: 1.8, z: -15, hx: 4.35, hy: 1.8, hz: 3.35 });
  addRoundedBox(root, 9, 0.13, -6, 8.7, 0.26, 8.7, wetConcrete, false, 0.045);
  colliders.push({ x: 9, y: 1.45, z: -6, hx: 3.8, hy: 1.45, hz: 3.8 });

  // The site is a remote high-altitude military communications and power relay
  // station, not a pair of isolated houses. Add its service buildings and
  // equipment yards around the perimeter while keeping the mission corridor open.
  const stationStructureNames = ['COMMS_RELAY_BLOCK', 'BACKUP_GENERATOR_HOUSE'];
  requestEnvironmentModel('control-room-v1-lod1.glb', model => {
    placeEnvironmentModel(model, {
      x: -5, z: -15, scale: 1.0, yaw: Math.PI,
      groundY: terrainHeightAt(-5, -15), castShadow: true
    });
    environmentAssetState.controlRoomLoaded = true;
  });
  const stationOutbuildingCount = 5;
  const stationStats = {
    gatehouseCount: 0,
    vehicleShelterCount: 0,
    fuelTankCount: 0,
    waterTankCount: 0,
    serviceRoadCount: 0,
    fenceVerticalCount: 0,
    gateOpeningWidth: 8.7
  };
  const stationTrimMaterial = material(0x89948d, 0.72, 0.34, {
    map: metalTexture, normalMap: metalRelief.normalMap, roughnessMap: metalRelief.roughnessMap
  });
  const stationDoorMaterial = material(0x343f40, 0.8, 0.2, {
    map: metalTexture, normalMap: metalRelief.normalMap, roughnessMap: metalRelief.roughnessMap
  });
  const stationWarningMaterial = material(0xc18d43, 0.76, 0.12);
  const stationRoofMaterial = material(0x394543, 0.82, 0.28, {
    map: metalTexture, normalMap: metalRelief.normalMap, roughnessMap: metalRelief.roughnessMap
  });
  const stationFuelMaterial = material(0x58615d, 0.74, 0.3, {
    map: metalTexture, normalMap: metalRelief.normalMap, roughnessMap: metalRelief.roughnessMap
  });

  loadStationPbrSet('concrete', [
    ['map', 'station-concrete-albedo-2k.jpg', THREE.SRGBColorSpace],
    ['normalMap', 'station-concrete-normal-2k.jpg', THREE.NoColorSpace],
    ['roughnessMap', 'station-concrete-roughness-2k.jpg', THREE.NoColorSpace]
  ], [wetConcrete, stationWallMaterial], [2.5, 2.0]);
  loadStationPbrSet('metal', [
    ['map', 'station-metal-albedo-1k.jpg', THREE.SRGBColorSpace],
    ['normalMap', 'station-metal-normal-1k.jpg', THREE.NoColorSpace],
    ['roughnessMap', 'station-metal-roughness-1k.jpg', THREE.NoColorSpace]
  ], [darkSteel, stationTrimMaterial, stationDoorMaterial, stationRoofMaterial, stationFuelMaterial], [2.2, 1.7]);

  function addStationModule(spec) {
    const groundY = terrainHeightAt(spec.x, spec.z);
    const module = new THREE.Group();
    module.name = spec.name;
    module.position.set(spec.x, groundY, spec.z);
    module.userData.facilityType = spec.type;
    root.add(module);

    const width = spec.width;
    const depth = spec.depth;
    const height = spec.height;
    addRoundedBox(module, 0, 0.17, 0, width + 0.42, 0.34, depth + 0.42, wetConcrete, false, 0.045);
    addRoundedBox(module, 0, height * 0.5 + 0.34, 0, width, height, depth, stationWallMaterial, false, 0.075);
    const roof = addRoundedBox(module, 0, height + 0.49, 0, width + 0.62, 0.22, depth + 0.62, stationRoofMaterial, false, 0.045);
    roof.rotation.z = spec.roofTilt || 0;

    // Raised roof edges and a small exhaust/vent give the low utility buildings
    // distinct industrial silhouettes rather than repeating the same house box.
    addBox(module, 0, height + 0.64, -depth * 0.5 - 0.18, width + 0.45, 0.12, 0.14, stationTrimMaterial);
    addBox(module, 0, height + 0.64, depth * 0.5 + 0.18, width + 0.45, 0.12, 0.14, stationTrimMaterial);
    const ventX = spec.ventSide === 'left' ? -width * 0.34 : width * 0.34;
    addBox(module, ventX, height + 0.77, 0, 1.05, 0.3, 0.9, stationDoorMaterial);
    addBox(module, ventX, height + 0.94, 0, 1.12, 0.055, 0.96, stationTrimMaterial);

    const frontZ = depth * 0.5 + 0.085;
    const doorWidth = spec.doorWidth || 1.15;
    const doorOffset = spec.doorOffset || 0;
    const doorHeight = spec.doorHeight || 2.12;
    addBox(module, doorOffset, 0.34 + doorHeight * 0.5, frontZ, doorWidth, doorHeight, 0.13, stationDoorMaterial);
    addBox(module, doorOffset, 0.34 + doorHeight + 0.1, frontZ + 0.025, doorWidth + 0.22, 0.12, 0.2, stationTrimMaterial);
    addBox(module, doorOffset + doorWidth * 0.37, 1.36, frontZ + 0.11, 0.055, 0.25, 0.055, stationWarningMaterial);

    for (const offset of (spec.windowOffsets || [])) {
      addBox(module, offset, 2.05, frontZ + 0.015, 1.08, 0.72, 0.075, glass);
      addBox(module, offset, 2.05, frontZ + 0.065, 0.055, 0.78, 0.045, stationTrimMaterial);
      addBox(module, offset, 1.68, frontZ + 0.065, 1.16, 0.055, 0.045, stationTrimMaterial);
      addBox(module, offset, 2.42, frontZ + 0.065, 1.16, 0.055, 0.045, stationTrimMaterial);
    }

    if (spec.rollUpShutter) {
      const slatGeometry = new THREE.BoxGeometry(doorWidth - 0.12, 0.028, 0.025);
      const shutterSlats = new THREE.InstancedMesh(slatGeometry, stationTrimMaterial, 9);
      shutterSlats.name = spec.name + '_ROLL_UP_SHUTTER_SLATS';
      const shutterDummy = new THREE.Object3D();
      for (let i = 0; i < 9; i++) {
        shutterDummy.position.set(doorOffset, 0.42 + i * 0.205, frontZ + 0.11);
        shutterDummy.rotation.set(0, 0, 0);
        shutterDummy.scale.set(1, 1, 1);
        shutterDummy.updateMatrix();
        shutterSlats.setMatrixAt(i, shutterDummy.matrix);
      }
      shutterSlats.instanceMatrix.needsUpdate = true;
      module.add(shutterSlats);
    }

    // Exterior conduit and service box: visual-only detail, with no extra lights.
    addBox(module, -width * 0.5 - 0.09, 1.25, -depth * 0.25, 0.09, 1.9, 0.09, stationTrimMaterial);
    addBox(module, -width * 0.5 - 0.3, 1.18, -depth * 0.25, 0.42, 0.62, 0.5, stationDoorMaterial);

    colliders.push({
      x: spec.x,
      y: groundY + 0.34 + height * 0.5,
      z: spec.z,
      hx: width * 0.5 + 0.45,
      hy: height * 0.5 + 0.34,
      hz: depth * 0.5 + 0.45
    });
    stationStructureNames.push(spec.name);
    return module;
  }

  requestEnvironmentModel('warehouse-v2-lod2.glb', source => {
    const generatorHall = source.clone(true);
    placeEnvironmentModel(source, {
      x: -15.5, z: 4.25, scale: 0.19, yaw: 0,
      groundY: terrainHeightAt(-15.5, 4.25), castShadow: true
    });
    placeEnvironmentModel(generatorHall, {
      x: 9, z: -6, scale: 0.19, yaw: 0,
      groundY: terrainHeightAt(9, -6), castShadow: true
    });
    colliders.push({ x: -15.5, y: 1.25, z: 4.25, hx: 4.25, hy: 1.25, hz: 3.1 });
    stationStructureNames.push('MOUNTAIN_RELAY_MAINTENANCE_WORKSHOP');
    environmentAssetState.workshopLoaded = true;
    environmentAssetState.generatorHallLoaded = true;
  });
  addStationModule({
    name: 'MOUNTAIN_RELAY_CREW_SUPPORT_BLOCK',
    type: 'crew duty and rest support',
    x: 1.35, z: -22.05, width: 6.9, depth: 4.45, height: 2.85,
    doorWidth: 1.25, windowOffsets: [-2.15, 2.15], roofTilt: -0.018
  });
  addStationModule({
    name: 'MOUNTAIN_RELAY_SECURE_EQUIPMENT_STORE',
    type: 'secure radio and spares store',
    x: 16.0, z: -6.75, width: 4.65, depth: 4.1, height: 2.7,
    doorWidth: 1.55, windowOffsets: [], roofTilt: 0.018, ventSide: 'left'
  });
  addStationModule({
    name: 'MOUNTAIN_RELAY_GATEHOUSE',
    type: 'perimeter access control',
    x: 14.0, z: 6.35, width: 4.55, depth: 3.55, height: 2.6,
    doorWidth: 0.95, windowOffsets: [-1.25, 1.25], roofTilt: 0.012
  });
  stationStats.gatehouseCount = 1;

  // Open-sided motor-pool/service canopy. Its columns sit outside the central
  // foot route; the bay itself remains traversable for future vehicle gameplay.
  const vehicleBayX = 14.0;
  const vehicleBayZ = -17.35;
  const vehicleBayY = terrainHeightAt(vehicleBayX, vehicleBayZ);
  const vehicleBay = new THREE.Group();
  vehicleBay.name = 'MOUNTAIN_RELAY_MOTOR_POOL_CANOPY';
  vehicleBay.position.set(vehicleBayX, vehicleBayY, vehicleBayZ);
  vehicleBay.userData.facilityType = 'covered vehicle service bay';
  root.add(vehicleBay);
  addBox(vehicleBay, 0, 0.12, 0, 9.25, 0.24, 7.1, wetConcrete);
  for (const x of [-4.15, 4.15]) {
    for (const z of [-3.05, 3.05]) {
      addBox(vehicleBay, x, 1.85, z, 0.24, 3.7, 0.24, stationTrimMaterial);
      addBox(vehicleBay, x, 3.55, z, 0.42, 0.16, 0.42, stationWarningMaterial);
    }
  }
  addBox(vehicleBay, 0, 3.58, -3.05, 8.7, 0.24, 0.2, stationTrimMaterial);
  addBox(vehicleBay, 0, 3.58, 3.05, 8.7, 0.24, 0.2, stationTrimMaterial);
  addBox(vehicleBay, 0, 3.9, 0, 9.55, 0.24, 7.45, stationRoofMaterial);
  const canopyRibCount = 15;
  const canopyRibs = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.055, 0.045, 7.25), stationTrimMaterial, canopyRibCount
  );
  canopyRibs.name = 'MOTOR_POOL_CORRUGATED_ROOF_RIBS';
  const canopyDummy = new THREE.Object3D();
  for (let i = 0; i < canopyRibCount; i++) {
    canopyDummy.position.set(-4.45 + i * (8.9 / (canopyRibCount - 1)), 4.035, 0);
    canopyDummy.rotation.set(0, 0, 0);
    canopyDummy.scale.set(1, 1, 1);
    canopyDummy.updateMatrix();
    canopyRibs.setMatrixAt(i, canopyDummy.matrix);
  }
  canopyRibs.instanceMatrix.needsUpdate = true;
  vehicleBay.add(canopyRibs);
  for (const x of [-3.2, 3.2]) {
    addBox(vehicleBay, x, 0.2, 3.35, 0.38, 0.4, 0.28, stationWarningMaterial);
  }
  stationStructureNames.push('MOUNTAIN_RELAY_MOTOR_POOL_CANOPY');
  stationStats.vehicleShelterCount = 1;

  // A surfaced service lane ties the gate to the relay yard. Its vertices follow
  // the existing terrain height field so it will not float above the valley.
  const roadTexture = groundTexture.clone();
  roadTexture.wrapS = roadTexture.wrapT = THREE.RepeatWrapping;
  roadTexture.repeat.set(1.8, 7.2);
  roadTexture.needsUpdate = true;
  const roadNormal = groundRelief.normalMap.clone();
  roadNormal.repeat.set(1.8, 7.2);
  roadNormal.needsUpdate = true;
  const roadRoughness = groundRelief.roughnessMap.clone();
  roadRoughness.repeat.set(1.8, 7.2);
  roadRoughness.needsUpdate = true;
  const serviceRoadMaterial = new THREE.MeshStandardMaterial({
    color: 0xaab1a8, map: roadTexture, normalMap: roadNormal,
    roughnessMap: roadRoughness, roughness: 0.94, metalness: 0.015,
    side: THREE.DoubleSide
  });

  loadStationPbrSet('asphalt', [
    ['map', 'station-asphalt-albedo-1k.jpg', THREE.SRGBColorSpace],
    ['normalMap', 'station-asphalt-normal-1k.jpg', THREE.NoColorSpace],
    ['roughnessMap', 'station-asphalt-roughness-1k.jpg', THREE.NoColorSpace]
  ], [serviceRoadMaterial], [1.35, 7.0]);
  const serviceRoadGeometry = new THREE.PlaneGeometry(6.25, 30, 2, 40);
  serviceRoadGeometry.rotateX(-Math.PI / 2);
  const roadPositions = serviceRoadGeometry.attributes.position;
  for (let i = 0; i < roadPositions.count; i++) {
    const worldX = 0.35 + roadPositions.getX(i);
    const worldZ = 4.0 + roadPositions.getZ(i);
    roadPositions.setY(i, terrainHeightAt(worldX, worldZ) + 0.028);
  }
  serviceRoadGeometry.computeVertexNormals();
  const serviceRoad = new THREE.Mesh(serviceRoadGeometry, serviceRoadMaterial);
  serviceRoad.name = 'RELAY_STATION_CONFORMING_SERVICE_ROAD';
  serviceRoad.receiveShadow = true;
  serviceRoad.castShadow = false;
  root.add(serviceRoad);
  stationStats.serviceRoadCount = 1;

  // Bunded diesel storage: two horizontal steel tanks, service saddles and
  // fill hardware make the backup-power infrastructure visually explicit.
  const fuelY = terrainHeightAt(15.55, -12.0);
  addBox(root, 15.55, fuelY + 0.2, -12.0, 5.5, 0.4, 4.45, wetConcrete);
  for (const z of [-12.88, -11.12]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 3.45, 20, 1), stationFuelMaterial);
    tank.name = 'RELAY_DIESEL_STORAGE_TANK';
    tank.rotation.z = Math.PI / 2;
    tank.position.set(15.55, fuelY + 1.18, z);
    tank.castShadow = true;
    tank.receiveShadow = true;
    root.add(tank);
    for (const x of [14.55, 16.55]) {
      addBox(root, x, fuelY + 0.62, z, 0.24, 0.62, 1.42, stationTrimMaterial);
    }
    addCylinder(root, 15.55, fuelY + 1.94, z, 0.14, 0.12, stationTrimMaterial, 12);
    stationStats.fuelTankCount++;
  }
  // Low containment curb and a yellow hazard rail separate the tanks from traffic.
  addBox(root, 12.75, fuelY + 0.35, -12.0, 0.18, 0.7, 4.65, stationWarningMaterial);
  addBox(root, 18.35, fuelY + 0.35, -12.0, 0.18, 0.7, 4.65, stationWarningMaterial);
  addBox(root, 15.55, fuelY + 0.35, -14.23, 5.78, 0.7, 0.18, stationWarningMaterial);

  // Elevated water cistern and ladder serve the isolated station crew.
  const cisternX = 7.35;
  const cisternZ = -22.15;
  const cisternY = terrainHeightAt(cisternX, cisternZ);
  for (const x of [-0.78, 0.78]) {
    for (const z of [-0.78, 0.78]) {
      addBox(root, cisternX + x, cisternY + 1.1, cisternZ + z, 0.14, 2.2, 0.14, stationTrimMaterial);
    }
  }
  addCylinder(root, cisternX, cisternY + 2.75, cisternZ, 1.18, 2.5, stationFuelMaterial, 20);
  addCylinder(root, cisternX, cisternY + 4.04, cisternZ, 1.22, 0.12, stationTrimMaterial, 20);
  addCylinder(root, cisternX, cisternY + 1.47, cisternZ, 0.18, 0.25, stationDoorMaterial, 12);
  const ladderSideZ = cisternZ + 1.24;
  for (const x of [cisternX - 0.38, cisternX + 0.38]) {
    addCylinder(root, x, cisternY + 2.65, ladderSideZ, 0.035, 2.45, stationTrimMaterial, 8);
  }
  for (let rung = 0; rung < 9; rung++) {
    addCylinder(root, cisternX, cisternY + 1.58 + rung * 0.26, ladderSideZ, 0.025, 0.78, stationTrimMaterial, 8);
  }
  stationStats.waterTankCount = 1;

  requestEnvironmentModel('substation-v2-lod2.glb', model => {
    placeEnvironmentModel(model, {
      x: 15.55, z: -1.15, scale: 0.235, yaw: Math.PI / 2,
      groundY: terrainHeightAt(15.55, -1.15), castShadow: true
    });
    environmentAssetState.substationLoaded = true;
  });

  // A framed, legible station sign and open vehicle gate establish the place.
  addBox(root, -4.35, 2.0, 10.0, 0.38, 4.0, 0.48, stationTrimMaterial);
  addBox(root, 4.35, 2.0, 10.0, 0.38, 4.0, 0.48, stationTrimMaterial);
  addBox(root, 0, 3.95, 10.0, 8.98, 0.34, 0.5, stationTrimMaterial);
  addBox(root, 0, 3.46, 10.27, 7.75, 1.05, 0.16, stationDoorMaterial);
  const stationSignCanvas = document.createElement('canvas');
  stationSignCanvas.width = 1024;
  stationSignCanvas.height = 256;
  const stationSignContext = stationSignCanvas.getContext('2d');
  stationSignContext.fillStyle = '#23302e';
  stationSignContext.fillRect(0, 0, 1024, 256);
  stationSignContext.strokeStyle = '#b8a36e';
  stationSignContext.lineWidth = 9;
  stationSignContext.strokeRect(12, 12, 1000, 232);
  stationSignContext.fillStyle = '#e2dfd1';
  stationSignContext.font = 'bold 58px Arial, sans-serif';
  stationSignContext.fillText('HIGH ALTITUDE SIGNAL STATION', 42, 105);
  stationSignContext.fillStyle = '#d3b978';
  stationSignContext.font = 'bold 31px Arial, sans-serif';
  stationSignContext.fillText('RESTRICTED ACCESS  //  COMMS • POWER • RELAY', 44, 174);
  const stationSignTexture = new THREE.CanvasTexture(stationSignCanvas);
  stationSignTexture.colorSpace = THREE.SRGBColorSpace;
  stationSignTexture.anisotropy = 4;
  const stationSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.45, 0.88),
    new THREE.MeshBasicMaterial({ map: stationSignTexture, side: THREE.DoubleSide })
  );
  stationSign.name = 'RELAY_STATION_RESTRICTED_ACCESS_SIGN';
  stationSign.position.set(0, 3.46, 10.365);
  root.add(stationSign);
  for (const x of [-3.55, 3.55]) {
    addCylinder(root, x, 0.9, 9.35, 0.16, 1.8, stationDoorMaterial, 12);
    addCylinder(root, x, 1.62, 9.35, 0.17, 0.12, stationWarningMaterial, 12);
  }

  const roadEdgeMaterial = new THREE.MeshStandardMaterial({ color: 0x9d9b83, roughness: 0.88, metalness: 0.02 });
  for (const x of [-2.96, 3.66]) {
    const edgeGeo = new THREE.PlaneGeometry(0.09, 29, 1, 32);
    edgeGeo.rotateX(-Math.PI / 2);
    const edgePositions = edgeGeo.attributes.position;
    for (let i = 0; i < edgePositions.count; i++) {
      const worldX = x + edgePositions.getX(i);
      const worldZ = 4.0 + edgePositions.getZ(i);
      edgePositions.setY(i, terrainHeightAt(worldX, worldZ) + 0.038);
    }
    edgeGeo.computeVertexNormals();
    const edgeMesh = new THREE.Mesh(edgeGeo, roadEdgeMaterial);
    edgeMesh.name = 'RELAY_SERVICE_ROAD_EDGE_MARKING';
    root.add(edgeMesh);
  }

  requestEnvironmentModel('military-guard-tower-v1-lod2.glb', model => {
    placeEnvironmentModel(model, {
      x: -18.5, z: -20.0, scale: 0.76, yaw: Math.PI / 2,
      groundY: terrainHeightAt(-18.5, -20.0), castShadow: true
    });
    environmentAssetState.guardTowerLoaded = true;
  });

  // Fence posts and rails define the compound perimeter.
  for (const z of [-25, -20, -15, -10, -5, 0, 5, 10]) {
    for (const x of [-22, 20]) {
      addBox(root, x, 1.05, z, 0.13, 2.1, 0.13, darkSteel);
    }
  }
  for (const x of [-22, -17, -12, -7, -2, 3, 8, 13, 18]) {
    addBox(root, x, 1.55, -25, 0.13, 0.13, 0.13, steel);
  }
  for (const z of [-25, -20, -15, -10, -5, 0, 5, 10]) {
    addBox(root, -22, 1.15, z, 0.13, 0.13, 0.13, steel);
    addBox(root, 20, 1.15, z, 0.13, 0.13, 0.13, steel);
  }

  // Continuous welded-wire infill closes the gaps between the perimeter posts.
  // The southern run deliberately leaves the marked 8.7 m vehicle entrance open.
  const fenceRuns = [
    { axis: 'z', fixed: -22, start: -25, end: 10 },
    { axis: 'z', fixed: 20, start: -25, end: 10 },
    { axis: 'x', fixed: -25, start: -22, end: 20 },
    { axis: 'x', fixed: 10, start: -22, end: -4.75 },
    { axis: 'x', fixed: 10, start: 4.75, end: 20 }
  ];
  const fenceVerticalPositions = [];
  const fenceRailSpecs = [];
  for (const run of fenceRuns) {
    const length = run.end - run.start;
    for (let p = run.start + 0.38; p < run.end - 0.2; p += 0.68) {
      fenceVerticalPositions.push(run.axis === 'x'
        ? [p, 1.05, run.fixed]
        : [run.fixed, 1.05, p]);
    }
    fenceRailSpecs.push({ run, y: 0.28 }, { run, y: 1.05 }, { run, y: 1.84 });
  }
  const fenceWireGeometry = new THREE.BoxGeometry(0.026, 1.78, 0.026);
  const fenceWires = new THREE.InstancedMesh(fenceWireGeometry, stationDoorMaterial, fenceVerticalPositions.length);
  fenceWires.name = 'RELAY_STATION_WELDED_SECURITY_FENCE';
  const fenceDummy = new THREE.Object3D();
  for (let i = 0; i < fenceVerticalPositions.length; i++) {
    const [x, y, z] = fenceVerticalPositions[i];
    fenceDummy.position.set(x, y, z);
    fenceDummy.rotation.set(0, 0, 0);
    fenceDummy.scale.set(1, 1, 1);
    fenceDummy.updateMatrix();
    fenceWires.setMatrixAt(i, fenceDummy.matrix);
  }
  fenceWires.instanceMatrix.needsUpdate = true;
  root.add(fenceWires);
  const fenceRailGeometry = new THREE.BoxGeometry(1, 0.04, 0.04);
  const fenceRails = new THREE.InstancedMesh(fenceRailGeometry, stationTrimMaterial, fenceRailSpecs.length);
  fenceRails.name = 'RELAY_STATION_FENCE_RAILS';
  for (let i = 0; i < fenceRailSpecs.length; i++) {
    const { run, y } = fenceRailSpecs[i];
    const length = run.end - run.start;
    fenceDummy.position.set(
      run.axis === 'x' ? (run.start + run.end) * 0.5 : run.fixed,
      y,
      run.axis === 'z' ? (run.start + run.end) * 0.5 : run.fixed
    );
    fenceDummy.rotation.set(0, run.axis === 'z' ? Math.PI / 2 : 0, 0);
    fenceDummy.scale.set(length, 1, 1);
    fenceDummy.updateMatrix();
    fenceRails.setMatrixAt(i, fenceDummy.matrix);
  }
  fenceRails.instanceMatrix.needsUpdate = true;
  root.add(fenceRails);
  stationStats.fenceVerticalCount = fenceVerticalPositions.length;

  // Low-profile water collects in shallow depressions. One instanced draw keeps
  // the eight reflective patches inexpensive on mobile GPUs.
  const waterRelief = makeSurfaceRelief('water');
  waterRelief.normalMap.repeat.set(2.6, 1.8);
  waterRelief.roughnessMap.repeat.set(2.6, 1.8);
  const puddleMaterial = new THREE.MeshPhysicalMaterial({
    // Keep storm-water reflections dark and restrained instead of letting the
    // bright overcast HDRI turn the puddles into pale, flat-looking patches.
    color: 0x33474d, metalness: 0, roughness: 0.24,
    normalMap: waterRelief.normalMap,
    roughnessMap: waterRelief.roughnessMap,
    normalScale: new THREE.Vector2(0.36, 0.36),
    clearcoat: 0.84, clearcoatRoughness: 0.18,
    envMapIntensity: 0.48,
    transparent: false, opacity: 1, depthWrite: true
  });
  const puddleSpecs = [
    [-12, 8, 4.6, 2.3], [3, 18, 5.2, 2.0], [15, 8, 3.5, 1.8],
    [-6, -4, 3.4, 1.4], [11, -17, 4.2, 1.7], [-25, -8, 2.2, 1.0],
    [25, 8, 2.6, 1.1], [0, 30, 3.2, 1.2]
  ];
  const puddleShape = new THREE.Shape();
  for (let i = 0; i <= 48; i++) {
    const angle = (i / 48) * Math.PI * 2;
    const radius = 1 + Math.sin(angle * 3 + 0.6) * 0.105
      + Math.sin(angle * 5 - 1.2) * 0.065 + Math.cos(angle * 9 + 0.3) * 0.035;
    const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
    if (i === 0) puddleShape.moveTo(x, y);
    else puddleShape.lineTo(x, y);
  }
  puddleShape.closePath();
  const puddleGeometry = new THREE.ShapeGeometry(puddleShape, 48);
  const puddles = new THREE.InstancedMesh(puddleGeometry, puddleMaterial, puddleSpecs.length);
  puddles.name = 'VALLEY_WATER_PUDDLES_INSTANCED';
  puddles.castShadow = false;
  puddles.receiveShadow = true;
  const puddleTint = new THREE.Color();
  const puddlePalette = [0x263b42, 0x30464c, 0x20363d, 0x364c50];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const [x, z, sx, sz] = puddleSpecs[i];
    scatterDummy.position.set(x, terrainHeightAt(x, z) + 0.009, z);
    scatterDummy.rotation.set(-Math.PI / 2, 0, 0);
    scatterDummy.scale.set(sx, sz, 1);
    scatterDummy.updateMatrix();
    puddles.setMatrixAt(i, scatterDummy.matrix);
    puddles.setColorAt(i, puddleTint.setHex(puddlePalette[i % puddlePalette.length]));
  }
  puddles.instanceMatrix.needsUpdate = true;
  if (puddles.instanceColor) puddles.instanceColor.needsUpdate = true;
  root.add(puddles);

  // Expanding rain-hit rings use a tiny fixed mesh budget rather than a costly
  // full splash particle simulation.
  const puddleRippleSpecs = puddleSpecs.slice(0, 6);
  const puddleRipples = puddleRippleSpecs.map(([x, z], index) => {
    const rippleMaterial = new THREE.MeshBasicMaterial({
      color: index % 2 ? 0xb8d3d3 : 0xe1e8e2,
      transparent: true, opacity: 0.22, depthWrite: false,
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.19, 28), rippleMaterial);
    mesh.name = 'RAIN_PUDDLE_RIPPLE_' + index;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, terrainHeightAt(x, z) + 0.018, z);
    mesh.scale.setScalar(0.8 + index * 0.17);
    mesh.renderOrder = 2;
    root.add(mesh);
    return { mesh, material: rippleMaterial, age: (index / 6) * 1.7, duration: 1.7 };
  });

  // Floodlights create pools of light through the rain.
  for (const [x, z, color] of [[-11, -12, 0xd5c28e], [14, -7, 0x8caeaf], [-20, -24, 0x8acbd3]]) {
    const pole = addCylinder(root, x, 4.4, z, 0.12, 8.8, darkSteel, 8);
    const arm = addBox(root, x + 0.7, 8.7, z, 1.55, 0.12, 0.12, steel);
    const lamp = new THREE.PointLight(color, 2.55, 31, 2);
    lamp.position.set(x + 1.2, 8.45, z);
    root.add(lamp);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.32), new THREE.MeshBasicMaterial({ color }));
    bulb.position.copy(lamp.position);
    root.add(bulb);
    pole.userData.lamp = lamp;
    arm.userData.lightFixture = true;
  }

  // Procedural rain streaks: updated in-place to keep per-frame allocations low.
  const rainCount = 520;
  const rainPositions = new Float32Array(rainCount * 6);
  const rainData = [];
  for (let i = 0; i < rainCount; i++) {
    const drop = { x: (Math.random() - 0.5) * 82, y: Math.random() * 23 + 1, z: (Math.random() - 0.5) * 82 };
    rainData.push(drop);
    const o = i * 6;
    rainPositions[o] = drop.x; rainPositions[o + 1] = drop.y; rainPositions[o + 2] = drop.z;
    rainPositions[o + 3] = drop.x - 0.12; rainPositions[o + 4] = drop.y + 0.72; rainPositions[o + 5] = drop.z - 0.035;
  }
  const rainGeometry = new THREE.BufferGeometry();
  rainGeometry.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rain = new THREE.LineSegments(rainGeometry, new THREE.LineBasicMaterial({
    color: 0xa9c5ca, transparent: true, opacity: 0.34, depthWrite: false
  }));
  root.add(rain);

  const mistPositions = new Float32Array(150 * 3);
  for (let i = 0; i < 150; i++) {
    mistPositions[i * 3] = (Math.random() - 0.5) * 70;
    mistPositions[i * 3 + 1] = 0.4 + Math.random() * 5.5;
    mistPositions[i * 3 + 2] = (Math.random() - 0.5) * 70;
  }
  const mistGeometry = new THREE.BufferGeometry();
  mistGeometry.setAttribute('position', new THREE.BufferAttribute(mistPositions, 3));
  root.add(new THREE.Points(mistGeometry, new THREE.PointsMaterial({
    color: 0x94b0b4, size: 0.32, transparent: true, opacity: 0.17, depthWrite: false
  })));

  // Rounded utility helicopter with a glazed cockpit, engine cowling, tapered tail and working rotors.
  const helicopterLanding = new THREE.Vector3(5.5, 1.2, 12.5);
  const helicopter = new THREE.Group();
  helicopter.name = 'IRON_VEIL_INSERTION_HELICOPTER';
  root.add(helicopter);
  const heliBody = material(0x8d9a96, 0.68, 0.32, { map: metalTexture });
  const heliTrim = material(0xb8c1ba, 0.48, 0.56, { map: metalTexture });
  const heliDark = material(0x202b2d, 0.72, 0.3);
  const heliGlass = new THREE.MeshStandardMaterial({
    color: 0x6b929a, emissive: 0x15282c, roughness: 0.16, metalness: 0.46,
    transparent: true, opacity: 0.86
  });
  const fuselage = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), heliBody);
  fuselage.scale.set(1.18, 0.76, 1.78);
  fuselage.position.set(0, -0.06, 0.18);
  helicopter.add(fuselage);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), heliDark);
  belly.scale.set(0.91, 0.2, 1.18);
  belly.position.set(0, -0.55, 0.26);
  helicopter.add(belly);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.82, 22, 16), heliBody);
  nose.position.set(0, -0.02, -1.35);
  nose.scale.set(1.03, 0.76, 0.94);
  helicopter.add(nose);
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.82, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    heliGlass
  );
  canopy.position.set(0, 0.17, -1.2);
  canopy.scale.set(1.15, 0.88, 0.88);
  helicopter.add(canopy);

  // Side cabin glazing and sliding-door rails make the aircraft read as a transport helicopter.
  for (const side of [-1, 1]) {
    for (const z of [-0.25, 0.62]) {
      const windowPane = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), heliGlass);
      windowPane.scale.set(0.055, 0.27, 0.38);
      windowPane.position.set(side * 1.07, 0.12, z);
      helicopter.add(windowPane);
    }
    addBox(helicopter, side * 1.14, -0.3, 0.24, 0.045, 0.035, 1.42, heliTrim);
    addBox(helicopter, side * 1.13, 0.34, 0.2, 0.04, 0.045, 1.52, heliTrim);
    addBox(helicopter, side * 1.14, 0.02, -0.58, 0.045, 0.48, 0.045, heliDark);
    addBox(helicopter, side * 1.14, 0.02, 0.98, 0.045, 0.48, 0.045, heliDark);
  }

  const engineHousing = new THREE.Mesh(new THREE.SphereGeometry(0.72, 18, 12), heliBody);
  engineHousing.scale.set(0.9, 0.45, 0.84);
  engineHousing.position.set(0, 0.61, 0.4);
  helicopter.add(engineHousing);
  for (const side of [-1, 1]) {
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.13, 0.46, 10), heliDark);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(side * 0.48, 0.76, 0.95);
    helicopter.add(exhaust);
  }

  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.23, 4.0, 12), heliBody);
  tail.rotation.x = Math.PI / 2;
  tail.position.set(0, 0.23, 3.02);
  helicopter.add(tail);
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.92, 0.78), heliBody);
  tailFin.position.set(0, 0.65, 4.5);
  tailFin.rotation.x = -0.12;
  helicopter.add(tailFin);
  const tailPlane = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.1, 0.54), heliTrim);
  tailPlane.position.set(0, 0.32, 4.12);
  helicopter.add(tailPlane);

  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.15, 0.37, 4.62);
  helicopter.add(tailRotor);
  for (let i = 0; i < 2; i++) {
    const blade = addBox(tailRotor, 0, 0, 0, 0.085, 1.12, 0.1, heliTrim);
    blade.rotation.z = i * Math.PI / 2;
  }

  // Landing skids and cross braces.
  for (const x of [-0.95, 0.95]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.65, 10), heliDark);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(x, -0.91, 0.22);
    helicopter.add(skid);
    for (const z of [-0.85, 1.18]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.92, 8), heliTrim);
      strut.position.set(x, -0.48, z);
      helicopter.add(strut);
    }
  }
  addCylinder(helicopter, 0, 0.97, 0.2, 0.12, 0.62, heliTrim, 10);
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 1.3, 0.2);
  helicopter.add(mainRotor);
  const rotorBlur = new THREE.Mesh(
    new THREE.CircleGeometry(2.9, 40),
    new THREE.MeshBasicMaterial({ color: 0x344143, transparent: true, opacity: 0.055, depthWrite: false, side: THREE.DoubleSide })
  );
  rotorBlur.rotation.x = -Math.PI / 2;
  rotorBlur.position.y = 0.025;
  mainRotor.add(rotorBlur);
  for (let i = 0; i < 4; i++) {
    const blade = addBox(mainRotor, 0, 0, 0, 0.17, 0.055, 5.8, heliTrim);
    blade.rotation.y = i * Math.PI / 2;
  }
  const navRed = new THREE.PointLight(0xff5147, 1.1, 8);
  navRed.position.set(-1.3, 0.2, 0.3);
  helicopter.add(navRed);
  const navGreen = new THREE.PointLight(0x60dfb3, 1.1, 8);
  navGreen.position.set(1.3, 0.2, 0.3);
  helicopter.add(navGreen);
  const searchLight = new THREE.SpotLight(0xe2eadc, 2.4, 30, Math.PI / 6, 0.42, 1.25);
  searchLight.position.set(0, -0.28, -1.5);
  searchLight.target.position.set(0, -7, -7);
  helicopter.add(searchLight, searchLight.target);
  helicopter.visible = false;

  // Squad operator models use simple articulated pivots and readable silhouettes.
  const squadActors = [];
  const visualReviewPortraitVisibility = new Map();
  let visualReviewPortraitActor = null;
  const nameTexture = (name, color) => {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(5,13,18,.82)'; ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = color; ctx.font = 'bold 25px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(name, 128, 42);
    const texture = new THREE.CanvasTexture(canvas);
    return new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
  };

  const squadModelLoader = configureModelLoader(new GLTFLoader());
  squadModelLoader.setCrossOrigin('anonymous');
  const squadModelSpecs = {
    ROOK: {
      localUrl: new URL('./assets/characters/military-male-01.glb', import.meta.url).href,
      remoteUrl: 'https://models.codelove.in/models/military-male-01.glb',
      animations: {
        idle: new URL('./assets/characters/animations/m_idle_neutral_01.glb', import.meta.url).href,
        walk: new URL('./assets/characters/animations/m_walk_neutral_01.glb', import.meta.url).href,
        run: new URL('./assets/characters/animations/m_run_neutral_01.glb', import.meta.url).href
      },
      // Trial the higher-detail 80-bone soldier with the publisher's matching
      // Biped motion clips while preserving the established gameplay scale.
      targetHeight: 1.38,
      yawOffset: Math.PI
    },
    ELENA: {
      localUrl: new URL('./assets/characters/combat-medic.glb', import.meta.url).href,
      remoteUrl: 'https://vinish-models.pages.dev/soldiers/combat-medic.glb',
      targetHeight: 1.34,
      yawOffset: Math.PI
    }
  };

  function findRigBone(model, part, side = '') {
    const aliases = {
      hips: ['hips', 'pelvis'], spine: ['spine'], chest: ['chest', 'spine2', 'spine1'],
      head: ['head'], upperArm: ['upperarm', 'uparm'], lowerArm: ['lowerarm', 'forearm'],
      hand: ['hand', 'wrist'], upperLeg: ['upperleg', 'thigh'], lowerLeg: ['lowerleg', 'calf', 'shin']
    };
    const matches = [];
    model.traverse(node => {
      if (!node.isBone) return;
      const name = String(node.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!(aliases[part] || []).some(alias => name.includes(alias))) return;
      // Support Mixamo-style LeftHand names and Biped names such as
      // Bip001LHand / Bip001RUpperArm in addition to the source rig's *_L suffixes.
      const leftSide = /left/.test(name)
        || /(?:^|bip[0-9]*)l(?=upperarm|forearm|hand|thigh|calf|foot)/.test(name)
        || /l$/.test(name);
      const rightSide = /right/.test(name)
        || /(?:^|bip[0-9]*)r(?=upperarm|forearm|hand|thigh|calf|foot)/.test(name)
        || /r$/.test(name);
      if (side === 'left' && !leftSide) return;
      if (side === 'right' && !rightSide) return;
      matches.push(node);
    });
    return matches[0] || null;
  }

  function captureRigBones(model) {
    const definitions = [
      ['hips', 'hips'], ['spine', 'spine'], ['chest', 'chest'], ['head', 'head'],
      ['upperArmL', 'upperArm', 'left'], ['upperArmR', 'upperArm', 'right'],
      ['lowerArmL', 'lowerArm', 'left'], ['lowerArmR', 'lowerArm', 'right'],
      ['handL', 'hand', 'left'], ['handR', 'hand', 'right'],
      ['upperLegL', 'upperLeg', 'left'], ['upperLegR', 'upperLeg', 'right'],
      ['lowerLegL', 'lowerLeg', 'left'], ['lowerLegR', 'lowerLeg', 'right']
    ];
    const bones = {};
    for (const [key, part, side] of definitions) {
      const bone = findRigBone(model, part, side || '');
      if (bone) bones[key] = { bone, bindPosition: bone.position.clone(), bindQuaternion: bone.quaternion.clone() };
    }
    return bones;
  }

  function createSquadRifle() {
    const group = new THREE.Group();
    const rifleMetal = material(0x65716d, 0.54, 0.55, { map: metalTexture, emissive: 0x080d0c });
    const riflePolymer = material(0x293332, 0.76, 0.2, { emissive: 0x050909 });
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.105, 0.43), rifleMetal);
    receiver.position.z = -0.1;
    group.add(receiver);
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.09, 0.34), riflePolymer);
    handguard.position.set(0, 0.012, -0.39);
    group.add(handguard);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.43, 10), rifleMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.018, -0.75);
    group.add(barrel);
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.12, 10), rifleMetal);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0.018, -0.98);
    group.add(muzzle);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.105, 0.27), riflePolymer);
    stock.position.set(0, 0.005, 0.27);
    group.add(stock);
    const magazine = new THREE.Mesh(new THREE.BoxGeometry(0.067, 0.19, 0.09), riflePolymer);
    magazine.position.set(0, -0.13, -0.12);
    magazine.rotation.x = -0.12;
    group.add(magazine);
    const pistolGrip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.17, 0.085), riflePolymer);
    pistolGrip.position.set(0, -0.13, 0.015);
    pistolGrip.rotation.x = -0.16;
    group.add(pistolGrip);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.025, 0.58), rifleMetal);
    topRail.position.set(0, 0.073, -0.32);
    group.add(topRail);
    const optic = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.17, 12), riflePolymer);
    optic.rotation.x = Math.PI / 2;
    optic.position.set(0, 0.14, -0.31);
    group.add(optic);
    const flash = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 8), new THREE.MeshBasicMaterial({ color: 0xffd18a }));
    flash.rotation.x = -Math.PI / 2;
    flash.position.set(0, 0.018, -1.08);
    flash.visible = false;
    group.add(flash);
    group.scale.setScalar(1.0);
    group.traverse(node => { if (node.isMesh) node.castShadow = true; });
    return { group, flash };
  }

  function setSquadAnimation(actor, state, fadeSeconds = 0.28) {
    if (!actor.mixer || actor.animationState === state) return;
    const aliases = {
      idle: [/idle/i, /relax/i, /stand/i, /t.?pose/i],
      walk: [/walk/i, /jog/i],
      run: [/run/i, /sprint/i],
      crouch: [/crouch/i, /sneak/i],
      hit: [/hit/i, /damage/i],
      death: [/death/i, /die/i]
    };
    const clips = actor.animationClips || [];
    const patterns = aliases[state] || aliases.idle;
    let clip = clips.find(entry => patterns.some(pattern => pattern.test(entry.name || '')));
    let runUsesWalkFallback = false;
    if (!clip && state === 'run') {
      clip = clips.find(entry => aliases.walk.some(pattern => pattern.test(entry.name || '')));
      runUsesWalkFallback = !!clip;
    }
    if (!clip) clip = clips.find(entry => aliases.idle.some(pattern => pattern.test(entry.name || '')));
    if (!clip) clip = clips[0];
    if (!clip) return;

    const next = actor.mixer.clipAction(clip);
    next.enabled = true;
    next.setEffectiveWeight(1);
    next.setEffectiveTimeScale(runUsesWalkFallback ? 1.16 : 1);
    if (actor.activeAction !== next) {
      next.reset().play();
      if (actor.activeAction) next.crossFadeFrom(actor.activeAction, fadeSeconds, true);
      actor.activeAction = next;
    }
    actor.animationState = state;
  }

  function disposeSquadObject(object) {
    object.traverse(node => {
      if (node.geometry) node.geometry.dispose();
      if (node.material) {
        const materials = Array.isArray(node.material) ? node.material : [node.material];
        materials.forEach(entry => {
          if (entry.map) entry.map.dispose();
          if (entry.normalMap) entry.normalMap.dispose();
          if (entry.roughnessMap) entry.roughnessMap.dispose();
          if (entry.metalnessMap) entry.metalnessMap.dispose();
          entry.dispose();
        });
      }
    });
  }

  const characterMaterialDiagnostics = [];
  const characterMaterialCache = new WeakMap();
  function tuneCharacterSurface(source, actorName) {
    if (!source || typeof source !== 'object') return source;
    if (characterMaterialCache.has(source)) return characterMaterialCache.get(source);
    const name = String(source.name || '').toLowerCase();
    // Male Soldier 01 uses sm002_body for the clothed torso/uniform and
    // sm002_head for exposed face/skin; classify the body as fabric, not skin.
    const uniformBody = actorName === 'ROOK' && name === 'sm002_body';
    const skinLike = !uniformBody && /skin|face|flesh|body|head/.test(name);
    const fabricLike = uniformBody || /camo|olive|coyote|cloth|fabric|uniform|shirt|trouser|pants|vest|webbing|backpack|strap|sleeve|armband|bag/.test(name);
    const gearLike = /leather|sole|helmet|glove|boot|canteen/.test(name);
    if (!skinLike && !fabricLike && !gearLike) {
      characterMaterialCache.set(source, source);
      return source;
    }
    // Some imported GLB materials omit optional colour fields. Three r160's
    // MeshPhysicalMaterial.copy calls Color.copy unconditionally, so normalize
    // these fields before converting the GLTFLoader material.
    if (!source.color) source.color = new THREE.Color(0xffffff);
    if (!source.emissive) source.emissive = new THREE.Color(0x000000);
    if (!source.sheenColor) source.sheenColor = new THREE.Color(0x000000);
    if (!source.attenuationColor) source.attenuationColor = new THREE.Color(0xffffff);
    if (!source.specularColor) source.specularColor = new THREE.Color(0xffffff);
    if (!source.normalScale) source.normalScale = new THREE.Vector2(1, 1);
    if (!source.clearcoatNormalScale) source.clearcoatNormalScale = new THREE.Vector2(1, 1);
    if (!source.iridescenceThicknessRange) source.iridescenceThicknessRange = [100, 400];
    const physical = new THREE.MeshPhysicalMaterial().copy(source);
    physical.name = source.name || (skinLike ? 'operator-skin' : 'operator-fabric');
    physical.metalness = 0;
    const category = skinLike ? 'skin' : fabricLike ? 'fabric' : 'gear';
    const detailMaps = skinLike ? characterSkinRelief : fabricLike ? characterFabricRelief : characterGearRelief;
    const detailNormalAdded = !physical.normalMap;
    const detailRoughnessAdded = !physical.roughnessMap;
    if (detailNormalAdded) {
      physical.normalMap = detailMaps.normalMap;
      physical.normalScale = new THREE.Vector2(
        skinLike ? 0.14 : fabricLike ? 0.18 : 0.22,
        skinLike ? 0.14 : fabricLike ? 0.18 : 0.22
      );
    }
    if (detailRoughnessAdded) physical.roughnessMap = detailMaps.roughnessMap;
    if (skinLike) {
      physical.roughness = Math.max(0.62, physical.roughness ?? 0.78);
      physical.sheen = 0.075;
      physical.sheenColor = new THREE.Color(0x987969);
      physical.sheenRoughness = 0.84;
    } else if (fabricLike) {
      physical.roughness = Math.max(0.76, physical.roughness ?? 0.86);
      physical.sheen = 0.2;
      physical.sheenColor = new THREE.Color(0x777d70);
      physical.sheenRoughness = 0.91;
      physical.clearcoat = 0;
    } else {
      physical.roughness = Math.max(0.58, physical.roughness ?? 0.72);
      physical.sheen = 0.045;
      physical.sheenRoughness = 0.88;
    }
    physical.envMapIntensity = Math.min(0.85, physical.envMapIntensity ?? 1);
    characterMaterialCache.set(source, physical);
    characterMaterialDiagnostics.push({
      actor: actorName, name: physical.name, category,
      roughness: Number(physical.roughness.toFixed(3)),
      metalness: Number(physical.metalness.toFixed(3)),
      sheen: Number(physical.sheen.toFixed(3)),
      hasColorMap: !!physical.map,
      hasNormalMap: !!physical.normalMap,
      hasRoughnessMap: !!physical.roughnessMap,
      detailNormalAdded,
      detailRoughnessAdded
    });
    return physical;
  }

  // The combat-medic GLB authors its small olive medical satchel and pale
  // bag stripe to the left hand, which makes it hang down beside Elena's knee
  // in the relaxed portrait pose. Keep that accessory mounted at her hip instead.
  // The source GLB splits each material into its own SkinnedMesh. The small
  // medical satchel is part of the Olive/Bag_Stripe primitives, but its vertices
  // are weighted to Hand_L; rebind only that accessory to Hips for a stable loadout.
  function refineElenaMedicalBag(model) {
    let adjustedVertices = 0;
    model.traverse(node => {
      if (!node.isSkinnedMesh || !node.geometry || !node.material) return;
      const geometry = node.geometry;
      const position = geometry.attributes.position;
      const skinIndex = geometry.attributes.skinIndex;
      const skinWeight = geometry.attributes.skinWeight;
      const bones = node.skeleton?.bones || [];
      const leftHandIndex = bones.findIndex(bone => /hand[_\\s]*l$/i.test(bone.name || ''));
      const hipsIndex = bones.findIndex(bone => /^hips$/i.test(bone.name || ''));
      if (!position || !skinIndex || !skinWeight || leftHandIndex < 0 || hipsIndex < 0) return;

      const materials = Array.isArray(node.material) ? node.material : [node.material];
      const relevantMaterialIndices = new Set();
      materials.forEach((entry, index) => {
        const name = String(entry?.name || '').toLowerCase();
        if (name === 'olive' || name === 'bag_stripe') relevantMaterialIndices.add(index);
      });
      if (!relevantMaterialIndices.size) return;

      const groups = Array.isArray(node.material) ? (geometry.groups || []).filter(group =>
        relevantMaterialIndices.has(group.materialIndex)) : [];
      const ranges = groups.length
        ? groups.map(group => ({ start: group.start, end: group.start + group.count }))
        : [{ start: 0, end: geometry.index?.count ?? position.count }];
      const visited = new Set();
      for (const range of ranges) {
        const end = Math.min(range.end, geometry.index?.count ?? position.count);
        for (let offset = range.start; offset < end; offset++) {
          const vertex = geometry.index ? geometry.index.getX(offset) : offset;
          if (visited.has(vertex)) continue;
          visited.add(vertex);
          const x = position.getX(vertex);
          const y = position.getY(vertex);
          const z = position.getZ(vertex);
          if (x < 0.45 || x > 0.67 || y < 0.60 || y > 0.87 || Math.abs(z) > 0.23) continue;
          if (skinIndex.getX(vertex) !== leftHandIndex || skinWeight.getX(vertex) < 0.95) continue;

          // Retire the source satchel geometry: it is a hand-carried block, not a
          // hip pouch. Collapse those vertices inside the pelvis and replace it
          // with a purpose-built kit parented to the Hips bone below.
          position.setXYZ(vertex, 0, 0.72, 0);
          skinIndex.setXYZW(vertex, hipsIndex, 0, 0, 0);
          skinWeight.setXYZW(vertex, 1, 0, 0, 0);
          adjustedVertices++;
        }
      }
      if (adjustedVertices > 0) {
        position.needsUpdate = true;
        skinIndex.needsUpdate = true;
        skinWeight.needsUpdate = true;
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
      }
    });
    return adjustedVertices;
  }

  function createElenaMedicalKit(actor) {
    const hipsBone = actor.bones?.hips?.bone;
    if (!hipsBone) return false;

    const kit = new THREE.Group();
    kit.name = 'ELENA_HIP_MEDICAL_KIT';

    const olive = new THREE.MeshStandardMaterial({
      color: 0x46533f, roughness: 0.9, metalness: 0.02
    });
    const darkOlive = new THREE.MeshStandardMaterial({
      color: 0x303c30, roughness: 0.88, metalness: 0.025
    });
    const webbing = new THREE.MeshStandardMaterial({
      color: 0x252d27, roughness: 0.93, metalness: 0.01
    });
    const red = new THREE.MeshStandardMaterial({
      color: 0x8f332d, roughness: 0.78, metalness: 0.015
    });
    const ivory = new THREE.MeshStandardMaterial({
      color: 0xe1ded0, roughness: 0.72, metalness: 0
    });

    // A compact field-dressing pouch: roughly 21 x 15 x 7 cm before the
    // character rig's scale. Softer corners and a shallow profile keep it
    // from reading as a hard crate or projecting away from Elena's thigh.
    const pouch = new THREE.Mesh(
      new RoundedBoxGeometry(0.42, 0.30, 0.14, 4, 0.035), olive
    );
    pouch.name = 'Medical pouch body';
    kit.add(pouch);

    const flap = new THREE.Mesh(
      new RoundedBoxGeometry(0.40, 0.095, 0.022, 4, 0.012), darkOlive
    );
    flap.position.set(0, 0.092, 0.079);
    kit.add(flap);

    for (const side of [-1, 1]) {
      const strap = new THREE.Mesh(
        new RoundedBoxGeometry(0.034, 0.265, 0.018, 3, 0.007), webbing
      );
      strap.position.set(side * 0.145, 0, 0.082);
      kit.add(strap);

      const buckle = new THREE.Mesh(
        new RoundedBoxGeometry(0.04, 0.032, 0.02, 3, 0.006), darkOlive
      );
      buckle.position.set(side * 0.145, -0.098, 0.096);
      kit.add(buckle);
    }

    const patch = new THREE.Mesh(
      new RoundedBoxGeometry(0.11, 0.075, 0.015, 3, 0.009), red
    );
    patch.position.set(0, 0.015, 0.096);
    kit.add(patch);

    const crossVertical = new THREE.Mesh(
      new THREE.BoxGeometry(0.021, 0.054, 0.008), ivory
    );
    crossVertical.position.set(0, 0.015, 0.108);
    kit.add(crossVertical);

    const crossHorizontal = new THREE.Mesh(
      new THREE.BoxGeometry(0.054, 0.021, 0.008), ivory
    );
    crossHorizontal.position.set(0, 0.015, 0.108);
    kit.add(crossHorizontal);

    // Seat the pouch close to the character-local left hip. Pulling it inward
    // and back toward the pelvis reduces the forward projection in the portrait.
    kit.position.set(0.17, -0.03, 0.045);
    kit.scale.setScalar(0.50);
    kit.traverse(node => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });
    hipsBone.add(kit);
    actor.medicalKitGroup = kit;
    return true;
  }

  async function loadRiggedSquadModel(actor) {
    const spec = squadModelSpecs[actor.name];
    if (!spec) return;
    actor.assetStatus = 'loading';
    const sources = [
      { url: spec.localUrl, source: 'local' },
      { url: spec.remoteUrl, source: 'remote' }
    ];
    let loaded = null;
    for (const source of sources) {
      try {
        const gltf = await squadModelLoader.loadAsync(source.url);
        loaded = { gltf, source: source.source };
        break;
      } catch (error) {
        actor.loadErrors.push({ source: source.source, message: error?.message || String(error) });
      }
    }
    if (!loaded) {
      actor.assetStatus = 'fallback';
      console.warn('IRON VEIL: local and publisher-hosted models failed for ' + actor.name + '; using the procedural fallback.', actor.loadErrors);
      return;
    }
    const { gltf, source } = loaded;
    if (!squadActors.includes(actor) || actor.group.parent !== root || actor.lost) {
      disposeSquadObject(gltf.scene);
      return;
    }
    try {
      const model = gltf.scene;
      const bounds = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      bounds.getSize(size);
      if (!Number.isFinite(size.y) || size.y < 0.05) throw new Error('The model has no usable vertical bounds.');
      model.scale.multiplyScalar(spec.targetHeight / size.y);
      model.rotation.y = spec.yawOffset;
      // The source GLBs have an unusually broad/deep gear silhouette. Normalize
      // those horizontal extents independently of height so the operators read
      // like human figures rather than oversized blocks.
      const heightNormalizedBounds = new THREE.Box3().setFromObject(model);
      const heightNormalizedSize = heightNormalizedBounds.getSize(new THREE.Vector3());
      const bodyShapeScale = {
        width: Math.min(1, 0.68 / Math.max(0.001, heightNormalizedSize.x)),
        depth: Math.min(1, 0.68 / Math.max(0.001, heightNormalizedSize.z))
      };
      model.scale.x *= bodyShapeScale.width;
      model.scale.z *= bodyShapeScale.depth;
      // Keep the squad at its established gameplay distance; reduce the rendered
      // operators uniformly so they no longer dominate Alex's first-person view.
      const visualScale = 0.64;
      model.scale.multiplyScalar(visualScale);
      const normalized = new THREE.Box3().setFromObject(model);
      model.position.y -= normalized.min.y;
      model.traverse(node => {
        if (node.isMesh) {
          const sourceMaterials = Array.isArray(node.material) ? node.material : [node.material];
          const tunedMaterials = sourceMaterials.map(entry => tuneCharacterSurface(entry, actor.name));
          node.material = Array.isArray(node.material) ? tunedMaterials : tunedMaterials[0];
          node.castShadow = true;
          node.receiveShadow = true;
          node.frustumCulled = true;
        }
      });
      actor.medicalBagVerticesAdjusted = actor.name === 'ELENA' ? refineElenaMedicalBag(model) : 0;
      actor.group.add(model);
      actor.assetRoot = model;
      const finalBounds = new THREE.Box3().setFromObject(model);
      const finalSize = finalBounds.getSize(new THREE.Vector3());
      actor.modelHeight = Number(finalSize.y.toFixed(3));
      actor.modelDimensions = {
        width: Number(finalSize.x.toFixed(3)),
        height: Number(finalSize.y.toFixed(3)),
        depth: Number(finalSize.z.toFixed(3))
      };
      actor.mixer = new THREE.AnimationMixer(model);
      actor.animationClips = Array.isArray(gltf.animations) ? [...gltf.animations] : [];
      // Codelove distributes Male Soldier 01's character mesh separately from
      // its skeleton-only motion files. The matching Bip001 bone names let the
      // clips bind directly to this model's mixer root.
      if (actor.name === 'ROOK' && spec.animations) {
        const externalClips = await Promise.all(
          Object.entries(spec.animations).map(async ([state, url]) => {
            const animationAsset = await squadModelLoader.loadAsync(url);
            const clip = animationAsset.animations?.[0];
            if (!clip) throw new Error('Rook ' + state + ' animation GLB contains no animation clip.');
            clip.name = 'Rook ' + state;
            return clip;
          })
        );
        actor.animationClips.push(...externalClips);
      }
      actor.animationClipNames = actor.animationClips.map(clip => clip.name);
      actor.activeAction = null;
      actor.animationState = '';
      actor.bones = captureRigBones(model);
      actor.medicalKitAttached = actor.name === 'ELENA' ? createElenaMedicalKit(actor) : false;
      const rifle = createSquadRifle();
      actor.weaponProp = rifle.group;
      actor.weaponFlash = rifle.flash;
      // Keep the rifle's physical dimensions while the character mesh gets its
      // horizontal proportion correction.
      actor.weaponProp.scale.set(1 / bodyShapeScale.width, 1, 1 / bodyShapeScale.depth);
      actor.bodyShapeScale = bodyShapeScale;
      actor.visualScale = visualScale;
      const hand = actor.bones.handR?.bone || null;
      actor.weaponHandBone = hand;
      actor.assetRoot.add(actor.weaponProp);
      actor.weaponProp.position.set(0.02, 1.08, 0.48);
      actor.weaponProp.rotation.set(0, Math.PI / 2, 0);
      actor.weaponAttached = !!hand;
      actor.weaponGripMode = 'ready-pose';
      actor.fallback.visible = false;
      actor.assetStatus = 'ready';
      actor.assetSource = source;
      setSquadAnimation(actor, 'idle', 0);
    } catch (error) {
      actor.assetStatus = 'fallback';
      const preparationError = {
        source: 'prepare',
        message: error?.message || String(error),
        stack: String(error?.stack || '').split('\n').slice(0, 5).join('\n')
      };
      actor.loadErrors.push(preparationError);
      console.error('IRON VEIL: could not prepare the ' + actor.name + ' GLB; using the procedural fallback.', preparationError);
      disposeSquadObject(gltf.scene);
    }
  }
  function makeSquadActor(name, role, primary, accent, medic = false) {
    const group = new THREE.Group();
    const fallback = new THREE.Group();
    group.add(fallback);
    const primaryMat = material(primary, 0.72, 0.12);
    const accentMat = material(accent, 0.62, 0.2);
    const fabricMat = material(0x1b2529, 0.92, 0.02);
    const skinMat = material(0x98765c, 0.92, 0.01);
    const helmetMat = material(0x303b3a, 0.52, 0.28);
    addBox(fallback, 0, 1.18, 0, 0.62, 0.78, 0.34, primaryMat);
    addBox(fallback, 0, 1.17, -0.19, 0.65, 0.43, 0.13, accentMat);
    addBox(fallback, 0, 0.89, 0.19, 0.5, 0.47, 0.24, fabricMat);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.205, 12, 10), skinMat);
    head.position.set(0, 1.82, -0.015); fallback.add(head);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.235, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.62), helmetMat);
    helmet.position.set(0, 1.91, 0.01); helmet.scale.set(1, 0.86, 1.08); fallback.add(helmet);
    addBox(fallback, 0, 1.75, -0.205, 0.32, 0.08, 0.035, darkSteel);
    addBox(fallback, 0, 1.08, 0.25, 0.46, 0.56, 0.24, fabricMat);
    if (medic) {
      addBox(fallback, 0, 1.18, -0.27, 0.2, 0.2, 0.04, new THREE.MeshStandardMaterial({ color: 0xe2e8df, emissive: 0x252d2a }));
      addBox(fallback, 0, 1.18, -0.3, 0.055, 0.14, 0.025, accentMat);
    }
    const armL = new THREE.Group(); armL.position.set(-0.39, 1.47, -0.01); fallback.add(armL);
    const armR = new THREE.Group(); armR.position.set(0.39, 1.47, -0.01); fallback.add(armR);
    for (const arm of [armL, armR]) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.62, 0.2), fabricMat);
      mesh.position.y = -0.29; arm.add(mesh);
      const glove = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 7), fabricMat);
      glove.position.set(0, -0.59, -0.025); arm.add(glove);
    }
    const legL = new THREE.Group(); legL.position.set(-0.18, 0.72, 0); fallback.add(legL);
    const legR = new THREE.Group(); legR.position.set(0.18, 0.72, 0); fallback.add(legR);
    for (const leg of [legL, legR]) {
      addBox(leg, 0, -0.32, 0, 0.23, 0.69, 0.25, fabricMat);
      addBox(leg, 0, -0.65, -0.07, 0.25, 0.16, 0.39, helmetMat);
    }
    addBox(fallback, 0.21, 1.0, -0.43, 0.1, 0.1, 0.72, darkSteel);
    addBox(fallback, 0.21, 1.06, -0.76, 0.055, 0.055, 0.27, steel);
    const shoulder = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.28), accentMat);
    shoulder.position.set(-0.44, 1.44, 0); fallback.add(shoulder);
    const badge = nameTexture(name + ' · ' + role, '#d8ece7');
    badge.name = 'SQUAD_NAME_BADGE';
    badge.position.set(0, 1.96, 0); badge.scale.set(1.12, 0.28, 1); group.add(badge);
    group.traverse(obj => { if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; } });
    root.add(group);
    const muzzleFlash = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 7), new THREE.MeshBasicMaterial({ color: 0xffd18a, transparent: true, opacity: 0.9 }));
    muzzleFlash.position.set(0.25, 1.12, -0.78);
    muzzleFlash.rotation.x = Math.PI / 2;
    muzzleFlash.visible = false;
    group.add(muzzleFlash);
    const actor = {
      name, role, group, fallback, armL, armR, legL, legR, muzzleFlash, nameBadge: badge,
      phase: Math.random() * 6.28, lost: false,
      mixer: null, activeAction: null, animationClips: [], animationState: '',
      assetRoot: null, assetStatus: 'fallback', assetSource: 'procedural',
      loadErrors: [], bones: {}, weaponProp: null, weaponFlash: null, weaponHandBone: null, weaponAttached: false, modelHeight: 0, modelDimensions: null,
      weaponSupportError: null, rightHandPosition: null,
      poseWeights: { aim: 0, crouch: 0, reload: 0, hit: 0, fire: 0 },
      poseTargets: { aim: 0, crouch: 0, reload: 0, hit: 0, fire: 0 },
      fireTimer: 0.55 + Math.random() * 0.65, reloadTimer: 0, ammo: 24, muzzleTimer: 0,
      healTimer: 2.5 + Math.random() * 2, locomotionState: 'idle'
    };
    loadRiggedSquadModel(actor);
    return actor;
  }

  function resetSquad() {
    resetRookDogTags();
    for (const actor of squadActors) {
      actor.mixer?.stopAllAction();
      if (actor.mixer && actor.assetRoot) actor.mixer.uncacheRoot(actor.assetRoot);
      root.remove(actor.group);
      disposeSquadObject(actor.group);
    }
    squadActors.length = 0;
    squadActors.push(makeSquadActor('ROOK', 'SCOUT', 0x354943, 0x6f9a83));
    squadActors.push(makeSquadActor('ELENA', 'MEDIC', 0x485448, 0xc3d0c0, true));
    const forwardX = -Math.sin(player.yaw);
    const forwardZ = -Math.cos(player.yaw);
    const rightX = Math.cos(player.yaw);
    const rightZ = -Math.sin(player.yaw);
    const offsets = [{ forward: 18.0, right: -3.4 }, { forward: 18.0, right: 3.4 }];
    squadActors.forEach((actor, i) => {
      const o = offsets[i];
      actor.group.position.set(
        player.x + forwardX * o.forward + rightX * o.right,
        0,
        player.z + forwardZ * o.forward + rightZ * o.right
      );
      actor.group.rotation.y = player.yaw;
    });
  }

  function rayBoxEntryDistance(origin, direction, block, maxDistance) {
    const bounds = [
      [origin.x, direction.x, block.x - block.hx, block.x + block.hx],
      [origin.y, direction.y, block.y - block.hy, block.y + block.hy],
      [origin.z, direction.z, block.z - block.hz, block.z + block.hz]
    ];
    let entry = 0;
    let exit = maxDistance;
    for (const [position, velocity, min, max] of bounds) {
      if (Math.abs(velocity) < 1e-8) {
        if (position < min || position > max) return maxDistance;
        continue;
      }
      let near = (min - position) / velocity;
      let far = (max - position) / velocity;
      if (near > far) [near, far] = [far, near];
      entry = Math.max(entry, near);
      exit = Math.min(exit, far);
      if (entry > exit) return maxDistance;
    }
    if (exit < 0 || entry > maxDistance) return maxDistance;
    return Math.max(0, entry);
  }

  function firstBlockDistance(origin, direction, maxDistance = 55) {
    let nearest = maxDistance;
    for (const block of colliders) {
      nearest = Math.min(nearest, rayBoxEntryDistance(origin, direction, block, maxDistance));
    }
    return nearest;
  }

  function markRookLost() {
    const rook = squadActors.find(actor => actor.name === 'ROOK');
    if (rook) {
      rook.lost = true;
      rook.group.visible = false;
    }
    if (!rookDogTagsCollected) rookDogTags.visible = true;
  }

  const oldBackground = scene.background ? scene.background.clone() : null;
  const oldFog = scene.fog ? scene.fog.clone() : null;
  const oldEnvironment = scene.environment || null;
  const environmentLightingState = { loaded: false, failed: false };
  let environmentRenderTarget = null;
  if (renderer) {
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    new RGBELoader().load(
      new URL('./assets/environment/kloofendal-overcast-1k.hdr', import.meta.url).href,
      hdrTexture => {
        hdrTexture.mapping = THREE.EquirectangularReflectionMapping;
        environmentRenderTarget = pmremGenerator.fromEquirectangular(hdrTexture);
        hdrTexture.dispose();
        pmremGenerator.dispose();
        environmentLightingState.loaded = true;
        if (active) scene.environment = environmentRenderTarget.texture;
      },
      undefined,
      () => {
        environmentLightingState.failed = true;
        pmremGenerator.dispose();
      }
    );
  } else {
    environmentLightingState.failed = true;
  }
  const stormFlash = new THREE.DirectionalLight(0xc9e6ee, 0);
  stormFlash.position.set(-18, 46, -24);
  scene.add(stormFlash);
  let active = false;
  let lightningTimer = 4.2 + Math.random() * 3.5;
  let lightningPulse = 0;
  let thunderDelay = -1;
  let arrivalTime = -1;
  let arrivalStartedAt = 0;
  let arrivalDuration = 7.4;
  let arrivalCallback = null;
  const arrivalCameraLook = new THREE.Vector3();
  const arrivalCameraFrames = [
    { at: 0, position: new THREE.Vector3(15, 10, 17), target: new THREE.Vector3(3, 5, 2) },
    { at: 0.34, position: new THREE.Vector3(16, 8, 9), target: new THREE.Vector3(8, 5.5, 2) },
    { at: 0.7, position: new THREE.Vector3(12, 5.5, 17), target: new THREE.Vector3(6.2, 1.5, 12.5) },
    { at: 1, position: new THREE.Vector3(), target: new THREE.Vector3() }
  ];

  function updateArrivalCamera(progress) {
    if (!camera) return;
    const finalFrame = arrivalCameraFrames[arrivalCameraFrames.length - 1];
    finalFrame.position.set(player.x, 1.68, player.z);
    finalFrame.target.set(
      player.x - Math.sin(player.yaw) * 12,
      1.48,
      player.z - Math.cos(player.yaw) * 12
    );
    let index = 0;
    while (index < arrivalCameraFrames.length - 2 && progress > arrivalCameraFrames[index + 1].at) index++;
    const from = arrivalCameraFrames[index];
    const to = arrivalCameraFrames[index + 1];
    const local = THREE.MathUtils.clamp((progress - from.at) / Math.max(0.001, to.at - from.at), 0, 1);
    const eased = local * local * (3 - 2 * local);
    camera.position.lerpVectors(from.position, to.position, eased);
    arrivalCameraLook.lerpVectors(from.target, to.target, eased);
    camera.lookAt(arrivalCameraLook);
  }

  function activate() {
    active = true;
    root.visible = true;
    scene.background = new THREE.Color(0x25363c);
    scene.fog = new THREE.FogExp2(0x34464a, 0.0135);
    if (environmentRenderTarget) scene.environment = environmentRenderTarget.texture;
    stormFlash.intensity = 0;
  }

  function deactivate() {
    active = false;
    arrivalTime = -1;
    arrivalCallback = null;
    root.visible = false;
    helicopter.visible = false;
    stormFlash.intensity = 0;
    scene.environment = oldEnvironment;
    if (oldBackground) scene.background.copy(oldBackground);
    if (oldFog) {
      if (scene.fog && scene.fog.isFogExp2) {
        scene.fog.color.copy(oldFog.color);
        scene.fog.density = oldFog.density;
      } else scene.fog = oldFog.clone();
    }
  }

  function startArrival(onComplete = null) {
    arrivalTime = 0;
    arrivalStartedAt = performance.now();
    arrivalCallback = typeof onComplete === 'function' ? onComplete : null;
    helicopter.visible = true;
    helicopter.position.set(10, 12.5, -1);
    helicopter.rotation.set(0, Math.PI, 0);
    if (camera) updateArrivalCamera(0);
  }

  function squadPositionIsClear(x, z) {
    if (Math.abs(x) > 27.2 || Math.abs(z) > 27.2) return false;
    return !colliders.some(block =>
      Math.abs(x - block.x) < block.hx + 0.42 &&
      Math.abs(z - block.z) < block.hz + 0.42
    );
  }

  function moveSquadActor(actor, tx, tz, step) {
    const dx = tx - actor.group.position.x;
    const dz = tz - actor.group.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.001 || step <= 0) return { moved: 0, distance };
    const amount = Math.min(distance, step);
    const sx = dx / distance * amount;
    const sz = dz / distance * amount;
    const currentX = actor.group.position.x;
    const currentZ = actor.group.position.z;
    const candidates = [
      [currentX + sx, currentZ + sz],
      [currentX + sx, currentZ],
      [currentX, currentZ + sz],
      [currentX + sx * 0.55 - sz * 0.72, currentZ + sz * 0.55 + sx * 0.72],
      [currentX + sx * 0.55 + sz * 0.72, currentZ + sz * 0.55 - sx * 0.72]
    ];
    let best = null;
    let bestDistance = distance;
    for (const [x, z] of candidates) {
      if (!squadPositionIsClear(x, z)) continue;
      const remaining = Math.hypot(tx - x, tz - z);
      if (remaining < bestDistance - 0.0001) {
        best = { x, z };
        bestDistance = remaining;
      }
    }
    if (!best) return { moved: 0, distance };
    const movedX = best.x - currentX;
    const movedZ = best.z - currentZ;
    actor.group.position.x = best.x;
    actor.group.position.z = best.z;
    return { moved: Math.hypot(movedX, movedZ), distance, movedX, movedZ };
  }

  function applyRigPose(actor, dt) {
    const weights = actor.poseWeights;
    for (const key of Object.keys(weights)) {
      weights[key] += (actor.poseTargets[key] - weights[key]) * Math.min(1, dt * 11);
    }
    if (!actor.mixer || !actor.assetRoot) return;

    // Restore the bind pose before the locomotion mixer, then layer combat posture on top.
    for (const entry of Object.values(actor.bones)) {
      entry.bone.position.copy(entry.bindPosition);
      entry.bone.quaternion.copy(entry.bindQuaternion);
    }
    actor.mixer.update(dt);
    const rotate = (key, x, y = 0, z = 0) => {
      const entry = actor.bones[key];
      if (!entry) return;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(
        x * (weights.aim + weights.fire * 0.35 + weights.reload * 0.6 + weights.crouch * 0.15),
        y * weights.aim,
        z * (weights.aim + weights.crouch * 0.25)
      ));
      entry.bone.quaternion.multiply(q);
    };
    const weaponArm = (key, x, y = 0, z = 0) => {
      const entry = actor.bones[key];
      if (!entry) return;
      const pose = entry.bindQuaternion.clone().multiply(
        new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z))
      );
      // Blend toward a rifle-ready pose to stop locomotion clips leaving the weapon
      // dangling at the operator's side while the squad is moving.
      entry.bone.quaternion.slerp(pose, Math.max(0.96, weights.aim));
    };
    weaponArm('upperArmR', -0.64, 0.02, -0.18);
    weaponArm('upperArmL', -0.52, -0.02, 0.19);
    weaponArm('lowerArmR', -0.42, 0, -0.03);
    weaponArm('lowerArmL', -0.34, 0, 0.05);
    weaponArm('handR', -0.12, 0, 0.03);
    weaponArm('handL', -0.1, 0, -0.03);
    rotate('chest', 0.08 + weights.hit * 0.32, 0, weights.hit * 0.25);
    rotate('spine', -0.1, 0, 0);
    const crouch = weights.crouch;
    if (actor.bones.hips) actor.bones.hips.bone.position.y -= crouch * 0.2;
    for (const key of ['upperLegL', 'upperLegR']) if (actor.bones[key]) actor.bones[key].bone.rotation.x += crouch * 0.48;
    for (const key of ['lowerLegL', 'lowerLegR']) if (actor.bones[key]) actor.bones[key].bone.rotation.x -= crouch * 0.72;
  }


  function rotateJointTowardChild(actor, jointKey, childKey, targetWorld) {
    const joint = actor.bones[jointKey]?.bone;
    const child = actor.bones[childKey]?.bone;
    if (!joint || !child || !joint.parent) return false;
    actor.group.updateWorldMatrix(true, true);

    // Solve in the joint parent's complete local transform, not by subtracting
    // world-space directions and converting only quaternions. Rook's source mesh
    // is non-uniformly compressed in X/Z to fit the established formation; using
    // the full inverse parent matrix prevents that scale from skewing the IK swing.
    const parent = joint.parent;
    const childInParent = parent.worldToLocal(child.getWorldPosition(new THREE.Vector3()));
    const targetInParent = parent.worldToLocal(targetWorld.clone());
    const currentDirection = childInParent.sub(joint.position.clone());
    const desiredDirection = targetInParent.sub(joint.position.clone());
    if (currentDirection.lengthSq() < 1e-6 || desiredDirection.lengthSq() < 1e-6) return false;

    const swing = new THREE.Quaternion().setFromUnitVectors(
      currentDirection.normalize(), desiredDirection.normalize()
    );
    joint.quaternion.premultiply(swing);
    actor.group.updateWorldMatrix(true, true);
    return true;
  }

  function placeSupportHandOnRifle(actor, targetWorld) {
    const upper = actor.bones.upperArmL?.bone;
    const lower = actor.bones.lowerArmL?.bone;
    const hand = actor.bones.handL?.bone;
    if (!upper || !lower || !hand) return false;

    actor.group.updateWorldMatrix(true, true);
    const shoulder = upper.getWorldPosition(new THREE.Vector3());
    const elbow = lower.getWorldPosition(new THREE.Vector3());
    const wrist = hand.getWorldPosition(new THREE.Vector3());
    const upperLength = shoulder.distanceTo(elbow);
    const lowerLength = elbow.distanceTo(wrist);
    if (upperLength < 0.06 || lowerLength < 0.06) return false;

    const toTarget = targetWorld.clone().sub(shoulder);
    const rawDistance = toTarget.length();
    if (rawDistance < 1e-4) return false;
    const distance = THREE.MathUtils.clamp(
      rawDistance,
      Math.abs(upperLength - lowerLength) + 0.02,
      upperLength + lowerLength - 0.02
    );
    const direction = toTarget.normalize();
    const reachableTarget = shoulder.clone().addScaledVector(direction, distance);

    let bend = elbow.clone().sub(shoulder);
    bend.addScaledVector(direction, -bend.dot(direction));
    if (bend.lengthSq() < 1e-5) {
      bend.crossVectors(direction, new THREE.Vector3(0, 1, 0));
      if (bend.lengthSq() < 1e-5) bend.crossVectors(direction, new THREE.Vector3(1, 0, 0));
    }
    bend.normalize();

    const along = (upperLength * upperLength - lowerLength * lowerLength + distance * distance) / (2 * distance);
    const height = Math.sqrt(Math.max(0, upperLength * upperLength - along * along));
    const elbowTarget = shoulder.clone()
      .addScaledVector(direction, along)
      .addScaledVector(bend, height);

    if (!rotateJointTowardChild(actor, 'upperArmL', 'lowerArmL', elbowTarget)) return false;
    if (!rotateJointTowardChild(actor, 'lowerArmL', 'handL', reachableTarget)) return false;

    const actualWrist = hand.getWorldPosition(new THREE.Vector3());
    actor.weaponSupportError = Number(actualWrist.distanceTo(reachableTarget).toFixed(3));
    return actor.weaponSupportError < 0.22;
  }

  function updateRifleGrip(actor) {
    if (!actor.weaponProp) return;
    let handGripValid = false;
    if (actor.weaponHandBone && actor.assetRoot) {
      actor.group.updateWorldMatrix(true, true);
      actor.assetRoot.updateWorldMatrix(true, true);
      const handWorldPosition = actor.weaponHandBone.getWorldPosition(new THREE.Vector3());
      const handPosition = actor.assetRoot.worldToLocal(handWorldPosition);
      // Imported locomotion clips can contain unusual joint transforms. Do not let a
      // malformed wrist position send the rifle above the operator's head.
      actor.rightHandPosition = handPosition.toArray().map(value => Number(value.toFixed(3)));
      // Vendor rigs differ in handedness and forward-axis conventions. Accept either
      // X/Z sign while still rejecting a wrist outside the operator's body envelope.
      handGripValid = Number.isFinite(handPosition.x) &&
        Number.isFinite(handPosition.y) &&
        Number.isFinite(handPosition.z) &&
        Math.abs(handPosition.x) > 0.08 && Math.abs(handPosition.x) < 0.9 &&
        handPosition.y > 0.52 && handPosition.y < 1.58 &&
        Math.abs(handPosition.z) < 0.95;
      if (handGripValid) {
        actor.weaponProp.rotation.set(0, Math.PI / 2, 0);
        const pistolGripOffset = new THREE.Vector3(0, -0.13, 0.015)
          .applyQuaternion(actor.weaponProp.quaternion);
        actor.weaponProp.position.copy(handPosition).sub(pistolGripOffset);
      }
    }
    if (!handGripValid) {
      // Human-scale low-ready fallback, in front of the chest and aligned with the
      // operator's forward axis; this stays visible even if a vendor wrist rig differs.
      actor.weaponProp.position.set(0.02, 1.08, 0.48);
      actor.weaponProp.rotation.set(0, Math.PI / 2, 0);
      actor.weaponGripMode = 'ready-pose';
      actor.weaponSupportError = null;
      return;
    }

    actor.group.updateWorldMatrix(true, true);
    actor.weaponSupportError = null;
    const supportTarget = actor.weaponProp.localToWorld(new THREE.Vector3(0, 0.012, -0.39));
    const supportHandValid = placeSupportHandOnRifle(actor, supportTarget);
    actor.weaponGripMode = supportHandValid ? 'two-hand-ik' : 'right-hand';
  }

  function applyVisualReviewPortraitPose(actor) {
    if (!actor?.assetRoot) return { ok: false, reason: 'Rigged asset is unavailable.' };
    actor.mixer?.stopAllAction();
    actor.activeAction = null;
    actor.animationState = 'portrait-review';
    actor.poseTargets.aim = 0;
    actor.poseTargets.crouch = 0;
    actor.poseTargets.reload = 0;
    actor.poseTargets.fire = 0;
    actor.poseTargets.hit = 0;
    actor.poseWeights.aim = 0;
    actor.poseWeights.crouch = 0;
    actor.poseWeights.reload = 0;
    actor.poseWeights.fire = 0;
    actor.poseWeights.hit = 0;
    for (const entry of Object.values(actor.bones)) {
      entry.bone.position.copy(entry.bindPosition);
      entry.bone.quaternion.copy(entry.bindQuaternion);
    }
    actor.group.updateWorldMatrix(true, true);
    actor.assetRoot.updateWorldMatrix(true, true);

    const poseArm = side => {
      const upperKey = 'upperArm' + side;
      const lowerKey = 'lowerArm' + side;
      const handKey = 'hand' + side;
      const upper = actor.bones[upperKey]?.bone;
      const lower = actor.bones[lowerKey]?.bone;
      const hand = actor.bones[handKey]?.bone;
      if (!upper || !lower || !hand) return { applied: false, reason: 'Missing arm chain.' };

      actor.group.updateWorldMatrix(true, true);
      const shoulderWorld = upper.getWorldPosition(new THREE.Vector3());
      const elbowWorld = lower.getWorldPosition(new THREE.Vector3());
      const wristWorld = hand.getWorldPosition(new THREE.Vector3());
      const upperLength = shoulderWorld.distanceTo(elbowWorld);
      const lowerLength = elbowWorld.distanceTo(wristWorld);
      if (upperLength < 0.04 || lowerLength < 0.04) {
        return { applied: false, reason: 'Invalid arm segment lengths.' };
      }

      const shoulderLocal = actor.assetRoot.worldToLocal(shoulderWorld.clone());
      const sideSign = Math.sign(shoulderLocal.x) || (side === 'L' ? -1 : 1);
      // Hang the upper arm beside the torso, then tuck the forearm slightly inward
      // so the character reads as relaxed rather than frozen in a T-pose.
      const elbowLocal = new THREE.Vector3(
        shoulderLocal.x + sideSign * Math.min(0.065, upperLength * 0.28),
        shoulderLocal.y - upperLength * 0.74,
        shoulderLocal.z + 0.018
      );
      const handLocal = new THREE.Vector3(
        shoulderLocal.x + sideSign * Math.min(0.025, lowerLength * 0.12),
        shoulderLocal.y - upperLength * 0.74 - lowerLength * 0.9,
        shoulderLocal.z + 0.055
      );
      const elbowTarget = actor.assetRoot.localToWorld(elbowLocal);
      const handTarget = actor.assetRoot.localToWorld(handLocal);
      const upperApplied = rotateJointTowardChild(actor, upperKey, lowerKey, elbowTarget);
      const lowerApplied = upperApplied && rotateJointTowardChild(actor, lowerKey, handKey, handTarget);
      actor.group.updateWorldMatrix(true, true);
      const actualWrist = hand.getWorldPosition(new THREE.Vector3());
      const handError = actualWrist.distanceTo(handTarget);
      return {
        applied: !!lowerApplied,
        handError: Number(handError.toFixed(3)),
        upperLength: Number(upperLength.toFixed(3)),
        lowerLength: Number(lowerLength.toFixed(3))
      };
    };

    const left = poseArm('L');
    const right = poseArm('R');
    actor.assetRoot.updateMatrixWorld(true);
    actor.weaponProp && (actor.weaponProp.visible = false);
    if (actor.weaponFlash) actor.weaponFlash.visible = false;
    if (actor.muzzleFlash) actor.muzzleFlash.visible = false;
    return { ok: left.applied && right.applied, left, right };
  }

  function updateSquad(dt) {
    if (!active || !player.active) return;
    const fx = -Math.sin(player.yaw);
    const fz = -Math.cos(player.yaw);
    const rx = Math.cos(player.yaw);
    const rz = -Math.sin(player.yaw);
    const offsets = [{ forward: 18.0, right: -3.4 }, { forward: 18.0, right: 3.4 }];
    const combatActive = !player.paused && typeof getCombatActive === 'function' && getCombatActive();
    const threats = combatActive && typeof getThreats === 'function' ? (getThreats() || []).filter(enemy => enemy?.alive && enemy.group?.position) : [];

    squadActors.forEach((actor, i) => {
      if (actor.lost) return;
      if (actor === visualReviewPortraitActor) {
        actor.combatTarget = null;
        actor.weaponProp && (actor.weaponProp.visible = false);
        if (actor.weaponFlash) actor.weaponFlash.visible = false;
        if (actor.muzzleFlash) actor.muzzleFlash.visible = false;
        actor.group.position.y = 0;
        return;
      }
      const o = offsets[i];
      let tx = player.x + fx * o.forward + rx * o.right;
      let tz = player.z + fz * o.forward + rz * o.right;
      actor.combatTarget = null;
      if (combatActive && threats.length) {
        let nearest = null, nearestDistance = Infinity;
        for (const threat of threats) {
          const distance = Math.hypot(threat.group.position.x - actor.group.position.x, threat.group.position.z - actor.group.position.z);
          if (distance < nearestDistance) { nearest = threat; nearestDistance = distance; }
        }
        actor.combatTarget = nearest;
        if (nearest && actor.name === 'ROOK') {
          const dx = player.x - nearest.group.position.x, dz = player.z - nearest.group.position.z;
          const length = Math.hypot(dx, dz) || 1, side = 2.4;
          const flankX = nearest.group.position.x + dx / length * 6.2 - dz / length * side;
          const flankZ = nearest.group.position.z + dz / length * 6.2 + dx / length * side;
          if (squadPositionIsClear(flankX, flankZ)) { tx = flankX; tz = flankZ; }
        }
      }

      const targetDistance = Math.hypot(tx - actor.group.position.x, tz - actor.group.position.z);
      const result = !player.paused ? moveSquadActor(actor, tx, tz, (targetDistance > 6 ? 6.8 : 4.1) * dt) : { moved: 0, distance: targetDistance };
      const moving = result.moved > 0.012;
      const target = actor.combatTarget;
      const threatDistance = target ? Math.hypot(target.group.position.x - actor.group.position.x, target.group.position.z - actor.group.position.z) : Infinity;
      const targetYaw = target
        ? Math.atan2(target.group.position.x - actor.group.position.x, target.group.position.z - actor.group.position.z)
        : moving ? Math.atan2(-result.movedX, -result.movedZ) : player.yaw;
      const yawDelta = Math.atan2(Math.sin(targetYaw - actor.group.rotation.y), Math.cos(targetYaw - actor.group.rotation.y));
      actor.group.rotation.y += yawDelta * Math.min(1, dt * 7.5);

      const state = moving ? (targetDistance > 6 ? 'run' : 'walk') : 'idle';
      setSquadAnimation(actor, state);
      actor.poseTargets.aim = target && threatDistance < 25 ? 1 : 0.96;
      actor.poseTargets.crouch = target && (threatDistance < 8.5 || (actor.name === 'ELENA' && player.health < 58)) ? 1 : 0;
      actor.poseTargets.hit = Math.max(0, actor.poseTargets.hit - dt * 2.8);
      actor.poseTargets.reload = actor.reloadTimer > 0 ? 1 : 0;
      actor.fireTimer = Math.max(0, actor.fireTimer - dt);
      actor.muzzleTimer = Math.max(0, actor.muzzleTimer - dt);
      if (actor.reloadTimer > 0) {
        actor.reloadTimer = Math.max(0, actor.reloadTimer - dt);
        if (actor.reloadTimer === 0) actor.ammo = 24;
      }
      if (target && threatDistance < 23 && actor.ammo <= 0 && actor.reloadTimer <= 0) actor.reloadTimer = actor.name === 'ROOK' ? 1.65 : 1.9;
      if (target && threatDistance < 23 && actor.ammo > 0 && actor.fireTimer <= 0 && actor.reloadTimer <= 0) {
        actor.fireTimer = actor.name === 'ROOK' ? 1.08 : 1.52;
        actor.ammo -= 1;
        actor.muzzleTimer = 0.12;
        actor.poseTargets.fire = 1;
        if (typeof onSquadFire === 'function') onSquadFire(actor.name, target);
      }
      actor.poseTargets.fire = actor.muzzleTimer > 0 ? 1 : 0;
      actor.muzzleFlash.visible = actor.muzzleTimer > 0;
      if (actor.weaponFlash) actor.weaponFlash.visible = actor.muzzleTimer > 0;

      // Elena provides measured field aid outside immediate contact rather than charging enemies.
      actor.healTimer = Math.max(0, actor.healTimer - dt);
      const medicDistance = Math.hypot(player.x - actor.group.position.x, player.z - actor.group.position.z);
      if (actor.name === 'ELENA' && combatActive && player.health < 78 && medicDistance < 8.5 && actor.healTimer <= 0) {
        player.health = Math.min(100, player.health + 10);
        actor.healTimer = 8;
      }
      if (actor.mixer) applyRigPose(actor, dt);
      updateRifleGrip(actor);
      if (actor.fallback.visible) {
        actor.phase += dt * (moving ? (state === 'run' ? 11 : 8.5) : 2.1);
        const gait = moving ? Math.sin(actor.phase) * (state === 'run' ? 0.58 : 0.43) : Math.sin(actor.phase) * 0.025;
        actor.legL.rotation.x = gait + actor.poseTargets.crouch * 0.45;
        actor.legR.rotation.x = -gait + actor.poseTargets.crouch * 0.45;
        actor.armL.rotation.x = actor.poseTargets.aim ? -0.72 : -0.22 - gait * 0.55;
        actor.armR.rotation.x = actor.poseTargets.aim ? -0.78 : -0.28 + gait * 0.55;
        actor.group.position.y = moving ? Math.abs(Math.sin(actor.phase * 2)) * 0.035 : 0;
      } else actor.group.position.y = 0;
    });
  }
  function update(dt) {
    if (!active) return;
    const p = rainGeometry.attributes.position.array;
    for (let i = 0; i < rainCount; i++) {
      const drop = rainData[i];
      drop.y -= 34 * dt;
      drop.x += 7.5 * dt;
      drop.z += 2.4 * dt;
      if (drop.y < -0.2) {
        drop.x = (Math.random() - 0.5) * 82;
        drop.y = 17 + Math.random() * 13;
        drop.z = (Math.random() - 0.5) * 82;
      }
      const o = i * 6;
      p[o] = drop.x; p[o + 1] = drop.y; p[o + 2] = drop.z;
      p[o + 3] = drop.x - 0.16; p[o + 4] = drop.y + 0.78; p[o + 5] = drop.z - 0.05;
    }
    rainGeometry.attributes.position.needsUpdate = true;

    waterRelief.normalMap.offset.x = (waterRelief.normalMap.offset.x + dt * 0.012) % 1;
    waterRelief.normalMap.offset.y = (waterRelief.normalMap.offset.y + dt * 0.007) % 1;
    for (const ripple of puddleRipples) {
      ripple.age += dt;
      if (ripple.age >= ripple.duration) ripple.age -= ripple.duration;
      const phase = ripple.age / ripple.duration;
      const envelope = Math.sin(Math.PI * phase);
      ripple.mesh.scale.setScalar(0.55 + phase * 2.9);
      ripple.material.opacity = 0.24 * envelope;
    }

    if (arrivalTime >= 0) {
      arrivalTime = Math.min(arrivalDuration, Math.max(0, (performance.now() - arrivalStartedAt) / 1000));
      const t = arrivalTime / arrivalDuration;
      const eased = t * t * (3 - 2 * t);
      helicopter.position.set(
        10 + (helicopterLanding.x - 10) * eased,
        12.5 + (helicopterLanding.y - 12.5) * eased + Math.sin(t * Math.PI) * 0.5,
        -1 + (helicopterLanding.z + 1) * eased
      );
      helicopter.rotation.y = Math.PI * (1 - eased) + Math.sin(t * Math.PI) * 0.045;
      helicopter.rotation.z = Math.sin(t * Math.PI * 2) * 0.025;
      updateArrivalCamera(t);
      if (arrivalTime >= arrivalDuration) {
        arrivalTime = -1;
        helicopter.position.copy(helicopterLanding);
        helicopter.rotation.set(0, 0, 0);
        if (camera) {
          camera.position.set(player.x, 1.68, player.z);
          camera.rotation.order = 'YXZ';
          camera.rotation.set(player.pitch || 0, player.yaw || 0, 0, 'YXZ');
        }
        const onComplete = arrivalCallback;
        arrivalCallback = null;
        if (onComplete) onComplete();
      }
    }
    const elapsed = performance.now() * 0.001;
    const mainRotor = helicopter.children.find(child => child.type === 'Group' && child.position.y > 1.1);
    const rotorSpeed = arrivalTime >= 0 ? 38 : 18;
    if (mainRotor) mainRotor.rotation.y += dt * rotorSpeed;
    const tailGroup = helicopter.children.find(child => child.type === 'Group' && child.position.z > 4);
    if (tailGroup) tailGroup.rotation.z += dt * (arrivalTime >= 0 ? 46 : 22);
    if (helicopter.visible && arrivalTime >= 0) {
      helicopter.position.y += Math.sin(elapsed * 2.1) * dt * 0.035;
    }

    lightningTimer -= dt;
    if (lightningTimer <= 0 && lightningPulse <= 0) {
      lightningPulse = 0.18;
      thunderDelay = 0.52;
      lightningTimer = 6.5 + Math.random() * 8.5;
    }
    if (lightningPulse > 0) {
      lightningPulse = Math.max(0, lightningPulse - dt);
      stormFlash.intensity = lightningPulse > 0.11 ? 5.4 : 1.8;
    } else {
      stormFlash.intensity = 0;
    }
    if (thunderDelay >= 0) {
      thunderDelay -= dt;
      if (thunderDelay < 0 && onThunder) onThunder();
    }
    updateSquad(dt);
  }

  return {
    root,
    colliders,
    activate,
    deactivate,
    startArrival,
    resetSquad,
    markRookLost,
    collectRookDogTags,
    get rookDogTagsVisible() { return rookDogTags.visible; },
    get rookDogTagsCollected() { return rookDogTagsCollected; },
    firstBlockDistance,
    update,
    get active() { return active; },
    get arrivalActive() { return arrivalTime >= 0; },
    get arrivalProgress() { return arrivalTime < 0 ? 1 : THREE.MathUtils.clamp(arrivalTime / arrivalDuration, 0, 1); },
    get helicopterVisible() { return helicopter.visible; },
    get helicopterPosition() { return helicopter.position.toArray().map(value => Number(value.toFixed(2))); },
    characterMaterialSnapshot() {
      return {
        skinMaterialCount: characterMaterialDiagnostics.filter(entry => entry.category === 'skin').length,
        fabricMaterialCount: characterMaterialDiagnostics.filter(entry => entry.category === 'fabric').length,
        gearMaterialCount: characterMaterialDiagnostics.filter(entry => entry.category === 'gear').length,
        detailNormalMapsAdded: characterMaterialDiagnostics.filter(entry => entry.detailNormalAdded).length,
        detailRoughnessMapsAdded: characterMaterialDiagnostics.filter(entry => entry.detailRoughnessAdded).length,
        materials: characterMaterialDiagnostics.slice()
      };
    },
    visualMaterialSnapshot() {
      return [
        ['terrain', terrain.material],
        ['rock', rock],
        ['darkRock', darkRock],
        ['concrete', wetConcrete],
        ['steel', steel],
        ['darkSteel', darkSteel],
        ['mountainRock', mountainRock],
        ['weatheredBoulder', weatheredBoulder],
        ['stationWall', stationWallMaterial],
        ['stationPaintedRoof', stationRoofMaterial],
        ['stationRoad', serviceRoadMaterial],
        ['puddleWater', puddleMaterial]
      ].map(([name, entry]) => ({
        name,
        hasColorMap: !!entry.map,
        hasNormalMap: !!entry.normalMap,
        hasRoughnessMap: !!entry.roughnessMap
      }));
    },
    environmentDetailSnapshot() {
      return {
        terrainVertices: terrainGeometry.attributes.position.count,
        terrainVertexColors: terrainGeometry.getAttribute('color')?.count || 0,
        distantPeakCount: peaks.length,
        distantRidgeVertices,
        continuousMountainVertices,
        mountainLandscapeMeshCount: root.children.filter(child => child.name === 'CONTINUOUS_MOUNTAIN_LANDSCAPE').length,
        separateRidgeMeshCount: root.children.filter(child => child.name.startsWith('PHOTO_PBR_VALLEY_RIDGE_') || child.name.startsWith('PHOTO_PBR_VALLEY_SPUR_')).length,
        mountainSlopeProfile,
        outcropTriangleCount: 0,
        environmentAssetsRequested: environmentAssetState.requested,
        environmentAssetsLoaded: environmentAssetState.loaded,
        environmentSurfaceModelsTuned: environmentSurfaceState.modelsTuned,
        environmentSurfaceMaterialsTuned: environmentSurfaceState.materialsTuned,
        environmentDetailNormalMapsAdded: environmentSurfaceState.detailNormalMapsAdded,
        environmentDetailRoughnessMapsAdded: environmentSurfaceState.detailRoughnessMapsAdded,
        environmentAssetsFailed: environmentAssetState.failed,
        environmentAssetErrors: environmentAssetState.errors.slice(),
        controlRoomLoaded: environmentAssetState.controlRoomLoaded,
        workshopLoaded: environmentAssetState.workshopLoaded,
        generatorHallLoaded: environmentAssetState.generatorHallLoaded,
        guardTowerLoaded: environmentAssetState.guardTowerLoaded,
        substationLoaded: environmentAssetState.substationLoaded,
        screeSlopeInstances: environmentAssetState.screeSlopeInstances,
        screeSlopeTriangles: environmentAssetState.screeSlopeTriangles,
        juniperShrubInstances: environmentAssetState.juniperShrubInstances,
        grassClumpInstances: environmentAssetState.grassClumpInstances,
        photoRockMapsLoaded: photoRockTextureState.loaded,
        photoRockMapsFailed: photoRockTextureState.failed,
        photoBoulderMapsLoaded: photoBoulderTextureState.loaded,
        photoBoulderMapsFailed: photoBoulderTextureState.failed,
        hdrEnvironmentLoaded: environmentLightingState.loaded,
        hdrEnvironmentFailed: environmentLightingState.failed,
        stationConcreteMapsLoaded: stationPhotoTextureState.concreteLoaded,
        stationMetalMapsLoaded: stationPhotoTextureState.metalLoaded,
        stationAsphaltMapsLoaded: stationPhotoTextureState.asphaltLoaded,
        stationPhotoMapsFailed: stationPhotoTextureState.failed,
        puddleRippleCount: puddleRipples.length,
        waterNormalMap: !!puddleMaterial.normalMap,
        gravelInstances: gravelInstances.count,
        scrubInstances: environmentAssetState.juniperShrubInstances + environmentAssetState.grassClumpInstances,
        roofRibInstances: 0,
        facadeTrimInstances: 0,
        facilityStructureCount: stationStructureNames.length,
        facilityOutbuildingCount: stationStructureNames.length - 2,
        facilityStructureNames: stationStructureNames.slice(),
        gatehouseCount: stationStats.gatehouseCount,
        vehicleShelterCount: stationStats.vehicleShelterCount,
        fuelTankCount: stationStats.fuelTankCount,
        waterTankCount: stationStats.waterTankCount,
        serviceRoadCount: stationStats.serviceRoadCount,
        fenceVerticalInstances: stationStats.fenceVerticalCount,
        gateOpeningWidth: stationStats.gateOpeningWidth,
        puddleInstances: puddles.count,
        dynamicDetailLights: 0
      };
    },
    setVisualReviewPortrait(name = null) {
      const target = name ? squadActors.find(actor => actor.name === name) : null;
      if (name && !target) return { ok: false, reason: 'Unknown squad actor: ' + name };

      const previous = visualReviewPortraitActor;
      if (previous && previous !== target) {
        previous.mixer?.stopAllAction();
        previous.activeAction = null;
        previous.animationState = '';
        for (const entry of Object.values(previous.bones)) {
          entry.bone.position.copy(entry.bindPosition);
          entry.bone.quaternion.copy(entry.bindQuaternion);
        }
        setSquadAnimation(previous, 'idle', 0);
      }
      visualReviewPortraitActor = target;

      for (const actor of squadActors) {
        let saved = visualReviewPortraitVisibility.get(actor);
        if (!saved) {
          saved = {
            badge: actor.nameBadge?.visible ?? true,
            weapon: actor.weaponProp?.visible ?? false,
            weaponFlash: actor.weaponFlash?.visible ?? false,
            muzzleFlash: actor.muzzleFlash?.visible ?? false
          };
          visualReviewPortraitVisibility.set(actor, saved);
        }
        const isPortraitTarget = actor === target;
        if (actor.nameBadge) actor.nameBadge.visible = isPortraitTarget ? false : saved.badge;
        if (actor.weaponProp) actor.weaponProp.visible = isPortraitTarget ? false : saved.weapon;
        if (actor.weaponFlash) actor.weaponFlash.visible = isPortraitTarget ? false : saved.weaponFlash;
        if (actor.muzzleFlash) actor.muzzleFlash.visible = isPortraitTarget ? false : saved.muzzleFlash;
      }

      const armPose = target ? applyVisualReviewPortraitPose(target) : null;
      if (!target) visualReviewPortraitVisibility.clear();
      return {
        ok: true,
        actor: target?.name || null,
        weaponHidden: target ? target.weaponProp?.visible === false : false,
        badgeHidden: target ? target.nameBadge?.visible === false : false,
        armPose
      };
    },
    debugSnapshot() {
      const projectedBounds = actor => {
        if (!camera || !actor.assetRoot) return { screenWidthFraction: null, screenHeightFraction: null };
        camera.updateMatrixWorld(true);
        actor.assetRoot.updateMatrixWorld(true);
        const worldBounds = new THREE.Box3();
        const meshBounds = new THREE.Box3();
        const weaponNodes = new Set();
        actor.weaponProp?.traverse(node => weaponNodes.add(node));
        actor.assetRoot.traverse(node => {
          if (!node.isMesh || !node.geometry || weaponNodes.has(node)) return;
          if (node.isSkinnedMesh && typeof node.computeBoundingBox === 'function') {
            node.skeleton?.update();
            node.computeBoundingBox();
            if (node.boundingBox) meshBounds.copy(node.boundingBox);
            else {
              if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
              if (node.geometry.boundingBox) meshBounds.copy(node.geometry.boundingBox);
              else return;
            }
          } else {
            if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
            if (!node.geometry.boundingBox) return;
            meshBounds.copy(node.geometry.boundingBox);
          }
          meshBounds.applyMatrix4(node.matrixWorld);
          worldBounds.union(meshBounds);
        });
        if (worldBounds.isEmpty()) return { screenWidthFraction: null, screenHeightFraction: null };
        const corners = [
          new THREE.Vector3(worldBounds.min.x, worldBounds.min.y, worldBounds.min.z),
          new THREE.Vector3(worldBounds.min.x, worldBounds.min.y, worldBounds.max.z),
          new THREE.Vector3(worldBounds.min.x, worldBounds.max.y, worldBounds.min.z),
          new THREE.Vector3(worldBounds.min.x, worldBounds.max.y, worldBounds.max.z),
          new THREE.Vector3(worldBounds.max.x, worldBounds.min.y, worldBounds.min.z),
          new THREE.Vector3(worldBounds.max.x, worldBounds.min.y, worldBounds.max.z),
          new THREE.Vector3(worldBounds.max.x, worldBounds.max.y, worldBounds.min.z),
          new THREE.Vector3(worldBounds.max.x, worldBounds.max.y, worldBounds.max.z)
        ];
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const corner of corners) {
          corner.project(camera);
          minX = Math.min(minX, corner.x); maxX = Math.max(maxX, corner.x);
          minY = Math.min(minY, corner.y); maxY = Math.max(maxY, corner.y);
        }
        const worldForward = new THREE.Vector3(0, 0, 1)
          .applyQuaternion(actor.assetRoot.getWorldQuaternion(new THREE.Quaternion()))
          .normalize();
        return {
          screenWidthFraction: Number(((maxX - minX) / 2).toFixed(3)),
          screenHeightFraction: Number(((maxY - minY) / 2).toFixed(3)),
          screenBounds: {
            minX: Number(minX.toFixed(3)),
            maxX: Number(maxX.toFixed(3)),
            minY: Number(minY.toFixed(3)),
            maxY: Number(maxY.toFixed(3))
          },
          worldBounds: {
            min: worldBounds.min.toArray().map(value => Number(value.toFixed(3))),
            max: worldBounds.max.toArray().map(value => Number(value.toFixed(3)))
          },
          worldForward: [Number(worldForward.x.toFixed(4)), Number(worldForward.z.toFixed(4))]
        };
      };
      return squadActors.map(actor => ({
        name: actor.name, assetStatus: actor.assetStatus, assetSource: actor.assetSource,
        loadErrors: actor.loadErrors.slice(),
        animationState: actor.animationState,
        animationClipNames: actor.animationClipNames || (actor.animationClips || []).map(clip => clip.name),
        weaponAttached: actor.weaponAttached,
        modelHeight: actor.modelHeight || null, modelDimensions: actor.modelDimensions,
        bodyShapeScale: actor.bodyShapeScale || null, visualScale: actor.visualScale || null,
        medicalBagVerticesAdjusted: actor.medicalBagVerticesAdjusted || 0,
        medicalKitAttached: !!actor.medicalKitAttached,
        medicalKitHipDistance: (() => {
          const hip = actor.bones?.hips?.bone;
          if (!hip || !actor.medicalKitGroup) return null;
          const kitPosition = actor.medicalKitGroup.getWorldPosition(new THREE.Vector3());
          const hipPosition = hip.getWorldPosition(new THREE.Vector3());
          return Number(kitPosition.distanceTo(hipPosition).toFixed(3));
        })(),
        ...projectedBounds(actor),
        weaponVisible: !!actor.weaponProp?.visible,
        weaponGripMode: actor.weaponGripMode || 'unknown',
        weaponSupportError: actor.weaponSupportError,
        supportHandAvailable: !!actor.bones.handL?.bone,
        leftArmChainAvailable: !!(actor.bones.upperArmL?.bone && actor.bones.lowerArmL?.bone && actor.bones.handL?.bone),
        rightHandPosition: actor.rightHandPosition,
        weaponPosition: actor.weaponProp ? actor.weaponProp.position.toArray().map(value => Number(value.toFixed(2))) : null,
        ammo: actor.ammo, targeting: !!actor.combatTarget,
        aiming: actor.poseWeights.aim > 0.5, crouching: actor.poseWeights.crouch > 0.5,
        reloading: actor.reloadTimer > 0, firing: actor.muzzleTimer > 0,
        lost: actor.lost,
        playerDistance: Number(Math.hypot(actor.group.position.x - player.x, actor.group.position.z - player.z).toFixed(2)),
        playerEyeReference: 1.68,
        heightToEyeRatio: actor.modelHeight ? Number((actor.modelHeight / 1.68).toFixed(3)) : null,
        x: Number(actor.group.position.x.toFixed(2)), z: Number(actor.group.position.z.toFixed(2))
      }));
    }
  };
}
