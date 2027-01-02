import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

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

test('startSession prepares exercises with one history filter/sort and restores correct previous values', () => {
  const start = source.indexOf('async function startSession(routine,day,options={})');
  const end = source.indexOf('\n// R9:', start);
  assert.ok(start >= 0 && end > start, 'startSession must remain discoverable');
  assert.match(source.slice(start, end), /exercises:prepareWorkoutExercises\(d\.exercises,dobleJRank\(routine\)>0,db\.settings\.unit\)/);

  const latestStart = source.indexOf('function latestFor(ex){');
  const helperStart = source.indexOf('function prepareWorkoutExercises(');
  const helperEnd = source.indexOf('\nfunction addedSetReference', helperStart);
  const lookupStart = source.indexOf('function withWorkoutLookup(renderView){');
  const lookupEnd = source.indexOf('\nfunction workoutIndexedCatalogMatch', lookupStart);
  assert.ok(latestStart >= 0 && helperStart > latestStart && helperEnd > helperStart);
  assert.ok(lookupStart >= 0 && lookupEnd > lookupStart);

  const latest = source.slice(latestStart, helperStart);
  const helper = source.slice(helperStart, helperEnd);
  const lookup = source.slice(lookupStart, lookupEnd);
  let filterCalls = 0;
  let sortCalls = 0;
  const history = [
    { status: 'completed', completedAt: '2026-12-01T10:00:00Z', weightUnit: 'kg', exercises: [
      { exerciseId: 'press', sets: [{ completed: true, weight: 35, reps: 10 }] },
      { exerciseId: 'row', sets: [{ completed: true, weight: 30, reps: 12 }] }
    ]},
    { status: 'completed', completedAt: '2026-12-10T10:00:00Z', weightUnit: 'kg', exercises: [
      { exerciseId: 'press', sets: [
        { completed: true, type: 'normal', assistance: 0, weight: 40, reps: 8 },
        { completed: true, type: 'normal', assistance: 0, weight: 42.5, reps: 6 }
      ]},
      { exerciseId: 'row', sets: [
        { completed: true, type: 'normal', assistance: 0, weight: 32, reps: 10 },
        { completed: true, type: 'normal', assistance: 0, weight: 34, reps: 8 }
      ]}
    ]}
  ];
  const nativeFilter = Array.prototype.filter;
  history.filter = function(predicate) {
    filterCalls++;
    const result = nativeFilter.call(this, predicate);
    const nativeSort = result.sort;
    result.sort = function(compare) { sortCalls++; return nativeSort.call(this, compare); };
    return result;
  };
  const context = {
    db: { sessions: history, library: [], activeSession: null },
    matchedCatalogExercise: () => null,
    GymTraining: { plannedSetCount: exercise => Number(exercise.sets) },
    GymStats: { weightFor: value => value },
    uid: (() => { let n = 0; return () => 'synthetic-' + (++n); })(),
    Date, Map, WeakMap, JSON
  };
  const prepare = vm.runInNewContext(
    'let workoutLookupScope=null;\n' + lookup + '\n' + latest + '\n' + helper + '\nprepareWorkoutExercises',
    context
  );
  const exercises = prepare([
    { id: 'routine-press', exerciseId: 'press', name: 'Press', metric: 'reps', sets: 2 },
    { id: 'routine-row', exerciseId: 'row', name: 'Remo', metric: 'reps', sets: 2 }
  ], false, 'kg');

  assert.equal(filterCalls, 1, 'the completed history must be filtered once per workout start');
  assert.equal(sortCalls, 1, 'the completed history must be sorted once per workout start');
  assert.deepEqual(JSON.parse(JSON.stringify(exercises.map(ex => ex.sets.map(set => [set.weight, set.reps])))), [
    [[40, 8], [42.5, 6]],
    [[32, 10], [34, 8]]
  ]);
  assert.ok(exercises.every(ex => ex.sets.every(set => set.completed === false)));
  assert.equal(history.length, 2, 'synthetic history remains unchanged');
});

test('discarding an active workout clears only the draft and never creates a backup', async () => {
  const start = source.indexOf('async function discardActiveWorkout(){');
  const end = source.indexOf('\nasync function startFreeWorkout', start);
  assert.ok(start >= 0 && end > start);
  let saveArgs = null;
  const history = [{ id: 'saved-history', status: 'completed' }];
  const context = {
    db: { activeSession: { id: 'temporary-draft' }, sessions: history },
    volatileWorkoutSession: false,
    recoveryReadOnly: false,
    confirm: () => true,
    alert: message => { context.alertMessage = message; },
    save: async (...args) => { saveArgs = args; throw new Error('synthetic storage failure'); }, console: { warn() {} }
  };
  const discard = vm.runInNewContext(source.slice(start, end) + '\ndiscardActiveWorkout', context);
  assert.equal(await discard(), true);
  assert.equal(context.db.activeSession, null);
  assert.equal(context.volatileWorkoutSession, false);
  assert.match(context.alertMessage, /Entrenamiento descartado/);
  assert.deepEqual(JSON.parse(JSON.stringify(context.db.sessions)), history);
  assert.deepEqual(saveArgs, [], 'discard saves without requesting a backup');
});
