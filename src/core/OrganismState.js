// Pure organism state contract and reducer.
// This module has no DOM, WebGL, storage, or audio dependencies.

export const ORGANISM_STATE_VERSION = 1;
const clamp = (value, min, max) => Math.max(min, Math.min(max, Number(value) || 0));
const finite = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;

export function createOrganismState({
  type = 'icosahedron',
  name = '',
  organismId,
  createdAt = new Date().toISOString(),
  color1 = '#37e5ef',
  color2 = '#f04a9a',
  seed = 0
} = {}) {
  if (typeof organismId !== 'string' || !organismId) throw new Error('organismId is required');
  return {
    identity: Object.freeze({ organismId, createdAt, name: String(name).slice(0, 48) }),
    state: {
      type: String(type),
      age: 0,
      energy: 0.55,
      mood: 0,
      memory: Array.from({ length: 16 }, (_, index) => ((seed + index * 17) % 100) / 1000),
      lineage: [],
      color1,
      color2,
      baseScale: 1,
      autonomy: 0.35,
      position: { x: 0, y: 0, z: 0 }
    },
    metadata: {
      schema: 'artflow-organism',
      version: ORGANISM_STATE_VERSION,
      lastSavedAt: null
    }
  };
}

export function snapshotOrganism(organism) {
  return typeof structuredClone === 'function' ? structuredClone(organism) : JSON.parse(JSON.stringify(organism));
}

export function reduceOrganism(previous, event, context = {}) {
  if (!previous || !previous.identity?.organismId || !previous.state) throw new Error('Invalid organism state');
  if (!event || typeof event.type !== 'string') throw new Error('Invalid organism event');
  const next = snapshotOrganism(previous);
  const state = next.state;
  switch (event.type) {
    case 'organism/rename':
      next.identity.name = String(event.name ?? '').trim().slice(0, 48);
      break;
    case 'organism/interact': {
      const intensity = clamp(event.intensity ?? 0.5, 0, 1);
      state.energy = clamp(state.energy + intensity * 0.15, 0, 1.2);
      state.mood = clamp(state.mood + (finite(context.random, 0.5) - 0.3) * 0.2, -1, 1);
      break;
    }
    case 'organism/set-color':
      if (typeof event.color1 === 'string') state.color1 = event.color1;
      if (typeof event.color2 === 'string') state.color2 = event.color2;
      break;
    case 'organism/set-position':
      for (const axis of ['x', 'y', 'z']) state.position[axis] = finite(event.position?.[axis], state.position[axis]);
      break;
    case 'organism/set-scale':
      state.baseScale = clamp(event.baseScale, 0.05, 8);
      break;
    case 'organism/tick': {
      const dt = clamp(event.dt, 0, 1);
      const bands = event.bands || {};
      state.age += dt;
      const target = 0.35 + clamp(bands.bass, 0, 1) * 0.5 + Math.sin(state.age * 0.07) * 0.08;
      state.energy += (target - state.energy) * 0.04;
      state.mood = clamp(state.mood + (clamp(bands.mid, 0, 1) - 0.3) * 0.01, -1, 1);
      break;
    }
    case 'organism/reset-memory':
      state.memory = Array.from({ length: 16 }, () => 0);
      break;
    default:
      throw new Error(`Unknown organism event: ${event.type}`);
  }
  return next;
}
