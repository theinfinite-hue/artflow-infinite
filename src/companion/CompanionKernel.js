/**
 * Shared runtime for the one living companion: identity, lived context,
 * embodied events, reasoning adapters and capabilities.
 * No model provider is assumed or simulated by this module.
 */
const MEMORY_KEY = 'artflow-companion-memory-v1';
const RECORD_TYPES = new Set(['project_note','decision','artifact','milestone','conversation_summary']);
const RISK_LEVELS = new Set(['observation','local','external','destructive']);
const APPROVAL_RISKS = new Set(['external','destructive']);
function safeParse(value, fallback) { try { return value ? JSON.parse(value) : fallback; } catch { return fallback; } }

/** Explicit project continuity, deliberately separate from organism lexicons. */
export class CompanionMemoryStore {
  constructor({ storage = globalThis.localStorage, maxRecords = 500 } = {}) {
    this.storage = storage || null;
    this.maxRecords = Math.max(25, Number(maxRecords) || 500);
    this.projects = [];
    this.records = [];
    this.load();
  }
  load() {
    if (!this.storage) return;
    const saved = safeParse(this.storage.getItem(MEMORY_KEY), null);
    if (!saved || saved.schema !== 'artflow-companion-memory-v1') return;
    this.projects = Array.isArray(saved.projects) ? saved.projects : [];
    this.records = Array.isArray(saved.records) ? saved.records.slice(-this.maxRecords) : [];
  }
  save() {
    if (!this.storage) return false;
    try {
      this.storage.setItem(MEMORY_KEY, JSON.stringify({
        schema: 'artflow-companion-memory-v1',
        updatedAt: new Date().toISOString(),
        projects: this.projects,
        records: this.records.slice(-this.maxRecords)
      }));
      return true;
    } catch { return false; }
  }
  createProject({ id, title, description = '' } = {}) {
    const projectId = String(id || '').trim();
    const projectTitle = String(title || '').trim();
    if (!projectId || !projectTitle) throw new TypeError('Project id and title are required.');
    const existing = this.projects.find(project => project.id === projectId);
    if (existing) return { ...existing };
    const now = new Date().toISOString();
    const project = { id: projectId, title: projectTitle, description: String(description), createdAt: now, updatedAt: now };
    this.projects.push(project);
    this.save();
    return { ...project };
  }
  record({ projectId = null, type, content, metadata = {} } = {}) {
    if (!RECORD_TYPES.has(type)) throw new TypeError('Unsupported companion memory record type.');
    const text = String(content || '').trim();
    if (!text) throw new TypeError('Memory content cannot be empty.');
    if (projectId && !this.projects.some(project => project.id === projectId)) throw new Error('Project does not exist.');
    const item = {
      id: 'mem_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8),
      projectId, type, content: text,
      metadata: metadata && typeof metadata === 'object' ? metadata : {},
      createdAt: new Date().toISOString()
    };
    this.records.push(item);
    this.records = this.records.slice(-this.maxRecords);
    const project = this.projects.find(entry => entry.id === projectId);
    if (project) project.updatedAt = item.createdAt;
    this.save();
    return { ...item };
  }
  listProjects() { return this.projects.map(project => ({ ...project })); }
  listRecords(projectId = null) {
    return this.records.filter(item => projectId === null || item.projectId === projectId)
      .map(item => ({ ...item, metadata: { ...item.metadata } }));
  }
  summary() {
    return {
      projectCount: this.projects.length,
      recordCount: this.records.length,
      recordTypes: [...new Set(this.records.map(item => item.type))],
      persistence: this.storage ? 'local' : 'memory-only'
    };
  }
}

/** Provider-neutral registry; executable handlers never appear in list metadata. */
export class CapabilityRegistry {
  constructor() { this.capabilities = new Map(); }
  register({ id, title, description = '', domain = 'general', risk = 'observation', available = true, handler } = {}) {
    const key = String(id || '').trim();
    if (!/^[a-z][a-z0-9._-]{1,79}$/.test(key)) throw new TypeError('Capability id must be a stable lowercase identifier.');
    if (this.capabilities.has(key)) throw new Error('Capability already registered: ' + key);
    if (!String(title || '').trim()) throw new TypeError('Capability title is required.');
    if (!RISK_LEVELS.has(risk)) throw new TypeError('Unsupported capability risk level.');
    if (typeof handler !== 'function') throw new TypeError('Capability handler must be a function.');
    this.capabilities.set(key, { id: key, title: String(title).trim(), description: String(description),
      domain: String(domain), risk, available: Boolean(available), handler });
    return this.describe(key);
  }
  setAvailable(id, available) {
    const capability = this.capabilities.get(id);
    if (!capability) return false;
    capability.available = Boolean(available);
    return true;
  }
  get(id) { return this.capabilities.get(id) || null; }
  list() {
    return [...this.capabilities.values()].map(({ handler, ...item }) => ({
      ...item, requiresApproval: APPROVAL_RISKS.has(item.risk)
    }));
  }
  describe(id) { return this.list().find(item => item.id === id) || null; }
  async execute(id, input, { approval = null, context = {}, signal } = {}) {
    const capability = this.capabilities.get(id);
    if (!capability) return { status: 'not_found', capabilityId: id };
    if (!capability.available) return { status: 'unavailable', capabilityId: id };
    if (APPROVAL_RISKS.has(capability.risk) &&
        !(approval?.approved === true && approval?.capabilityId === id)) {
      return { status: 'approval_required', capabilityId: id, risk: capability.risk };
    }
    try {
      const result = await capability.handler(Object.freeze({ input, context, signal }));
      return { status: 'success', capabilityId: id, result };
    } catch (error) {
      return { status: 'error', capabilityId: id,
        error: { name: error?.name || 'Error', message: error?.message || 'Capability failed.' } };
    }
  }
}

/**
 * A/B/C compose here as dimensions of one system. Environmental observations
 * are ephemeral by default; only explicit project records enter memory.
 */
export class CompanionKernel {
  constructor({ getOrganisms = () => [], memory = new CompanionMemoryStore(),
    capabilities = new CapabilityRegistry(), planner = null } = {}) {
    this.getOrganisms = getOrganisms;
    this.memory = memory;
    this.capabilities = capabilities;
    this.planner = typeof planner === 'function' ? planner : null;
    this.listeners = new Set();
  }
  getStatus() {
    return {
      identity: 'living-companion',
      embodiment: 'living-forms',
      reasoning: this.planner ? 'available' : 'not_configured',
      orchestration: this.capabilities.list().length ? 'registered-capabilities' : 'no-capabilities-registered',
      memory: this.memory.summary()
    };
  }
  snapshot() {
    const organisms = (this.getOrganisms() || []).map(form => ({
      id: form.id, type: form.type, age: form.age, energy: form.energy,
      mood: form.mood, autonomy: form.autonomy, hasPrivateLanguage: Boolean(form.language)
    }));
    return { status: this.getStatus(), organisms, projects: this.memory.listProjects(), capabilities: this.capabilities.list() };
  }
  subscribe(listener) {
    if (typeof listener !== 'function') throw new TypeError('Listener must be a function.');
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  observe(event) {
    if (!event || typeof event.type !== 'string' || !event.type.trim()) throw new TypeError('Observed event requires a type.');
    const observation = Object.freeze({
      type: event.type,
      intensity: Math.max(0, Math.min(1, Number(event.intensity ?? 0.5))),
      source: String(event.source || 'environment'),
      occurredAt: event.occurredAt || new Date().toISOString()
    });
    for (const listener of this.listeners) {
      try { listener(observation); } catch (error) { console.error('[Companion] Observer failed:', error); }
    }
    return observation;
  }
  async planIntent(text, context = {}) {
    const intent = String(text || '').trim();
    if (!intent) return { status: 'invalid_intent', message: 'Describe what you want to accomplish.' };
    if (!this.planner) return {
      status: 'planner_not_configured', intent,
      message: 'No reasoning provider is connected. Your companion and local capabilities remain available.'
    };
    try {
      const plan = await this.planner({ intent, context, companion: this.snapshot() });
      return { status: 'planned', intent, plan };
    } catch (error) {
      return { status: 'planning_error', intent, message: error?.message || 'The configured planner could not complete this request.' };
    }
  }
  executeCapability(id, input, options = {}) { return this.capabilities.execute(id, input, options); }
}
