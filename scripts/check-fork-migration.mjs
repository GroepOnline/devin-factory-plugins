#!/usr/bin/env node
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const rootManifest = JSON.parse(readFileSync('.devin-plugin/plugin.json', 'utf8'));
for (const list of ['requiredPlugins', 'optionalPlugins']) {
  for (const plugin of rootManifest[list] || []) {
    assert.equal(
      plugin.url,
      'https://github.com/GroepOnline/devin-factory-plugins.git',
      `${list} entry ${plugin.path} must resolve the ChefGroep fork`,
    );
  }
}

const sync = readFileSync('scripts/sync-plugin-cache.mjs', 'utf8');
assert.match(sync, /github\.com_GroepOnline_devin-factory-plugins/, 'plugin cache must recognize GroepOnline cache ids');
assert.match(sync, /const scriptRepo = /, 'sync must resolve the checkout containing the script before legacy paths');
assert.doesNotMatch(sync, /process\.env\.DEVIN_FACTORY_REPO/, 'a stale repo override must not redirect the fallback script to another fork');
assert.match(sync, /github\.com\/GroepOnline\/devin-factory-plugins/, 'cache source identity must come from the checkout manifest');
assert.match(sync, /d\.startsWith\(cacheSource\)/, 'sync must update only the cache namespace belonging to its own fork');
assert.match(sync, /entryMatchesSource/, 'lock entries must be matched to their installing fork before mutation');
assert.match(sync, /if \(!entryMatchesSource\(entry\)\) continue;/, 'unknown or cross-fork lock entries must be left unchanged');
assert.match(sync, /Code.*GroepOnline/, 'sync must probe the GroepOnline checkout layout');

for (const workflow of ['.github/workflows/factory-gate.yml', '.github/workflows/validate.yml']) {
  const text = readFileSync(workflow, 'utf8');
  assert.doesNotMatch(text, /actions\/checkout@v/, `${workflow} must not use a mutable checkout ref`);
  assert.match(text, /actions\/checkout@[0-9a-f]{40}/, `${workflow} must pin checkout to a full commit`);
}

const hooks = JSON.parse(readFileSync('plugins/factory-baseline/hooks.json', 'utf8')).SessionStart[0].hooks[0].command;
assert.match(
  hooks,
  /node "\$\{DEVIN_FACTORY_REPO\}\/scripts\/sync-plugin-cache\.mjs" \|\| true; node "\$HOME\/Code\/GroepOnline/,
  'a successful legacy override must not skip the GroepOnline cache refresh',
);
assert.match(
  hooks,
  /node "\$\{DEVIN_FACTORY_REPO\}\/scripts\/sync-factory-rules\.mjs" \|\| node "\$HOME\/Code\/GroepOnline/,
  'rules destinations are shared, so a successful custom rules override must keep precedence',
);

for (const rel of ['.github/workflows/factory-gate.yml', '.github/workflows/validate.yml']) {
  const workflow = readFileSync(rel, 'utf8');
  assert.match(workflow, /runs-on: ubuntu-latest/, `${rel} must use hosted ephemeral CI for this public repo`);
  assert.doesNotMatch(workflow, /devin-plugins\]/, `${rel} must not select the retired devin-plugins runner`);
}

console.log('fork-migration: ok');
