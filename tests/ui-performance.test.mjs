import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('GYM LOG debounces expensive search refreshes', () => {
  assert.match(source, /function scheduleGymFilter\(input,callback,delay=140\)/);
  assert.match(source, /scheduleGymFilter\(q,\(\)=>refreshProgressStrengthPanel\(pos\)\)/);
  assert.match(source, /scheduleGymFilter\(search,\(\)=>refreshLibraryResults\(\)\)/);
  assert.match(source, /scheduleGymFilter\(pick\('#pickSearch'\),update,120\)/);
  assert.match(source, /scheduleGymFilter\(\$\('#replaceSearch'\),update,120\)/);
});

test('GYM LOG exposes in-memory performance timings without persisting user data', () => {
  assert.match(source, /window\.__GYMLOG_PERF/);
  assert.match(source, /if\(typeof recordGymPerf==='function'\)recordGymPerf\('save',performance\.now\(\)-perfStarted\)/);
  assert.match(source, /recordGymPerf\('filter:'/);
  assert.doesNotMatch(source, /localStorage\.setItem\(['"]gymlog_perf/);
  assert.doesNotMatch(source, /indexedDB\.open\(['"]gymlog_perf/);
});

test('save integrity and protected recovery guards remain in place with visible feedback', () => {
  assert.match(source, /assertGymStorageScope\(\);\s*if\(recoveryReadOnly\)/);
  assert.match(source, /commitGymState\(storeConnection,storeRevision,raw/);
  assert.match(source, /id='gymlogSaveStatus'/);
  assert.match(source, /if\(blockUI\)document\.body\.inert=true/);
  assert.match(source, /if\(blockUI\)document\.body\.inert=wasInert/);
});

test('library and progress search replace only their result panels', () => {
  assert.match(source, /function refreshLibraryResults\(\)/);
  assert.match(source, /current\.replaceWith\(next\)/);
  assert.match(source, /id="glLibraryResults"/);
  assert.match(source, /function refreshProgressStrengthPanel\(position\)/);
  assert.match(source, /id="glProgressStrengthPanel"/);
});

test('render and partial refreshes expose in-memory timings', () => {
  assert.match(source, /recordGymPerf\('render:full',performance\.now\(\)-renderStarted\)/);
  assert.match(source, /recordGymPerf\('render:library-results',performance\.now\(\)-perfStarted\)/);
  assert.match(source, /recordGymPerf\('render:progress-strength-panel',performance\.now\(\)-perfStarted\)/);
});

test('starting a workout reuses one indexed history lookup across all planned exercises', () => {
  const start = source.indexOf('async function startSession(routine,day,options={})');
  const end = source.indexOf('\\n// R9:', start);
  assert.ok(start >= 0 && end > start, 'startSession must remain discoverable');
  const implementation = source.slice(start, end);
  assert.match(implementation, /exercises:withWorkoutLookup\\(\\(\\)=>\\s*\\(Array\\.isArray\\(d\\.exercises\\)\\?d\\.exercises:\\[\\]\\)\\.map\\(/);
  assert.match(source, /const sessions=workoutLookupScope\\?\\(workoutLookupScope\\.sessions\\?\\?=sorted\\(\\)\\):sorted\\(\\)/);
});
