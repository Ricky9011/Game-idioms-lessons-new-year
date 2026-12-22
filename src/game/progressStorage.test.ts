import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearSessionProgress,
  getProgressStorageKey,
  hasSavedProgress,
  readSessionProgress,
  sanitizeSavedProgress,
  writeSessionProgress,
  type SavedSessionProgress,
} from './progressStorage';
import { createInitialFixedMap } from './globeState';

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

const DEFAULT_NAMES = ['Mateo', 'Sofía', 'Diego', 'Valentina'];

test('getProgressStorageKey isolates editions and languages cleanly', () => {
  const globalEs = getProgressStorageKey('fluff_global', 'es');
  const globalPt = getProgressStorageKey('fluff_global', 'pt');
  const globalEn = getProgressStorageKey('fluff_global', 'en');
  const englishOnlyEn = getProgressStorageKey('fluff_english', 'en');

  assert.notEqual(globalEs, globalPt);
  assert.notEqual(globalEs, globalEn);
  assert.notEqual(globalEn, englishOnlyEn);
  assert.match(globalEs, /fluff_global.*es/);
});

test('writeSessionProgress and readSessionProgress round-trip state accurately', () => {
  const storage = new MemoryStorage();
  const fixed = createInitialFixedMap();
  fixed[1] = true;
  fixed[3] = true;

  const snapshot: SavedSessionProgress = {
    version: 1,
    lang: 'es',
    fixed,
    activeStudentIndex: 1,
    awardedIndices: [0],
    participantCount: 2,
    names: ['Lucas', 'Emma', 'Diego', 'Valentina'],
    updatedAt: 1700000000000,
  };

  writeSessionProgress(storage, 'fluff_global', snapshot);
  const loaded = readSessionProgress(storage, 'fluff_global', 'es', DEFAULT_NAMES);
  assert.ok(loaded);
  assert.equal(loaded.lang, 'es');
  assert.equal(loaded.fixed[1], true);
  assert.equal(loaded.fixed[2], false);
  assert.equal(loaded.fixed[3], true);
  assert.equal(loaded.participantCount, 2);
  assert.equal(loaded.activeStudentIndex, 1);
  assert.deepEqual(loaded.awardedIndices, [0]);
  assert.deepEqual(loaded.names.slice(0, 2), ['Lucas', 'Emma']);
  assert.equal(hasSavedProgress(loaded), true);

  // Other language remains isolated
  assert.equal(readSessionProgress(storage, 'fluff_global', 'pt', DEFAULT_NAMES), null);
});

test('sanitizeSavedProgress clamps out-of-range values and handles corrupt inputs', () => {
  assert.equal(sanitizeSavedProgress(null, 'en', DEFAULT_NAMES), null);
  assert.equal(sanitizeSavedProgress('corrupt', 'en', DEFAULT_NAMES), null);
  assert.equal(sanitizeSavedProgress([], 'en', DEFAULT_NAMES), null);

  const sanitized = sanitizeSavedProgress(
    {
      fixed: { '1': 1, '4': true, '99': true },
      participantCount: 99,
      activeStudentIndex: 10,
      awardedIndices: [-1, 0, 0, 2, 7, 'bad'],
      names: ['Ana'],
      updatedAt: Number.NaN,
    },
    'pt',
    DEFAULT_NAMES
  );

  assert.ok(sanitized);
  assert.equal(sanitized.participantCount, 4);
  assert.equal(sanitized.activeStudentIndex, 0);
  assert.deepEqual(sanitized.awardedIndices, [0, 2]);
  assert.equal(sanitized.fixed[1], true);
  assert.equal(sanitized.fixed[4], true);
  assert.equal(sanitized.fixed[2], false);
  assert.equal(sanitized.names[0], 'Ana');
  assert.equal(sanitized.names.length, 4);
});

test('readSessionProgress ignores corrupt JSON and clearSessionProgress removes entry', () => {
  const storage = new MemoryStorage();
  const key = getProgressStorageKey('fluff_global', 'es');
  storage.setItem(key, '{not valid json');
  assert.equal(readSessionProgress(storage, 'fluff_global', 'es', DEFAULT_NAMES), null);

  const emptySnapshot: SavedSessionProgress = {
    version: 1,
    lang: 'es',
    fixed: createInitialFixedMap(),
    activeStudentIndex: 0,
    awardedIndices: [],
    participantCount: 4,
    names: [...DEFAULT_NAMES],
    updatedAt: Date.now(),
  };
  assert.equal(hasSavedProgress(emptySnapshot), false);

  emptySnapshot.fixed[6] = true;
  writeSessionProgress(storage, 'fluff_global', emptySnapshot);
  assert.equal(hasSavedProgress(readSessionProgress(storage, 'fluff_global', 'es', DEFAULT_NAMES)), true);

  clearSessionProgress(storage, 'fluff_global', 'es');
  assert.equal(readSessionProgress(storage, 'fluff_global', 'es', DEFAULT_NAMES), null);
});
