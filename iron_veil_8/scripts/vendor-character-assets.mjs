import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const assets = [
  { name: 'infantry-soldier.glb', url: 'https://vinish-models.pages.dev/soldiers/infantry-soldier.glb' },
  { name: 'combat-medic.glb', url: 'https://vinish-models.pages.dev/soldiers/combat-medic.glb' }
];
const surfaceAssets = [
  {
    id: 'Asphalt033',
    url: 'https://ambientcg.com/get?file=Asphalt033_1K-JPG.zip',
    maps: ['Color', 'NormalGL', 'Roughness']
  },
  {
    id: 'Concrete044C',
    url: 'https://ambientcg.com/get?file=Concrete044C_1K-JPG.zip',
    maps: ['Color', 'NormalGL', 'Roughness']
  }
];

async function fetchBytes(url, label) {
  let lastError = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await fetch(url, {
        redirect: 'follow',
        headers: { 'user-agent': 'IRON-VEIL-asset-vendor/8.2.0', 'referer': 'https://ambientcg.com/' },
        signal: AbortSignal.timeout(45000)
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length < 1000) throw new Error('Downloaded file is unexpectedly small.');
      return bytes;
    } catch (error) {
      lastError = error;
      if (attempt < 2) {
        console.warn('Retrying asset download:', label, error.message);
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
  }
  throw new Error('Download failed for ' + label + ' after two attempts: ' + (lastError?.message || 'unknown error'));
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
for (const asset of assets) {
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
  const existingFiles = await Promise.all(asset.maps.map(async map => {
    const target = resolve(surfaceDirectory, asset.id + '_' + map + '.jpg');
    try {
      const bytes = await readFile(target);
      if (bytes.length < 1000 || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('invalid JPEG');
      return { map, target, valid: true };
    } catch {
      return { map, target, valid: false };
    }
  }));
  if (existingFiles.every(file => file.valid)) {
    console.log('Already vendored:', asset.id, '1K CC0 maps');
    continue;
  }

  const archive = await fetchBytes(asset.url, asset.id + ' 1K CC0 texture archive');
  const extracted = unzipSync(new Uint8Array(archive), {
    filter: file => /\.jpe?g$/i.test(file.name) && file.originalSize <= 12_000_000
  });
  const names = Object.keys(extracted);
  for (const map of asset.maps) {
    const expected = asset.id + '_1K-JPG_' + map + '.jpg';
    const match = names.find(name => name.split('/').pop() === expected);
    if (!match) {
      throw new Error('Missing ' + expected + ' in ' + asset.id + ' archive. Found: ' + names.join(', '));
    }
    const bytes = Buffer.from(extracted[match]);
    if (bytes.length < 1000 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
      throw new Error('Invalid JPEG map in archive: ' + match);
    }
    const target = resolve(surfaceDirectory, asset.id + '_' + map + '.jpg');
    const temp = target + '.download';
    await writeFile(temp, bytes);
    await rename(temp, target);
    console.log('Vendored CC0 map:', asset.id, map, Math.round(bytes.length / 1024), 'KiB');
  }
}
