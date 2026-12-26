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
  assert.equal(decoded.forms[0].id, record.id);
  assert.equal(decoded.forms[0].type, record.type);
  assert.equal(decoded.forms[0].energy, record.energy);
  assert.equal(decoded.forms[0].memory.length, 16);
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

test('normalizes incomplete and non-finite organism state', () => {
  const decoded = decodeLivingField(JSON.stringify({
    schema: LIVING_FIELD_SCHEMA,
    forms: [{ id: 'safe', type: 'orb', energy: 99, mood: NaN, memory: [], position: { x: 1, y: 2 } }]
  }));
  const form = decoded.forms[0];
  assert.equal(form.type, 'sphere');
  assert.equal(form.energy, 1.2);
  assert.equal(form.mood, 0);
  assert.equal(form.memory.length, 16);
  assert.deepEqual(form.position, null);
});

test('rejects unsupported shape types and normalizes unsafe colors', () => {
  const decoded = decodeLivingField(JSON.stringify({
    schema: LIVING_FIELD_SCHEMA,
    forms: [
      { id: 'supported', type: 'sphere', color1: 'url(javascript:alert(1))', color2: '#12abEF' },
      { id: 'unsupported', type: 'unknown-shape' }
    ]
  }));
  assert.equal(decoded.forms.length, 1);
  assert.equal(decoded.skipped, 1);
  assert.equal(decoded.forms[0].color1, '#37e5ef');
  assert.equal(decoded.forms[0].color2, '#12abEF');
});

test('caps stored organism count to a bounded value', () => {
  const records = Array.from({ length: 505 }, (_, i) => ({ id: String(i), type: 'orb' }));
  const decoded = decodeLivingField(JSON.stringify({ schema: LIVING_FIELD_SCHEMA, forms: records }));
  assert.equal(decoded.forms.length, 500);
  assert.equal(decoded.skipped, 5);
});
