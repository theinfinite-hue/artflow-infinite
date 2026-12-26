export const LIVING_FIELD_SCHEMA = 'artflow-organism-field-v1';
export const LIVING_FIELD_STORAGE_KEY = 'artflow-living-field';
export const MAX_SAVED_FORMS = 500;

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
        !record.type || record.type.length > 64) {
      skipped++;
      continue;
    }
    forms.push(record);
  }
  return { forms, skipped, savedAt: data.savedAt || null };
}
