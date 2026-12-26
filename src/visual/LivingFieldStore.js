export const LIVING_FIELD_SCHEMA = 'artflow-organism-field-v1';
export const LIVING_FIELD_STORAGE_KEY = 'artflow-living-field';
export const MAX_SAVED_FORMS = 500;
export const LIVING_FORM_TYPES = Object.freeze(['metatron', 'flower', 'icosahedron', 'torus', 'merkabah', 'hypercube', 'sphere', 'box', 'octahedron', 'particles', 'orb']);

export function encodeLivingField(forms, savedAt = new Date().toISOString()) {
  if (!Array.isArray(forms)) throw new TypeError('Living forms must be an array');
  return JSON.stringify({
    schema: LIVING_FIELD_SCHEMA,
    savedAt,
    forms: forms.slice(0, MAX_SAVED_FORMS).map(form =>
      typeof form?.toJSON === 'function' ? form.toJSON() : form
    )
  });
}

export function decodeLivingField(raw) {
  const data = JSON.parse(raw);
  if (!data || data.schema !== LIVING_FIELD_SCHEMA || !Array.isArray(data.forms)) {
    throw new TypeError('Unsupported living-field format');
  }

  const forms = [];
  let skipped = Math.max(0, data.forms.length - MAX_SAVED_FORMS);
  for (const record of data.forms.slice(0, MAX_SAVED_FORMS)) {
    if (!record || typeof record.id !== 'string' || !record.id ||
        record.id.length > 128 || typeof record.type !== 'string' ||
        !record.type || record.type.length > 64 || !LIVING_FORM_TYPES.includes(record.type)) {
      skipped++;
      continue;
    }
    const finite = (value, fallback) => Number.isFinite(value) ? value : fallback;
    const memory = Array.isArray(record.memory) ? record.memory : [];
    const safeMemory = Array.from({ length: 16 }, (_, index) =>
      finite(memory[index], 0)
    );
    const position = record.position && Number.isFinite(record.position.x) &&
      Number.isFinite(record.position.y) && Number.isFinite(record.position.z)
      ? { x: record.position.x, y: record.position.y, z: record.position.z }
      : null;
    forms.push({
      ...record,
      type: record.type === 'orb' ? 'sphere' : record.type,
      born: finite(record.born, Date.now()),
      age: Math.max(0, finite(record.age, 0)),
      energy: Math.max(0, Math.min(1.2, finite(record.energy, 0.5))),
      mood: Math.max(-1, Math.min(1, finite(record.mood, 0))),
      memory: safeMemory,
      lineage: Array.isArray(record.lineage)
        ? record.lineage.filter(item => typeof item === 'string').slice(0, 128)
        : [],
      baseScale: Math.max(0.1, Math.min(4, finite(record.baseScale, 1))),
      autonomy: Math.max(0, Math.min(1, finite(record.autonomy, 0.35))),
      color1: typeof record.color1 === 'string' && /^#[0-9a-fA-F]{6}$/.test(record.color1)
        ? record.color1 : '#37e5ef',
      color2: typeof record.color2 === 'string' && /^#[0-9a-fA-F]{6}$/.test(record.color2)
        ? record.color2 : '#f04a9a',
      position
    });
  }
  return { forms, skipped, savedAt: data.savedAt || null };
}
