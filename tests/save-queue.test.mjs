import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const start = html.indexOf('function createGymSaveQueue(');
const end = html.indexOf('\nfunction updateGymSaveStatus', start);
assert.ok(start >= 0 && end > start, 'save queue helper is present');
const createGymSaveQueue = vm.runInNewContext(html.slice(start, end) + '; createGymSaveQueue', { setTimeout });

test('save queue serializes IndexedDB commits', async () => {
  const queue = createGymSaveQueue();
  const order = [];
  let active = 0, maxActive = 0;
  const first = queue.enqueue(async () => {
    active++; maxActive = Math.max(maxActive, active); order.push('first:start');
    await new Promise(resolve => setTimeout(resolve, 20));
    order.push('first:end'); active--;
  });
  const second = queue.enqueue(async () => {
    active++; maxActive = Math.max(maxActive, active); order.push('second:start');
    await new Promise(resolve => setTimeout(resolve, 5));
    order.push('second:end'); active--;
  });
  await Promise.all([first, second]);
  assert.equal(maxActive, 1);
  assert.deepEqual(order, ['first:start', 'first:end', 'second:start', 'second:end']);
  assert.equal(queue.pending, 0);
});

test('a failed save does not poison later queued saves and rollback is visible', async () => {
  const queue = createGymSaveQueue();
  let state = 'tentative', observed = null;
  const failed = queue.enqueue(async () => {
    await new Promise(resolve => setTimeout(resolve, 5));
    throw new Error('simulated IndexedDB failure');
  });
  const later = queue.enqueue(async () => { observed = state; return true; });
  await assert.rejects(failed, /simulated IndexedDB failure/);
  state = 'rolled-back';
  assert.equal(await later, true);
  assert.equal(observed, 'rolled-back');
});

test('pending count reflects queued saves and returns to zero', async () => {
  const counts = [];
  const queue = createGymSaveQueue(count => counts.push(count));
  const first = queue.enqueue(() => new Promise(resolve => setTimeout(resolve, 10)));
  const second = queue.enqueue(() => true);
  await Promise.all([first, second]);
  assert.deepEqual(counts, [1, 2, 1, 0]);
});

test('save is non-blocking and isolates protected routines from current while keeping workouts volatile', () => {
  assert.match(html, /async function save\(backup=false,releaseSnapshot=undefined,\{blockUI=false\}=\{\}\)/);
  assert.match(html, /if\(recoveryReadOnly\)\{showRecoveryReadOnlyBanner\(\);if\(saveProtectedRoutineOverlay\(\)\)return true;if\(canSaveVolatileWorkout\(\)\)return true;return false;\}/);
  assert.match(html, /function saveProtectedRoutineOverlay\(\)/);
  assert.match(html, /writeStored\(protectedRoutineOverlayKey,JSON\.stringify\(candidate\.routines\.filter\(r=>!r\.isTemplate\)\)\)/);
  assert.match(html, /function canSaveVolatileWorkout\(\)\{return recoveryReadOnly&&volatileWorkoutSession/);
  assert.match(html, /return gymSaveQueue\.enqueue\(async\(\)=>\{/);
  assert.match(html, /saveConflictPending=true/);
  assert.match(html, /commitGymState\(storeConnection,storeRevision,mergedRaw,\{backup:false\}\)/);
  assert.match(html, /if\(blockUI\)document\.body\.inert=true/);
  assert.doesNotMatch(html, /if\(saveBusy\)\{alert\('Hay un guardado en curso/);
});
