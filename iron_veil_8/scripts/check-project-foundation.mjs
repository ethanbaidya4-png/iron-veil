import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const packageJson = JSON.parse(readFileSync('package.json', 'utf8'));
assert.equal(
  packageJson.dependencies?.three,
  '0.160.0',
  'Three.js must remain pinned to the version tested by this branch.'
);

assert.equal(packageJson.dependencies?.fflate, '0.8.4', 'The ZIP extraction library must remain pinned to the reviewed version.');

const expectedImports = {
  three: '/node_modules/three/build/three.module.js',
  'three/addons/': '/node_modules/three/examples/jsm/'
};

for (const file of ['index.html', 'city-blockout.html', 'visual-quality-lab.html']) {
  const html = readFileSync(file, 'utf8');
  const marker = '<script type="importmap">';
  const start = html.indexOf(marker);
  const end = start < 0 ? -1 : html.indexOf('</script>', start + marker.length);
  assert.ok(start >= 0 && end > start, file + ' must contain a Three.js import map.');
  const importMapText = html.slice(start + marker.length, end);
  const map = JSON.parse(importMapText);
  for (const [key, expectedPath] of Object.entries(expectedImports)) {
    assert.equal(map.imports?.[key], expectedPath, file + ' must use the local Three.js package for ' + key);
  }
  assert.ok(!importMapText.includes('cdn.jsdelivr.net/npm/three') && !importMapText.includes('unpkg.com/three'),
    file + ' must not load Three.js from a public CDN.');
}

const manifest = JSON.parse(readFileSync('assets/ASSET_MANIFEST.json', 'utf8'));
assert.equal(manifest.schema_version, 1, 'Unsupported asset manifest schema.');
assert.ok(Array.isArray(manifest.entries), 'Asset manifest entries must be an array.');
const ids = new Set();
for (const entry of manifest.entries) {
  assert.ok(entry.id && !ids.has(entry.id), 'Every asset entry must have a unique id.');
  ids.add(entry.id);
  assert.ok(entry.name && entry.creator && entry.source && entry.license,
    'Asset ' + entry.id + ' is missing its name, creator, source or license.');
  assert.ok(entry.source.startsWith('https://'), 'Asset ' + entry.id + ' must have an HTTPS source URL.');
  if (entry.license === 'CC-BY-4.0') {
    assert.ok(entry.local_file && entry.attribution,
      'CC BY assets must include their local file and required attribution.');
  }
}

for (const requiredId of ['three-runtime', 'fflate-zip-vendor', 'ambientcg-asphalt033', 'ambientcg-concrete044c']) {
  assert.ok(ids.has(requiredId), 'Missing required asset provenance entry: ' + requiredId);
}

const credits = readFileSync('assets/characters/CREDITS.md', 'utf8');
for (const entry of manifest.entries.filter(item => item.license === 'CC-BY-4.0')) {
  assert.ok(credits.includes(entry.attribution),
    'Required attribution for ' + entry.id + ' is missing from CREDITS.md.');
}

console.log('Project foundation checks passed: pinned local Three.js imports and ' + manifest.entries.length + ' registered third-party assets.');
