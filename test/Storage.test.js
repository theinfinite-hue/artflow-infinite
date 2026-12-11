import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CURRENT_SCHEMA_VERSION,
  migrateStorageData,
  STORAGE_KEY,
  StorageQuotaError,
  StorageSchemaError,
  VersionedStorage
} from '../src/persistence/Storage.js';

class MemoryStorage {
  constructor(entries = {}) {
    this.values = new Map(Object.entries(entries));
    this.writeError = null;
  }

  get length() {
    return this.values.size;
  }

  key(index) {
    return Array.from(this.values.keys())[index] ?? null;
  }

  getItem(key) {
    return this.values.get(key) ?? null;
  }

  setItem(key, value) {
    if (this.writeError) throw this.writeError;
    this.values.set(key, String(value));
  }
}

test('migrates schema v0 entries into the current schema without changing values', () => {
  const entries = {
    'artflow-infinite-preset': { name: 'Evening study' },
    'artflow-living-field': { forms: [{ id: 'org-1' }] },
    'artflow-lang-org-1': { firstSpawn: { signal: 'heartbeat' } }
  };

  assert.deepEqual(migrateStorageData({ schemaVersion: 0, entries }), {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    entries
  });
});

test('rejects malformed envelopes and schemas newer than this app', () => {
  assert.throws(() => migrateStorageData({ schemaVersion: 0 }), StorageSchemaError);
  assert.throws(() => migrateStorageData({ schemaVersion: 0, entries: [] }), StorageSchemaError);
  assert.throws(() => migrateStorageData({ schemaVersion: -1, entries: {} }), StorageSchemaError);
  assert.throws(
    () => migrateStorageData({ schemaVersion: CURRENT_SCHEMA_VERSION + 1, entries: {} }),
    /newer than this app supports/
  );
});

test('imports existing legacy keys into a versioned envelope and retains originals', () => {
  const legacyPreset = JSON.stringify({ name: 'Legacy session' });
  const legacyField = JSON.stringify({ forms: [{ id: 'legacy-form' }] });
  const legacyLexicon = JSON.stringify({ firstSpawn: { signal: 'scalePulse' } });
  const backing = new MemoryStorage({
    'artflow-infinite-preset': legacyPreset,
    'artflow-living-field': legacyField,
    'artflow-lang-org-7': legacyLexicon,
    unrelated: 'leave-me-alone'
  });
  const storage = new VersionedStorage(backing);

  assert.equal(JSON.parse(storage.getItem('artflow-infinite-preset')).name, 'Legacy session');
  assert.deepEqual(JSON.parse(storage.getItem('artflow-living-field')), {
    forms: [{ id: 'legacy-form' }]
  });
  assert.deepEqual(JSON.parse(storage.getItem('artflow-lang-org-7')), {
    firstSpawn: { signal: 'scalePulse' }
  });

  const envelope = JSON.parse(backing.getItem(STORAGE_KEY));
  assert.equal(envelope.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.equal(backing.getItem('artflow-infinite-preset'), legacyPreset);
  assert.equal(backing.getItem('artflow-living-field'), legacyField);
  assert.equal(backing.getItem('artflow-lang-org-7'), legacyLexicon);
  assert.equal(backing.getItem('unrelated'), 'leave-me-alone');
});

test('migrates a persisted v0 envelope and writes the new schema', () => {
  const backing = new MemoryStorage({
    [STORAGE_KEY]: JSON.stringify({
      schemaVersion: 0,
      entries: { 'artflow-infinite-preset': { name: 'Saved v0' } }
    })
  });
  const storage = new VersionedStorage(backing);

  assert.deepEqual(JSON.parse(storage.getItem('artflow-infinite-preset')), { name: 'Saved v0' });
  assert.equal(JSON.parse(backing.getItem(STORAGE_KEY)).schemaVersion, CURRENT_SCHEMA_VERSION);
});

test('keeps a persisted v0 envelope readable when quota blocks its schema upgrade', () => {
  const backing = new MemoryStorage({
    [STORAGE_KEY]: JSON.stringify({
      schemaVersion: 0,
      entries: { 'artflow-infinite-preset': { name: 'Keep v0 readable' } }
    })
  });
  backing.writeError = Object.assign(new Error('disk full'), { name: 'QuotaExceededError' });
  const storage = new VersionedStorage(backing);

  assert.deepEqual(JSON.parse(storage.getItem('artflow-infinite-preset')), {
    name: 'Keep v0 readable'
  });
  assert.equal(JSON.parse(backing.getItem(STORAGE_KEY)).schemaVersion, 0);
});

test('persists and reloads values through the versioned envelope', () => {
  const backing = new MemoryStorage();
  const first = new VersionedStorage(backing);
  first.setItem('artflow-living-field', JSON.stringify({ forms: [{ id: 'org-9' }] }));

  const second = new VersionedStorage(backing);
  assert.deepEqual(JSON.parse(second.getItem('artflow-living-field')), {
    forms: [{ id: 'org-9' }]
  });
  assert.equal(JSON.parse(backing.getItem(STORAGE_KEY)).schemaVersion, CURRENT_SCHEMA_VERSION);
});

test('reports quota failures and throws a typed error', () => {
  const backing = new MemoryStorage();
  const reported = [];
  backing.writeError = Object.assign(new Error('disk full'), { name: 'QuotaExceededError' });
  const storage = new VersionedStorage(backing, (error) => reported.push(error));

  assert.throws(() => storage.setItem('artflow-infinite-preset', '{}'), StorageQuotaError);
  assert.equal(reported.length, 1);
  assert.match(reported[0].message, /storage is full/i);
});

test('keeps legacy values readable when quota prevents migration', () => {
  const legacy = JSON.stringify({ name: 'Keep me' });
  const reported = [];
  const backing = new MemoryStorage({ 'artflow-infinite-preset': legacy });
  backing.writeError = Object.assign(new Error('disk full'), { name: 'QuotaExceededError' });
  const storage = new VersionedStorage(backing, (error) => reported.push(error));

  assert.deepEqual(JSON.parse(storage.getItem('artflow-infinite-preset')), { name: 'Keep me' });
  assert.deepEqual(JSON.parse(storage.getItem('artflow-infinite-preset')), { name: 'Keep me' });
  assert.equal(backing.getItem('artflow-infinite-preset'), legacy);
  assert.equal(backing.getItem(STORAGE_KEY), null);
  assert.equal(reported.length, 1);
  assert.ok(reported[0] instanceof StorageQuotaError);
});

test('persists keys that would otherwise mutate an entries object prototype', () => {
  const storage = new VersionedStorage(new MemoryStorage());

  storage.setItem('__proto__', JSON.stringify({ retained: true }));

  assert.deepEqual(JSON.parse(storage.getItem('__proto__')), { retained: true });
});

test('reports corrupt legacy JSON instead of silently dropping it', () => {
  const backing = new MemoryStorage({ 'artflow-infinite-preset': '{broken' });
  const reported = [];
  const storage = new VersionedStorage(backing, (error) => reported.push(error));

  assert.throws(() => storage.getItem('artflow-infinite-preset'), StorageSchemaError);
  assert.equal(reported.length, 1);
  assert.match(reported[0].message, /legacy value/i);
});
