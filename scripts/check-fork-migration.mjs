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
assert.match(sync, /Code.*GroepOnline/, 'sync must probe the GroepOnline checkout layout');

for (const rel of ['.github/workflows/factory-gate.yml', '.github/workflows/validate.yml']) {
  const workflow = readFileSync(rel, 'utf8');
  assert.match(workflow, /runs-on: ubuntu-latest/, `${rel} must use hosted ephemeral CI for this public repo`);
  assert.doesNotMatch(workflow, /devin-plugins\]/, `${rel} must not select the retired devin-plugins runner`);
}

console.log('fork-migration: ok');
