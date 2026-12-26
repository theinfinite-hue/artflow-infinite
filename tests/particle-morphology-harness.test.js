import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('particle morphology visual harness is valid JavaScript', () => {
  const harnessPath = fileURLToPath(new URL('../experiments/particle-morphology-harness.js', import.meta.url));
  const result = spawnSync(process.execPath, ['--check', harnessPath], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || result.stdout || 'Node syntax check failed');
});
