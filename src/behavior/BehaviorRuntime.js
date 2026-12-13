/**
 * Behavior & Response Language foundation.
 *
 * Pure orchestration: domain adapters execute responses, while this runtime
 * evaluates events, applies safety rules, records outcomes, and remains usable
 * without Three.js, Web Audio, or DOM access.
 */

export class BehaviorRegistry {
  constructor(definitions = []) {
    this.definitions = new Map();
    definitions.forEach(definition => this.register(definition));
  }

  register(definition) {
    if (!definition?.id || !definition?.trigger?.type) {
      throw new TypeError('A behavior requires an id and trigger.type');
    }
    const current = this.definitions.get(definition.id);
    if (current && definition.version <= current.version) {
      throw new Error(`Behavior ${definition.id} must increase its version`);
    }
    this.definitions.set(definition.id, structuredClone(definition));
    return definition.id;
  }

  list() {
    return [...this.definitions.values()].map(definition => structuredClone(definition));
  }

  match(event) {
    return this.list().filter(definition =>
      definition.trigger.type === event?.type &&
      (!definition.trigger.action || definition.trigger.action === event.action)
    );
  }
}

export class BehaviorHistory {
  constructor(limit = 100) {
    this.limit = limit;
    this.entries = [];
  }

  add(entry) {
    this.entries.push({ ...entry, at: entry.at || Date.now() });
    if (this.entries.length > this.limit) this.entries.splice(0, this.entries.length - this.limit);
  }

  list() {
    return this.entries.map(entry => structuredClone(entry));
  }

  clear() {
    this.entries.length = 0;
  }
}

export class BehaviorSafety {
  constructor({ cooldownMs = 80, maxDepth = 4 } = {}) {
    this.cooldownMs = cooldownMs;
    this.maxDepth = maxDepth;
    this.lastByBehavior = new Map();
  }

  check(definition, context = {}) {
    if ((context.depth || 0) >= this.maxDepth) return { allowed: false, reason: 'depth-limit' };
    const last = this.lastByBehavior.get(definition.id) || 0;
    if (Date.now() - last < (definition.safety?.cooldownMs ?? this.cooldownMs)) {
      return { allowed: false, reason: 'cooldown' };
    }
    if (definition.safety?.requiresConfirmation && !context.confirmed) {
      return { allowed: false, reason: 'confirmation-required' };
    }
    this.lastByBehavior.set(definition.id, Date.now());
    return { allowed: true };
  }
}

export class BehaviorRuntime {
  constructor({ registry = new BehaviorRegistry(), adapters = {}, history = new BehaviorHistory(), safety = new BehaviorSafety() } = {}) {
    this.registry = registry;
    this.adapters = adapters;
    this.history = history;
    this.safety = safety;
  }

  dispatch(event, context = {}) {
    const matches = this.registry.match(event);
    const results = [];
    for (const definition of matches) {
      const safety = this.safety.check(definition, context);
      if (!safety.allowed) {
        this.history.add({ event, behaviorId: definition.id, status: 'blocked', reason: safety.reason });
        results.push({ behaviorId: definition.id, status: 'blocked', reason: safety.reason });
        continue;
      }

      const response = definition.responses || {};
      for (const [domain, payload] of Object.entries(response)) {
        const adapter = this.adapters[domain];
        if (typeof adapter === 'function') adapter(payload, { event, definition, context });
      }
      this.history.add({ event, behaviorId: definition.id, status: 'applied', response });
      results.push({ behaviorId: definition.id, status: 'applied', response });
    }
    return results;
  }
}
