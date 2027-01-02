import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
function checkSource(source, tempPath, label) {
  writeFileSync(tempPath, source);
  const result = spawnSync(process.execPath, ['--check', tempPath], { stdio: 'inherit' });
  unlinkSync(tempPath);
  if (result.status !== 0) throw new Error(label + ' syntax check failed');
  console.log(label + ' syntax check passed.');
}
const html = readFileSync('index.html', 'utf8');
const match = html.match(/<script type="module">([\s\S]*?)<\/script>/);
if (!match) throw new Error('Could not find the game module script in index.html');
const inlineSource = match[1].replace(/^\s*import\s+.*?;\s*$/gm, '');
checkSource(inlineSource, '.iron-veil-inline-check.mjs', 'Inline browser module');
const environmentSource = readFileSync('mission-environment.js', 'utf8');
checkSource(environmentSource, '.iron-veil-environment-check.mjs', 'Mission environment module');
const cityEnvironmentSource = readFileSync('city-game-environment.js', 'utf8');
checkSource(cityEnvironmentSource, '.iron-veil-city-environment-check.mjs', 'Kaldar City game environment module');
for (const script of ['city-blockout.js', 'city-surface-details.js', 'campaign-mission-02.js', 'scripts/check-city-layout.mjs', 'scripts/vendor-character-assets.mjs', 'scripts/browser-smoke.mjs', 'scripts/city-blockout-smoke.mjs', 'scripts/city-player-smoke.mjs', 'visual-quality-lab.js', 'scripts/visual-quality-smoke.mjs']) {
  checkSource(readFileSync(script, 'utf8'), '.iron-veil-script-check.mjs', script);
}
