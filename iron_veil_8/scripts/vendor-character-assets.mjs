import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const assets = [
  { name: 'infantry-soldier.glb', url: 'https://vinish-models.pages.dev/soldiers/infantry-soldier.glb' },
  { name: 'combat-medic.glb', url: 'https://vinish-models.pages.dev/soldiers/combat-medic.glb' },
  { name: 'military-male-01.glb', url: 'https://models.codelove.in/models/military-male-01.glb' },
  { name: 'animations/m_idle_neutral_01.glb', url: 'https://models.codelove.in/animations/m_idle_neutral_01.glb' },
  { name: 'animations/m_walk_neutral_01.glb', url: 'https://models.codelove.in/animations/m_walk_neutral_01.glb' },
  { name: 'animations/m_run_neutral_01.glb', url: 'https://models.codelove.in/animations/m_run_neutral_01.glb' }
];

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
  await mkdir(dirname(target), { recursive: true });
  try {
    const existing = await readFile(target);
    validateGlb(existing, asset.name);
    console.log('Already vendored and valid:', asset.name, Math.round(existing.length / 1024), 'KiB');
    continue;
  } catch (error) {
    if (error?.code !== 'ENOENT') console.warn('Replacing invalid local asset:', asset.name, error.message);
  }

  const response = await fetch(asset.url, {
    redirect: 'follow',
    headers: { 'user-agent': 'IRON-VEIL-character-asset-vendor/8.1.3' },
    signal: AbortSignal.timeout(60000)
  });
  if (!response.ok) throw new Error('Download failed for ' + asset.name + ': HTTP ' + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  validateGlb(bytes, asset.name);
  const temp = target + '.download';
  await writeFile(temp, bytes);
  await rename(temp, target);
  console.log('Vendored:', asset.name, Math.round(bytes.length / 1024), 'KiB');
}
