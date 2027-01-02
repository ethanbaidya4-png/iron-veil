import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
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
const modelDir = resolve(targetDir, 'models');
const models = [
  { name: 'control-room-v1-lod1.glb', url: 'https://tevy.dev/models/control-room/v1/lod1.glb', maxBytes: 900000 },
  { name: 'warehouse-v2-lod2.glb', url: 'https://tevy.dev/models/warehouse/v2/lod2.glb', maxBytes: 400000 },
  { name: 'military-guard-tower-v1-lod2.glb', url: 'https://tevy.dev/models/military-guard-tower/v1/lod2.glb', maxBytes: 400000 },
  { name: 'substation-v2-lod2.glb', url: 'https://tevy.dev/models/substation/v2/lod2.glb', maxBytes: 350000 },
  { name: 'scree-slope-v1-lod2.glb', url: 'https://tevy.dev/models/scree-slope/v1/lod2.glb', maxBytes: 400000 },
  { name: 'juniper-shrub-v1-lod2.glb', url: 'https://tevy.dev/models/juniper-shrub/v1/lod2.glb', maxBytes: 200000 },
  { name: 'grass-clump-v1-lod1.glb', url: 'https://tevy.dev/models/grass-clump/v1/lod1.glb', maxBytes: 350000 },
  // Tevy CC0 conifer prototypes. Pin all LODs so a source update cannot silently change gameplay geometry.
  { name: 'himalayan-norway-spruce-v1-lod0.glb', url: 'https://tevy.dev/models/norway-spruce/v1/lod0.glb', maxBytes: 5500000, sha256: '63d364cdec9bbcef366c25ed0397d17f3cff57d3e62cf8aff2ce06fc987fbbf7' },
  { name: 'himalayan-norway-spruce-v1-lod1.glb', url: 'https://tevy.dev/models/norway-spruce/v1/lod1.glb', maxBytes: 2300000, sha256: '1a99b9b1d8c5307337c204e4db26cecaf6493e4c2e11f51f6254d822dd1e6d07' },
  { name: 'himalayan-norway-spruce-v1-lod2.glb', url: 'https://tevy.dev/models/norway-spruce/v1/lod2.glb', maxBytes: 800000, sha256: '2dbb026f880470e94924e9eb99acba144a7486ecc27908487235a1558b91285f' },
  { name: 'himalayan-scots-pine-v1-lod0.glb', url: 'https://tevy.dev/models/scots-pine/v1/lod0.glb', maxBytes: 5200000, sha256: '937d65ec30f47b72800e684d9cb1c1b4524bcfbb1bcd65bd4532c1e28dd47f7b' },
  { name: 'himalayan-scots-pine-v1-lod1.glb', url: 'https://tevy.dev/models/scots-pine/v1/lod1.glb', maxBytes: 2300000, sha256: '9b6b04bd8c42f94abb5f6553106642eec808439ae2309846583b915c9b1c8d90' },
  { name: 'himalayan-scots-pine-v1-lod2.glb', url: 'https://tevy.dev/models/scots-pine/v1/lod2.glb', maxBytes: 600000, sha256: '56a64a57948d13d22ed859bcee0ce5e284159a069942d2ea0e3f0d2169a41a8b' },
  { name: 'himalayan-young-spruce-v1-lod0.glb', url: 'https://tevy.dev/models/young-spruce/v1/lod0.glb', maxBytes: 1400000, sha256: '13b6e8804fca9fc62bac48634dc8978c49855c692ecefdf03f7d69ebc6739fe3' },
  { name: 'himalayan-young-spruce-v1-lod1.glb', url: 'https://tevy.dev/models/young-spruce/v1/lod1.glb', maxBytes: 500000, sha256: '7e8b0f8f9af441d9fae9ac155e4a8c94bb69162c8586704f72a55a063abfc402' },
  { name: 'himalayan-young-spruce-v1-lod2.glb', url: 'https://tevy.dev/models/young-spruce/v1/lod2.glb', maxBytes: 220000, sha256: 'e5cff7768bc0debd6173bb5363723d64165e5befee041d5eea79127c862ec164' },
  { name: 'himalayan-fallen-log-v1-lod2.glb', url: 'https://tevy.dev/models/fallen-log/v1/lod2.glb', maxBytes: 300000 }
];
function inspectGlb(buffer) {
  const jsonLength = buffer.readUInt32LE(12);
  const document = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString('utf8').trim());
  return {
    extensionsUsed: document.extensionsUsed || [],
    extensionsRequired: document.extensionsRequired || [],
    meshCount: document.meshes?.length || 0,
    materialNames: (document.materials || []).map(material => material.name || '(unnamed)'),
    imageCount: document.images?.length || 0
  };
}
function validateGlb(buffer, name, maxBytes, expectedSha = null) {
  if (buffer.length < 12000 || buffer.length > maxBytes
      || buffer.toString('ascii', 0, 4) !== 'glTF'
      || buffer.readUInt32LE(4) !== 2
      || buffer.readUInt32LE(8) !== buffer.length) {
    throw new Error(name + ' is not a valid GLB 2.0 file or exceeded its LOD asset budget.');
  }
  inspectGlb(buffer);
  const digest = createHash('sha256').update(buffer).digest('hex');
  if (expectedSha && digest !== expectedSha) {
    throw new Error(name + ' SHA-256 mismatch: expected ' + expectedSha + ', received ' + digest);
  }
  return digest;
}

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

await mkdir(modelDir, { recursive: true });
for (const model of models) {
  const target = resolve(modelDir, model.name);
  try {
    const existing = await readFile(target);
    const digest = validateGlb(existing, model.name, model.maxBytes, model.sha256);
    console.log('Already vendored and valid:', model.name, Math.round(existing.length / 1024), 'KiB', digest.slice(0, 12));
    console.log('GLB profile:', model.name, JSON.stringify(inspectGlb(existing)));
    continue;
  } catch (error) {
    if (error?.code !== 'ENOENT') console.warn('Replacing invalid local GLB:', model.name, error.message);
  }
  const bytes = await fetchAsset(model.url, model.name);
  const digest = validateGlb(bytes, model.name, model.maxBytes, model.sha256);
  console.log('GLB profile:', model.name, JSON.stringify(inspectGlb(bytes)));
  const temp = target + '.download';
  await writeFile(temp, bytes);
  await rename(temp, target);
  console.log('Vendored CC0 GLB:', model.name, Math.round(bytes.length / 1024), 'KiB', digest);
}
console.log('Environment sources: Poly Haven CC0 PBR/HDR plus pinned tevy CC0 GLB architecture, terrain, conifer tree LODs and fallen-log dressing.');
