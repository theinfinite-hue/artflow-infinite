export const STORAGE_KEY = 'artflow-infinite-storage';
export const CURRENT_SCHEMA_VERSION = 1;

const LEGACY_KEYS = new Set(['artflow-infinite-preset', 'artflow-living-field']);

export class StorageSchemaError extends Error {
  constructor(message) {
    super(message);
    this.name = 'StorageSchemaError';
  }
}

export class StorageQuotaError extends Error {
  constructor(message, cause) {
    super(message, { cause });
    this.name = 'StorageQuotaError';
  }
}

function isQuotaExceeded(error) {
  return error?.name === 'QuotaExceededError' || error?.code === 22 || error?.code === 1014;
}

function migrateV0ToV1(data) {
  return {
    schemaVersion: 1,
    entries: { ...(data.entries || {}) }
  };
}

const migrations = [migrateV0ToV1];

export function migrateStorageData(data) {
  if (
    !data ||
    !Number.isInteger(data.schemaVersion) ||
    data.schemaVersion < 0 ||
    !data.entries ||
    typeof data.entries !== 'object' ||
    Array.isArray(data.entries)
  ) {
    throw new StorageSchemaError('Stored data does not have a valid schema envelope.');
  }
  if (data.schemaVersion > CURRENT_SCHEMA_VERSION) {
    throw new StorageSchemaError(`Storage schema ${data.schemaVersion} is newer than this app supports.`);
  }

  let migrated = data;
  while (migrated.schemaVersion < CURRENT_SCHEMA_VERSION) {
    const migration = migrations[migrated.schemaVersion];
    if (!migration) throw new StorageSchemaError(`No migration exists for schema ${migrated.schemaVersion}.`);
    migrated = migration(migrated);
  }
  return migrated;
}

export class VersionedStorage {
  constructor(storage, onError = () => {}) {
    this.storage = storage;
    this.onError = onError;
    this.migrationWriteBlocked = false;
  }

  _report(error) {
    const reported = isQuotaExceeded(error)
      ? new StorageQuotaError('Browser storage is full. Export your work or clear space, then try again.', error)
      : error;
    this.onError(reported);
    return reported;
  }

  _write(data) {
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      throw this._report(error);
    }
  }

  _writeMigration(data) {
    if (this.migrationWriteBlocked) return;
    try {
      this._write(data);
    } catch (error) {
      if (!(error instanceof StorageQuotaError)) throw error;
      this.migrationWriteBlocked = true;
    }
  }

  _legacyEntries() {
    const entries = {};
    try {
      for (let index = 0; index < this.storage.length; index += 1) {
        const key = this.storage.key(index);
        if (!key || (!LEGACY_KEYS.has(key) && !key.startsWith('artflow-lang-'))) continue;
        const raw = this.storage.getItem(key);
        if (raw !== null) {
          try {
            entries[key] = JSON.parse(raw);
          } catch (error) {
            throw new StorageSchemaError(`Legacy value for "${key}" is not valid JSON: ${error.message}`);
          }
        }
      }
    } catch (error) {
      throw this._report(error);
    }
    return entries;
  }

  _read() {
    let raw;
    try {
      raw = this.storage.getItem(STORAGE_KEY);
    } catch (error) {
      throw this._report(error);
    }

    if (raw === null) {
      const entries = this._legacyEntries();
      const data = migrateStorageData({ schemaVersion: 0, entries });
      if (Object.keys(entries).length) this._writeMigration(data);
      return data;
    }

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      throw this._report(new StorageSchemaError(`Stored data is not valid JSON: ${error.message}`));
    }

    let migrated;
    try {
      migrated = migrateStorageData(parsed);
    } catch (error) {
      throw this._report(error);
    }
    if (migrated.schemaVersion !== parsed.schemaVersion) this._writeMigration(migrated);
    return migrated;
  }

  getItem(key) {
    const data = this._read();
    return Object.hasOwn(data.entries, key) ? JSON.stringify(data.entries[key]) : null;
  }

  setItem(key, value) {
    let parsed;
    try {
      parsed = JSON.parse(value);
    } catch (error) {
      throw new TypeError(`Storage value for "${key}" must be valid JSON: ${error.message}`);
    }
    const data = this._read();
    Object.defineProperty(data.entries, key, {
      configurable: true,
      enumerable: true,
      value: parsed,
      writable: true
    });
    this._write(data);
  }
}

let configuredStorage;

export function configureStorage(storage) {
  configuredStorage = storage;
}

export function getStorage() {
  if (!configuredStorage) {
    configureStorage(new VersionedStorage(globalThis.localStorage));
  }
  return configuredStorage;
}
