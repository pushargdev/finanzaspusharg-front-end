// Checks which release notes a user gets after an update. Run: npm run test:changelog
import assert from 'node:assert/strict';
import { CHANGELOG, unseenReleases } from '../src/changelog.js';

const log = [{ version: '1.2.0' }, { version: '1.1.0' }, { version: '1.0.0' }];
assert.deepEqual(unseenReleases('1.2.0', log), [], 'up to date: nothing to show');
assert.deepEqual(unseenReleases('1.0.0', log).map((r) => r.version), ['1.2.0', '1.1.0'], 'skipped versions all show');
assert.deepEqual(unseenReleases(null, log).map((r) => r.version), ['1.2.0'], 'unknown: latest only');

for (const r of CHANGELOG) {
  assert.match(r.version, /^\d+\.\d+\.\d+$/, `bad version ${r.version}`);
  assert.ok(r.title && r.date && r.changes.length, `incomplete entry ${r.version}`);
}
assert.equal(new Set(CHANGELOG.map((r) => r.version)).size, CHANGELOG.length, 'duplicate version');
console.log('changelog ok');
