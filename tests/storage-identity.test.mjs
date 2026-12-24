import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

test('production IndexedDB has a fixed, production-only identity', () => {
  const name = html.match(/function openGymStore\\(factory,name='([^']+)'/)?.[1];
  assert.equal(name, 'gymlog-v2-production');
  assert.notEqual(name, 'gymlog-v3-test-db');
});

test('legacy recovery reads only the known GYM LOG legacy key', () => {
  assert.match(html, /function readLegacyGymData\\(storage\\)\\s*\\{\\s*return storage\\.getItem\\('gymlog_db'\\);/);
  assert.match(html, /gymlog_profile_v3/);
  assert.match(html, /gymlog_nutrition_v3_alpha/);
});

test('production service worker refuses a different registration path', () => {
  assert.match(sw, /scope\\.pathname!=='\\/GYMLOG\\//);
  assert.match(sw, /url\\.href\\.startsWith\\(self\\.registration\\.scope\\)/);
});

test('production cache reads and cleanup are restricted to its own namespace', () => {
  assert.match(sw, /const CACHE='gymlog-production-/);
  assert.match(sw, /k\\.startsWith\\('gymlog-production-'\\)/);
  assert.doesNotMatch(sw, /\\bcaches\\.match\\s*\\(/);
});

test('no global storage reset or IndexedDB database deletion is present', () => {
  assert.doesNotMatch(html, /indexedDB\\.deleteDatabase|localStorage\\.clear\\s*\\(|sessionStorage\\.clear\\s*\\(/);
  assert.doesNotMatch(sw, /\\bcaches\\.delete\\s*\\(/);
});
