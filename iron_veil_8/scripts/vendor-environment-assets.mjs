import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const targetDir = resolve(root, 'assets/environment');
const textureBase = 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/';
const assets = [
  { name: 'dark-rock-albedo-2k.jpg', base: '2k/', source: 'dark_rock/dark_rock_diff_2k.jpg' },
  { name: 'dark-rock-normal-2k.jpg', base: '2k/', source: 'dark_rock/dark_rock_nor_gl_2k.jpg' },
  { name: 'dark-rock-roughness-2k.jpg', base: '2k/', source: 'dark_rock/dark_rock_rough_2k.jpg' },
  { name: 'dark-rock-displacement-2k.jpg', base: '2k/', source: 'dark_rock/dark_rock_disp_2k.jpg' },
  { name: 'weathered-rock-albedo-2k.jpg', base: '2k/', source: 'rock_boulder_dry/rock_boulder_dry_diff_2k.jpg' },
  { name: 'weathered-rock-normal-2k.jpg', base: '2k/', source: 'rock_boulder_dry/rock_boulder_dry_nor_gl_2k.jpg' },
  { name: 'weathered-rock-roughness-2k.jpg', base: '2k/', source: 'rock_boulder_dry/rock_boulder_dry_rough_2k.jpg' },
  { name: 'weathered-rock-displacement-2k.jpg', base: '2k/', source: 'rock_boulder_dry/rock_boulder_dry_disp_2k.jpg' },
  { name: 'station-concrete-albedo-2k.jpg', base: '2k/', source: 'concrete_wall_007/concrete_wall_007_diff_2k.jpg' },
  { name: 'station-concrete-normal-2k.jpg', base: '2k/', source: 'concrete_wall_007/concrete_wall_007_nor_gl_2k.jpg' },
  { name: 'station-concrete-roughness-2k.jpg', base: '2k/', source: 'concrete_wall_007/concrete_wall_007_rough_2k.jpg' },
  { name: 'station-metal-albedo-1k.jpg', base: '1k/', source: 'green_metal_rust/green_metal_rust_diff_1k.jpg' },
  { name: 'station-metal-normal-1k.jpg', base: '1k/', source: 'green_metal_rust/green_metal_rust_nor_gl_1k.jpg' },
  { name: 'station-metal-roughness-1k.jpg', base: '1k/', source: 'green_metal_rust/green_metal_rust_rough_1k.jpg' },
  { name: 'station-asphalt-albedo-1k.jpg', base: '1k/', source: 'asphalt_02/asphalt_02_diff_1k.jpg' },
  { name: 'station-asphalt-normal-1k.jpg', base: '1k/', source: 'asphalt_02/asphalt_02_nor_gl_1k.jpg' },
  { name: 'station-asphalt-roughness-1k.jpg', base: '1k/', source: 'asphalt_02/asphalt_02_rough_1k.jpg' }
];
const hdrAsset = {
  name: 'kloofendal-overcast-1k.hdr',
  url: 'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/kloofendal_overcast_1k.hdr'
};

function validateJpeg(buffer, name) {
  if (buffer.length < 16000 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    throw new Error(name + ' is not a valid downloaded JPEG (missing JPEG header or file is too small).');
  }
  if (buffer[buffer.length - 2] !== 0xff || buffer[buffer.length - 1] !== 0xd9) {
    throw new Error(name + ' is not a complete JPEG (missing end marker).');
  }
}

async function fetchAsset(url, name) {
  const response = await fetch(url, {
    redirect: 'follow',
    headers: { 'user-agent': 'IRON-VEIL-environment-asset-vendor/8.2' },
    signal: AbortSignal.timeout(60000)
  });
  if (!response.ok) throw new Error('Download failed for ' + name + ': HTTP ' + response.status);
  return Buffer.from(await response.arrayBuffer());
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

  const bytes = await fetchAsset(textureBase + asset.base + asset.source, asset.name);
  validateJpeg(bytes, asset.name);
  if (bytes.length > 12 * 1024 * 1024) {
    throw new Error(asset.name + ' exceeded the 12 MiB mobile asset budget: ' + bytes.length);
  }
  const temp = target + '.download';
  await writeFile(temp, bytes);
  await rename(temp, target);
  console.log('Vendored:', asset.name, Math.round(bytes.length / 1024), 'KiB');
}

const hdrTarget = resolve(targetDir, hdrAsset.name);
try {
  const existing = await readFile(hdrTarget);
  if (existing.length > 300000 && existing.subarray(0, 10).toString('ascii').startsWith('#?RADIANCE')) {
    console.log('Already vendored and valid:', hdrAsset.name, Math.round(existing.length / 1024), 'KiB');
  } else {
    throw new Error('Existing HDRI is not a valid Radiance file.');
  }
} catch (error) {
  if (error?.code !== 'ENOENT') console.warn('Replacing invalid local HDRI:', error.message);
  const bytes = await fetchAsset(hdrAsset.url, hdrAsset.name);
  if (bytes.length < 300000 || !bytes.subarray(0, 10).toString('ascii').startsWith('#?RADIANCE')) {
    throw new Error(hdrAsset.name + ' is not a valid Radiance HDR image.');
  }
  if (bytes.length > 8 * 1024 * 1024) throw new Error(hdrAsset.name + ' exceeded the 8 MiB mobile HDRI budget.');
  const temp = hdrTarget + '.download';
  await writeFile(temp, bytes);
  await rename(temp, hdrTarget);
  console.log('Vendored:', hdrAsset.name, Math.round(bytes.length / 1024), 'KiB');
}

console.log('Environment PBR sources: Dark Rock, Rock Boulder Dry, Concrete Wall 007, Green Metal Rust, Asphalt 02 and Kloofendal Overcast HDRI. Poly Haven assets are CC0.');
