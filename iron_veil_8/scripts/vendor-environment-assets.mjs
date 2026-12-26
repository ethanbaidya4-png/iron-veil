import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const targetDir = resolve(root, 'assets/environment');
const baseUrl = 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/';
const assets = [
  { name: 'dark-rock-albedo-2k.jpg', source: 'dark_rock/dark_rock_diff_2k.jpg' },
  { name: 'dark-rock-normal-2k.jpg', source: 'dark_rock/dark_rock_nor_gl_2k.jpg' },
  { name: 'dark-rock-roughness-2k.jpg', source: 'dark_rock/dark_rock_rough_2k.jpg' },
  { name: 'dark-rock-displacement-2k.jpg', source: 'dark_rock/dark_rock_disp_2k.jpg' },
  { name: 'weathered-rock-albedo-2k.jpg', source: 'rock_boulder_dry/rock_boulder_dry_diff_2k.jpg' },
  { name: 'weathered-rock-normal-2k.jpg', source: 'rock_boulder_dry/rock_boulder_dry_nor_gl_2k.jpg' },
  { name: 'weathered-rock-roughness-2k.jpg', source: 'rock_boulder_dry/rock_boulder_dry_rough_2k.jpg' },
  { name: 'weathered-rock-displacement-2k.jpg', source: 'rock_boulder_dry/rock_boulder_dry_disp_2k.jpg' }
];

function validateJpeg(buffer, name) {
  if (buffer.length < 16000 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    throw new Error(name + ' is not a valid downloaded JPEG (missing JPEG header or file is too small).');
  }
  if (buffer[buffer.length - 2] !== 0xff || buffer[buffer.length - 1] !== 0xd9) {
    throw new Error(name + ' is not a complete JPEG (missing end marker).');
  }
}

await mkdir(targetDir, { recursive: true });
for (const asset of assets) {
  const target = resolve(targetDir, asset.name);
  try {
    const existing = await readFile(target);
    validateJpeg(existing, asset.name);
    console.log('Already vendored and valid:', asset.name, Math.round(existing.length / 1024), 'KiB');
    continue;
  } catch (error) {
    if (error?.code !== 'ENOENT') console.warn('Replacing invalid local texture:', asset.name, error.message);
  }

  const response = await fetch(baseUrl + asset.source, {
    redirect: 'follow',
    headers: { 'user-agent': 'IRON-VEIL-environment-asset-vendor/8.2' },
    signal: AbortSignal.timeout(60000)
  });
  if (!response.ok) throw new Error('Download failed for ' + asset.name + ': HTTP ' + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  validateJpeg(bytes, asset.name);
  if (bytes.length > 12 * 1024 * 1024) {
    throw new Error(asset.name + ' exceeded the 12 MiB mobile asset budget: ' + bytes.length);
  }
  const temp = target + '.download';
  await writeFile(temp, bytes);
  await rename(temp, target);
  console.log('Vendored:', asset.name, Math.round(bytes.length / 1024), 'KiB');
}

console.log('Environment PBR sources: Dark Rock by Amal Kumar and Rock Boulder Dry photographed by Dimitrios Savva, processed by Rico Cilliers / Poly Haven (CC0).');
