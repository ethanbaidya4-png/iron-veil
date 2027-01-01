import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const characterAssets = [
  { name: 'infantry-soldier.glb', url: 'https://vinish-models.pages.dev/soldiers/infantry-soldier.glb' },
  { name: 'combat-medic.glb', url: 'https://vinish-models.pages.dev/soldiers/combat-medic.glb' }
];
const environmentModels = [
  {
    id: 'bazaar-street-shrine',
    name: 'bazaar-street-shrine.glb',
    url: 'https://cdn.3dassets.dev/assets/36582/v1/model.glb',
    source: 'https://3dassets.dev/assets/indian-bazaar-street-and-temple-bazaar-s-ed705cc2-starter-scene'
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
  }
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
        headers: { 'user-agent': 'IRON-VEIL-environment-asset-vendor/8.2.0', 'referer': 'https://3dassets.dev/' },
        signal: AbortSignal.timeout(30000)
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length < 1024) throw new Error('Downloaded GLB is unexpectedly small.');
      return bytes;
    } catch (error) {
      lastError = error;
      if (attempt < 3) {
        console.warn('Retrying GLB download:', label, error.message);
        await new Promise(resolve => setTimeout(resolve, 750 * attempt));
      }
    }
  }
  throw new Error('Download failed for ' + label + ' after three attempts: ' + (lastError?.message || 'unknown error'));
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
  const target = resolve(environmentDirectory, asset.name);
  try {
    const existing = await readFile(target);
    validateGlb(existing, asset.name);
    console.log('Already vendored and valid:', asset.name, Math.round(existing.length / 1024), 'KiB');
    continue;
  } catch (error) {
    if (error?.code !== 'ENOENT') console.warn('Replacing invalid environment asset:', asset.name, error.message);
  }

  const bytes = await fetchBinary(asset.url, asset.name);
  validateGlb(bytes, asset.name);
  const temp = target + '.download';
  await writeFile(temp, bytes);
  await rename(temp, target);
  console.log('Vendored CC0 environment GLB:', asset.name, Math.round(bytes.length / 1024), 'KiB');
}
