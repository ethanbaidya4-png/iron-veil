const TREE_SPECIES = [
  {
    id: 'spruce',
    files: [
      'himalayan-norway-spruce-v1-lod0.glb',
      'himalayan-norway-spruce-v1-lod1.glb',
      'himalayan-norway-spruce-v1-lod2.glb'
    ],
    minScale: 0.84,
    maxScale: 1.13
  },
  {
    id: 'pine',
    files: [
      'himalayan-scots-pine-v1-lod0.glb',
      'himalayan-scots-pine-v1-lod1.glb',
      'himalayan-scots-pine-v1-lod2.glb'
    ],
    minScale: 0.82,
    maxScale: 1.16
  },
  {
    id: 'sapling',
    files: [
      'himalayan-young-spruce-v1-lod0.glb',
      'himalayan-young-spruce-v1-lod1.glb',
      'himalayan-young-spruce-v1-lod2.glb'
    ],
    minScale: 0.78,
    maxScale: 1.22
  }
];

const LOD_DISTANCES = [0, 22, 58];

export function createHimalayanForest({
  THREE,
  loader,
  sceneRoot,
  mountainHeightAt,
  isClearScatterPoint
}) {
  if (!THREE || !loader || !sceneRoot || typeof mountainHeightAt !== 'function') {
    throw new Error('Himalayan forest requires THREE, a configured GLTFLoader, sceneRoot and mountainHeightAt.');
  }

  const forestRoot = new THREE.Group();
  forestRoot.name = 'IRON_VEIL_HIMALAYAN_FOREST';
  sceneRoot.add(forestRoot);

  const state = {
    forestModelsRequested: 0,
    forestModelsLoaded: 0,
    forestModelsFailed: 0,
    forestClusters: 0,
    forestTreeInstances: 0,
    forestInstancedBatches: 0,
    forestSpeciesLoaded: [],
    forestFloorProps: 0,
    forestTreesBySpecies: { spruce: 0, pine: 0, sapling: 0 },
    forestLodDistances: LOD_DISTANCES.slice(),
    forestTriangleBudget: { lod0: 0, lod1: 0, lod2: 0 },
    errors: []
  };

  let seed = 0x71c2a5;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  const modelUrl = filename =>
    new URL('./assets/environment/models/' + filename, import.meta.url).href;

  async function loadModel(filename) {
    state.forestModelsRequested++;
    try {
      const gltf = await loader.loadAsync(modelUrl(filename));
      if (!gltf?.scene) throw new Error('GLB has no default scene.');
      state.forestModelsLoaded++;
      return gltf.scene;
    } catch (error) {
      state.forestModelsFailed++;
      state.errors.push({ filename, message: error?.message || String(error) });
      console.warn('IRON VEIL: forest model failed to load:', filename, error);
      return null;
    }
  }

  function inspectModel(model) {
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const inverseRoot = model.matrixWorld.clone().invert();
    const parts = [];
    let triangles = 0;
    model.traverse(node => {
      if (!node.isMesh || !node.geometry || !node.material) return;
      if (!node.geometry.boundingSphere) node.geometry.computeBoundingSphere();
      const localMatrix = inverseRoot.clone().multiply(node.matrixWorld);
      const count = node.geometry.index
        ? node.geometry.index.count
        : (node.geometry.attributes.position?.count || 0);
      triangles += count / 3;
      parts.push({
        geometry: node.geometry,
        material: node.material,
        localMatrix,
        name: node.name || 'foliage-part'
      });
    });
    return {
      parts,
      minY: bounds.min.y,
      triangles: Math.round(triangles)
    };
  }

  function terrainSlope(x, z) {
    const step = 1.5;
    const dx = (mountainHeightAt(x + step, z) - mountainHeightAt(x - step, z)) / (step * 2);
    const dz = (mountainHeightAt(x, z + step) - mountainHeightAt(x, z - step)) / (step * 2);
    return Math.atan(Math.hypot(dx, dz));
  }

  const clusterSeeds = [
    { id: 'west-north', x: -62, z: -22, radius: 13.5 },
    { id: 'east-north', x: 62, z: -24, radius: 13.5 },
    { id: 'west-mid', x: -76, z: 32, radius: 14.5 },
    { id: 'east-mid', x: 76, z: 34, radius: 14.5 },
    { id: 'north-west', x: -28, z: -84, radius: 15.5 },
    { id: 'north-east', x: 34, z: -88, radius: 15.5 },
    { id: 'south-west', x: -48, z: 96, radius: 16 },
    { id: 'south-east', x: 76, z: 92, radius: 16 }
  ];

  function makeClusterTrees(cluster) {
    const trees = [];
    const targetCount = 28;
    let attempts = 0;
    while (trees.length < targetCount && attempts < 1500) {
      attempts++;
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random()) * cluster.radius;
      const x = cluster.x + Math.cos(angle) * radius;
      const z = cluster.z + Math.sin(angle) * radius;
      const edgeDistance = Math.max(Math.abs(x), Math.abs(z));
      if (edgeDistance < 48 || edgeDistance > 126) continue;
      if (typeof isClearScatterPoint === 'function' && !isClearScatterPoint(x, z, 2.5)) continue;
      // Keep the station approach, helicopter landing zone and central combat lanes clear.
      if (Math.abs(x) < 7 && z > -34 && z < 20) continue;
      if (Math.abs(x) < 30 && Math.abs(z) < 42) continue;
      if (terrainSlope(x, z) > 0.68) continue;

      const speciesId = trees.length >= 20
        ? 'sapling'
        : (random() < 0.56 ? 'spruce' : 'pine');
      const spacing = speciesId === 'sapling' ? 3.2 : 5.4;
      if (trees.some(tree => Math.hypot(tree.x - x, tree.z - z) < spacing)) continue;

      const species = TREE_SPECIES.find(entry => entry.id === speciesId);
      const scale = species.minScale + random() * (species.maxScale - species.minScale);
      trees.push({
        species: speciesId,
        x,
        z,
        y: mountainHeightAt(x, z),
        yaw: random() * Math.PI * 2,
        leanX: (random() - 0.5) * 0.026,
        leanZ: (random() - 0.5) * 0.026,
        scale
      });
    }
    return trees;
  }

  function makeInstancedLevel(cluster, trees, speciesModels, lodIndex, clusterY) {
    const level = new THREE.Group();
    level.name = cluster.id + '-lod' + lodIndex;
    const dummy = new THREE.Object3D();
    const treeMatrix = new THREE.Matrix4();
    const tint = new THREE.Color();

    for (const species of TREE_SPECIES) {
      const placements = trees.filter(tree => tree.species === species.id);
      if (!placements.length) continue;
      const modelInfo = speciesModels[species.id]?.[lodIndex];
      if (!modelInfo?.parts?.length) continue;

      for (const part of modelInfo.parts) {
        const batch = new THREE.InstancedMesh(part.geometry, part.material, placements.length);
        batch.name = 'FOREST_' + species.id.toUpperCase() + '_LOD' + lodIndex + '_' + part.name;
        batch.castShadow = false;
        batch.receiveShadow = lodIndex === 0;
        batch.frustumCulled = true;
        batch.instanceMatrix.setUsage(THREE.StaticDrawUsage);

        for (let index = 0; index < placements.length; index++) {
          const tree = placements[index];
          dummy.position.set(
            tree.x - cluster.x,
            tree.y - clusterY - modelInfo.minY * tree.scale,
            tree.z - cluster.z
          );
          dummy.rotation.set(tree.leanX, tree.yaw, tree.leanZ);
          dummy.scale.setScalar(tree.scale);
          dummy.updateMatrix();
          treeMatrix.copy(dummy.matrix).multiply(part.localMatrix);
          batch.setMatrixAt(index, treeMatrix);
          if (typeof batch.setColorAt === 'function') {
            const variation = 0.93 + random() * 0.12;
            tint.setRGB(variation, variation * (0.99 + random() * 0.02), variation * 0.97);
            batch.setColorAt(index, tint);
          }
        }
        batch.instanceMatrix.needsUpdate = true;
        if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
        batch.computeBoundingBox();
        batch.computeBoundingSphere();
        level.add(batch);
        state.forestInstancedBatches++;
        state.forestTriangleBudget['lod' + lodIndex] += modelInfo.triangles * placements.length;
      }
    }
    return level;
  }

  async function buildForest() {
    const loadJobs = [];
    for (const species of TREE_SPECIES) {
      for (let lod = 0; lod < 3; lod++) {
        loadJobs.push(loadModel(species.files[lod]).then(model => ({
          speciesId: species.id,
          lod,
          info: model ? inspectModel(model) : null
        })));
      }
    }
    const logJob = loadModel('himalayan-fallen-log-v1-lod2.glb');
    const loaded = await Promise.all(loadJobs);
    const speciesModels = Object.fromEntries(TREE_SPECIES.map(species => [
      species.id,
      [null, null, null]
    ]));
    for (const item of loaded) speciesModels[item.speciesId][item.lod] = item.info;

    for (const species of TREE_SPECIES) {
      const complete = speciesModels[species.id].every(level => level?.parts?.length);
      if (complete) state.forestSpeciesLoaded.push(species.id);
      else state.errors.push({ species: species.id, message: 'One or more pinned LOD models did not load.' });
    }

    for (const cluster of clusterSeeds) {
      const trees = makeClusterTrees(cluster);
      const usableTrees = trees.filter(tree => state.forestSpeciesLoaded.includes(tree.species));
      if (usableTrees.length < 12) continue;
      const centerY = mountainHeightAt(cluster.x, cluster.z);
      const lod = new THREE.LOD();
      lod.name = 'HIMALAYAN_FOREST_CLUSTER_' + cluster.id.toUpperCase();
      lod.position.set(cluster.x, centerY, cluster.z);
      lod.autoUpdate = true;
      for (let lodIndex = 0; lodIndex < 3; lodIndex++) {
        const level = makeInstancedLevel(cluster, usableTrees, speciesModels, lodIndex, centerY);
        lod.addLevel(level, LOD_DISTANCES[lodIndex]);
      }
      forestRoot.add(lod);
      state.forestClusters++;
      state.forestTreeInstances += usableTrees.length;
      for (const tree of usableTrees) state.forestTreesBySpecies[tree.species]++;
    }

    const logModel = await logJob;
    if (logModel) {
      const logPlacements = [
        [-57, -28, 0.84], [57, -30, 0.9], [-82, 27, 0.76], [82, 30, 0.88],
        [-35, -95, 0.92], [41, -97, 0.82], [-55, 103, 0.88], [83, 100, 0.94]
      ];
      for (let index = 0; index < logPlacements.length; index++) {
        const [x, z, scale] = logPlacements[index];
        const model = logModel.clone(true);
        model.name = 'HIMALAYAN_FOREST_FALLEN_LOG_' + (index + 1);
        model.scale.setScalar(scale);
        model.rotation.y = random() * Math.PI * 2;
        model.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(model);
        model.position.set(x, mountainHeightAt(x, z) - bounds.min.y, z);
        model.traverse(node => {
          if (!node.isMesh) return;
          node.castShadow = false;
          node.receiveShadow = true;
          node.frustumCulled = true;
        });
        forestRoot.add(model);
        state.forestFloorProps++;
      }
    }
  }

  const ready = buildForest().catch(error => {
    state.errors.push({ message: error?.message || String(error) });
    console.error('IRON VEIL: Himalayan forest build failed:', error);
  });

  return {
    root: forestRoot,
    ready,
    snapshot() {
      return {
        forestModelsRequested: state.forestModelsRequested,
        forestModelsLoaded: state.forestModelsLoaded,
        forestModelsFailed: state.forestModelsFailed,
        forestClusters: state.forestClusters,
        forestTreeInstances: state.forestTreeInstances,
        forestInstancedBatches: state.forestInstancedBatches,
        forestSpeciesLoaded: state.forestSpeciesLoaded.slice(),
        forestFloorProps: state.forestFloorProps,
        forestTreesBySpecies: { ...state.forestTreesBySpecies },
        forestLodDistances: state.forestLodDistances.slice(),
        forestTriangleBudget: { ...state.forestTriangleBudget },
        forestErrors: state.errors.slice()
      };
    }
  };
}
