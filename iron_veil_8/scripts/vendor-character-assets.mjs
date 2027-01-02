import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const characterAssets = [
  { name: 'infantry-soldier.glb', url: 'https://vinish-models.pages.dev/soldiers/infantry-soldier.glb' },
  { name: 'combat-medic.glb', url: 'https://vinish-models.pages.dev/soldiers/combat-medic.glb' }
];
const environmentModels = [
  {
    id: 'street_lamp_01',
    folder: 'street_lamp_01',
    gltfName: 'street_lamp_01_1k.gltf',
    api: 'https://api.polyhaven.com/files/street_lamp_01',
    source: 'https://polyhaven.com/a/street_lamp_01'
  },
  {
    id: 'concrete_road_barrier_02',
    folder: 'street_prop_kit/concrete_road_barrier_02',
    gltfName: 'concrete_road_barrier_02_1k.gltf',
    api: 'https://api.polyhaven.com/files/concrete_road_barrier_02',
    source: 'https://polyhaven.com/a/concrete_road_barrier_02'
  },
  {
    id: 'portable_generator',
    folder: 'street_prop_kit/portable_generator',
    gltfName: 'portable_generator_1k.gltf',
    api: 'https://api.polyhaven.com/files/portable_generator',
    source: 'https://polyhaven.com/a/portable_generator'
  },
  {
    id: 'utility_box_02',
    folder: 'street_prop_kit/utility_box_02',
    gltfName: 'utility_box_02_1k.gltf',
    api: 'https://api.polyhaven.com/files/utility_box_02',
    source: 'https://polyhaven.com/a/utility_box_02'
  },
  {
    id: 'metal_trash_can',
    folder: 'street_prop_kit/metal_trash_can',
    gltfName: 'metal_trash_can_1k.gltf',
    api: 'https://api.polyhaven.com/files/metal_trash_can',
    source: 'https://polyhaven.com/a/metal_trash_can'
  },
  {
    id: 'plastic_crate_01',
    folder: 'street_prop_kit/plastic_crate_01',
    gltfName: 'plastic_crate_01_1k.gltf',
    api: 'https://api.polyhaven.com/files/plastic_crate_01',
    source: 'https://polyhaven.com/a/plastic_crate_01'
  },
  {
    id: 'wooden_crate_01',
    folder: 'street_prop_kit/wooden_crate_01',
    gltfName: 'wooden_crate_01_1k.gltf',
    api: 'https://api.polyhaven.com/files/wooden_crate_01',
    source: 'https://polyhaven.com/a/wooden_crate_01'
  },
  {
    id: 'wicker_basket_01',
    folder: 'street_prop_kit/wicker_basket_01',
    gltfName: 'wicker_basket_01_1k.gltf',
    api: 'https://api.polyhaven.com/files/wicker_basket_01',
    source: 'https://polyhaven.com/a/wicker_basket_01'
  },
  {
    id: 'round_wooden_table_01',
    folder: 'street_prop_kit/round_wooden_table_01',
    gltfName: 'round_wooden_table_01_1k.gltf',
    api: 'https://api.polyhaven.com/files/round_wooden_table_01',
    source: 'https://polyhaven.com/a/round_wooden_table_01'
  }
];
const surfaceAssets = [
  {
    id: 'Asphalt01',
    source: 'https://polyhaven.com/a/asphalt_01',
    maps: [
      { name: 'Color', url: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/asphalt_01/asphalt_01_diff_1k.jpg' },
      { name: 'NormalGL', url: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/asphalt_01/asphalt_01_nor_gl_1k.jpg' },
      { name: 'Roughness', url: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/asphalt_01/asphalt_01_rough_1k.jpg' }
    ]
  },
  {
    id: 'Concrete',
    source: 'https://polyhaven.com/a/concrete',
    maps: [
      { name: 'Color', url: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete/concrete_diff_1k.jpg' },
      { name: 'NormalGL', url: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete/concrete_nor_gl_1k.jpg' },
      { name: 'Roughness', url: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete/concrete_rough_1k.jpg' }
    ]
  },
  {
    id: 'ConcretePavement',
    source: 'https://polyhaven.com/a/concrete_pavement',
    maps: [
      { name: 'Color', url: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_pavement/concrete_pavement_diff_1k.jpg' },
      { name: 'NormalGL', url: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_pavement/concrete_pavement_nor_gl_1k.jpg' },
      { name: 'Roughness', url: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_pavement/concrete_pavement_rough_1k.jpg' }
    ]
  },
];

async function fetchBytes(url, label) {
  let lastError = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, {
        redirect: 'follow',
        headers: { 'user-agent': 'IRON-VEIL-asset-vendor/8.2.0', 'referer': 'https://polyhaven.com/' },
        signal: AbortSignal.timeout(30000)
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length < 1000 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
        throw new Error('Downloaded file is not a valid JPEG or is unexpectedly small.');
      }
      return bytes;
    } catch (error) {
      lastError = error;
      if (attempt < 3) {
        console.warn('Retrying asset download:', label, error.message);
        await new Promise(resolve => setTimeout(resolve, 750 * attempt));
      }
    }
  }
  throw new Error('Download failed for ' + label + ' after three attempts: ' + (lastError?.message || 'unknown error'));
}

async function fetchBinary(url, label) {
  let lastError = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, {
        redirect: 'follow',
        headers: { 'user-agent': 'IRON-VEIL-environment-asset-vendor/8.2.0', 'referer': 'https://polyhaven.com/' },
        signal: AbortSignal.timeout(30000)
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length < 1024) throw new Error('Downloaded model dependency is unexpectedly small.');
      return bytes;
    } catch (error) {
      lastError = error;
      if (attempt < 3) {
        console.warn('Retrying model dependency download:', label, error.message);
        await new Promise(resolve => setTimeout(resolve, 750 * attempt));
      }
    }
  }
  throw new Error('Download failed for ' + label + ' after three attempts: ' + (lastError?.message || 'unknown error'));
}

async function fetchJson(url, label) {
  const response = await fetch(url, {
    redirect: 'follow',
    headers: {
      'user-agent': 'IRON-VEIL/8.2 (https://github.com/ethanbaidya4-png/iron-veil; game environment asset integration)',
      'referer': 'https://polyhaven.com/'
    },
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error('Metadata request failed for ' + label + ': HTTP ' + response.status);
  return response.json();
}

function validateGlb(buffer, name) {
  if (buffer.length < 20 || buffer.toString('ascii', 0, 4) !== 'glTF') {
    throw new Error(name + ' is not a valid GLB file (missing glTF header).');
  }
  const version = buffer.readUInt32LE(4);
  const declaredLength = buffer.readUInt32LE(8);
  if (version !== 2) throw new Error(name + ' must use GLB version 2; received ' + version + '.');
  if (declaredLength !== buffer.length) {
    throw new Error(name + ' length mismatch: header=' + declaredLength + ', downloaded=' + buffer.length + '.');
  }
}

await mkdir(resolve(root, 'assets/characters'), { recursive: true });
for (const asset of characterAssets) {
  const target = resolve(root, 'assets/characters', asset.name);
  try {
    const existing = await readFile(target);
    validateGlb(existing, asset.name);
    console.log('Already vendored and valid:', asset.name, Math.round(existing.length / 1024), 'KiB');
    continue;
  } catch (error) {
    if (error?.code !== 'ENOENT') console.warn('Replacing invalid local asset:', asset.name, error.message);
  }

  const bytes = await fetchBytes(asset.url, asset.name);
  validateGlb(bytes, asset.name);
  const temp = target + '.download';
  await writeFile(temp, bytes);
  await rename(temp, target);
  console.log('Vendored:', asset.name, Math.round(bytes.length / 1024), 'KiB');
}

const surfaceDirectory = resolve(root, 'assets/surfaces');
await mkdir(surfaceDirectory, { recursive: true });
for (const asset of surfaceAssets) {
  for (const map of asset.maps) {
    const target = resolve(surfaceDirectory, asset.id + '_' + map.name + '.jpg');
    try {
      const existing = await readFile(target);
      if (existing.length > 1000 && existing[0] === 0xff && existing[1] === 0xd8) {
        console.log('Already vendored:', asset.id, map.name, Math.round(existing.length / 1024), 'KiB');
        continue;
      }
    } catch {}
    const bytes = await fetchBytes(map.url, asset.id + ' ' + map.name + ' 1K CC0 map');
    const temp = target + '.download';
    await writeFile(temp, bytes);
    await rename(temp, target);
    console.log('Vendored Poly Haven CC0 map:', asset.id, map.name, Math.round(bytes.length / 1024), 'KiB');
  }
}

const environmentDirectory = resolve(root, 'assets/environment');
await mkdir(environmentDirectory, { recursive: true });
for (const asset of environmentModels) {
  const modelDirectory = resolve(environmentDirectory, asset.folder);
  await mkdir(modelDirectory, { recursive: true });
  const apiData = await fetchJson(asset.api, asset.id);
  const descriptor = apiData.gltf?.['1k']?.gltf;
  if (!descriptor?.url || !descriptor?.include || typeof descriptor.include !== 'object') {
    throw new Error('Poly Haven did not return a 1K glTF plus dependencies for ' + asset.id);
  }

  const files = [
    { relativePath: asset.gltfName, descriptor },
    ...Object.entries(descriptor.include).map(([relativePath, file]) => ({ relativePath, descriptor: file }))
  ];
  for (const file of files) {
    const relativePath = String(file.relativePath).replaceAll('\\\\', '/');
    if (relativePath.startsWith('/') || relativePath.split('/').includes('..')) {
      throw new Error('Unsafe Poly Haven relative path: ' + relativePath);
    }
    const target = resolve(modelDirectory, relativePath);
    if (!target.startsWith(modelDirectory + sep)) {
      throw new Error('Poly Haven file escaped the model directory: ' + relativePath);
    }
    await mkdir(dirname(target), { recursive: true });
    try {
      const existing = await readFile(target);
      if (file.descriptor.size && existing.length === file.descriptor.size) {
        console.log('Already vendored Poly Haven file:', asset.id, relativePath, Math.round(existing.length / 1024), 'KiB');
        continue;
      }
    } catch {}

    const bytes = await fetchBinary(file.descriptor.url, asset.id + ' ' + relativePath);
    if (file.descriptor.size && bytes.length !== file.descriptor.size) {
      throw new Error('Size mismatch for ' + relativePath + ': API=' + file.descriptor.size + ', downloaded=' + bytes.length);
    }
    const temp = target + '.download';
    await writeFile(temp, bytes);
    await rename(temp, target);
    console.log('Vendored Poly Haven CC0 model dependency:', asset.id, relativePath, Math.round(bytes.length / 1024), 'KiB');
  }

  const gltfPath = resolve(modelDirectory, asset.gltfName);
  const gltfDocument = JSON.parse(await readFile(gltfPath, 'utf8'));
  if (gltfDocument.asset?.version !== '2.0') {
    throw new Error(asset.id + ' must be glTF 2.0.');
  }
  console.log('Validated Poly Haven glTF 2.0 model and', files.length - 1, 'dependencies:', asset.id);
}
