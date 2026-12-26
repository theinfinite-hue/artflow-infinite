import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeLivingField,
  encodeLivingField,
  LIVING_FIELD_SCHEMA
} from '../src/visual/LivingFieldStore.js';

test('round trips saved organism records and schema metadata', () => {
  const record = { id: 'org-a', type: 'flower', energy: 0.8 };
  const raw = encodeLivingField([{ toJSON: () => record }], '2026-01-01T00:00:00.000Z');
  const decoded = decodeLivingField(raw);
  assert.equal(decoded.forms.length, 1);
  assert.deepEqual(decoded.forms[0], record);
  assert.equal(decoded.savedAt, '2026-01-01T00:00:00.000Z');
});

test('rejects unknown schema and malformed records', () => {
  assert.throws(() => decodeLivingField(JSON.stringify({ schema: 'future', forms: [] })));
  const decoded = decodeLivingField(JSON.stringify({
    schema: LIVING_FIELD_SCHEMA,
    forms: [null, {}, { id: 'ok', type: 'flower' }]
  }));
  assert.equal(decoded.forms.length, 1);
  assert.equal(decoded.skipped, 2);
});

test('caps stored organism count to a bounded value', () => {
  const records = Array.from({ length: 505 }, (_, i) => ({ id: String(i), type: 'orb' }));
  const decoded = decodeLivingField(JSON.stringify({ schema: LIVING_FIELD_SCHEMA, forms: records }));
  assert.equal(decoded.forms.length, 500);
  assert.equal(decoded.skipped, 5);
});
