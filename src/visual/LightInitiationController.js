/** Deterministic, bounded scheduler for the L.I.G.H.T. initiation sequence. */
export const LIGHT_PHASES = Object.freeze([
  Object.freeze({ id: 'A', ratePerSecond: 10, size: 1, colorMode: 'white' }),
  Object.freeze({ id: 'B', ratePerSecond: 8, size: 1.25, colorMode: 'violet' }),
  Object.freeze({ id: 'C', ratePerSecond: 10, size: 1.1, colorMode: 'distinct' })
]);

const VALID_SOURCES = new Set(['charger', 'manual']);
const VALID_ACTIVE_STATES = new Set(['emitting', 'ready']);

function finitePositive(value, name) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(name + ' must be a finite positive number');
  }
}

export class LightInitiationController {
  constructor({
    phaseDurationMs = 314000,
    transitionDurationMs = 1200,
    visibleCapacity = 2400,
    readinessRatio = 0.72,
    phases = LIGHT_PHASES
  } = {}) {
    finitePositive(phaseDurationMs, 'phaseDurationMs');
    finitePositive(transitionDurationMs, 'transitionDurationMs');
    if (!Number.isInteger(visibleCapacity) || visibleCapacity < 1) {
      throw new RangeError('visibleCapacity must be a positive integer');
    }
    if (!Number.isFinite(readinessRatio) || readinessRatio <= 0 || readinessRatio > 1) {
      throw new RangeError('readinessRatio must be greater than 0 and at most 1');
    }
    if (!Array.isArray(phases) || phases.length !== 3
      || phases.some((phase) => !phase || !Number.isFinite(phase.ratePerSecond)
        || phase.ratePerSecond <= 0 || !Number.isFinite(phase.size) || phase.size <= 0
        || typeof phase.id !== 'string' || typeof phase.colorMode !== 'string')) {
      throw new TypeError('Exactly three valid emission phases are required');
    }

    this.phaseDurationMs = phaseDurationMs;
    this.transitionDurationMs = transitionDurationMs;
    this.visibleCapacity = visibleCapacity;
    this.readinessRatio = readinessRatio;
    this.readinessThreshold = Math.max(1, Math.ceil(visibleCapacity * readinessRatio));
    this.phases = phases.map((phase) => Object.freeze({ ...phase }));

    this.state = 'idle';
    this.triggerSource = null;
    this.triggerElapsedMs = 0;
    this.elapsedMs = 0;
    this.emissionRemainder = 0;
    this.totalEmitted = 0;
    this.totalDropped = 0;
    this.resumeState = 'emitting';
  }

  trigger(source = 'manual') {
    if (!VALID_SOURCES.has(source)) throw new TypeError('Trigger source must be charger or manual');
    if (this.state !== 'idle') return false;
    this.state = 'triggering';
    this.triggerSource = source;
    this.triggerElapsedMs = 0;
    return true;
  }

  pause() {
    if (!VALID_ACTIVE_STATES.has(this.state)) return false;
    this.resumeState = this.state;
    this.state = 'paused';
    return true;
  }

  resume() {
    if (this.state !== 'paused') return false;
    this.state = this.resumeState;
    return true;
  }

  beginShaping() {
    if (!VALID_ACTIVE_STATES.has(this.state) && this.state !== 'paused') return false;
    this.state = 'shaping';
    return true;
  }

  advance(deltaMs, activeParticleCount = 0) {
    if (!Number.isFinite(deltaMs) || deltaMs < 0) {
      throw new RangeError('deltaMs must be finite and non-negative');
    }
    if (!Number.isInteger(activeParticleCount) || activeParticleCount < 0) {
      throw new RangeError('activeParticleCount must be a non-negative integer');
    }

    const result = {
      state: this.state,
      burstComplete: false,
      becameReady: false,
      emitted: 0,
      dropped: 0,
      batches: []
    };
    if (deltaMs === 0 || this.state === 'idle' || this.state === 'paused'
      || this.state === 'shaping') {
      return this.withSnapshot(result);
    }

    let remainingMs = deltaMs;
    if (this.state === 'triggering') {
      const untilBurst = this.transitionDurationMs - this.triggerElapsedMs;
      const transitionStep = Math.min(remainingMs, untilBurst);
      this.triggerElapsedMs += transitionStep;
      remainingMs -= transitionStep;
      if (this.triggerElapsedMs >= this.transitionDurationMs) {
        this.state = 'emitting';
        result.burstComplete = true;
      } else {
        return this.withSnapshot(result);
      }
    }

    let spawnedThisFrame = 0;
    while (remainingMs > 0 && VALID_ACTIVE_STATES.has(this.state)) {
      const phaseIndex = Math.floor(this.elapsedMs / this.phaseDurationMs) % this.phases.length;
      const phaseElapsed = this.elapsedMs % this.phaseDurationMs;
      const stepMs = Math.min(remainingMs, this.phaseDurationMs - phaseElapsed);
      const phase = this.phases[phaseIndex];
      const accumulated = this.emissionRemainder + phase.ratePerSecond * stepMs / 1000;
      const due = Math.floor(accumulated + 1e-10);
      this.emissionRemainder = Math.max(0, accumulated - due);

      const capacityLeft = Math.max(0,
        this.visibleCapacity - activeParticleCount - spawnedThisFrame);
      const count = Math.min(due, capacityLeft);
      const dropped = due - count;
      if (count > 0) {
        result.batches.push({
          phase: phase.id,
          count,
          firstSequence: this.totalEmitted,
          size: phase.size,
          colorMode: phase.colorMode
        });
        this.totalEmitted += count;
        spawnedThisFrame += count;
        result.emitted += count;
      }
      if (dropped > 0) {
        this.totalDropped += dropped;
        result.dropped += dropped;
      }

      this.elapsedMs += stepMs;
      remainingMs -= stepMs;
      if (this.state === 'emitting'
        && activeParticleCount + spawnedThisFrame >= this.readinessThreshold) {
        this.state = 'ready';
        result.becameReady = true;
      }
    }

    return this.withSnapshot(result);
  }

  withSnapshot(result) {
    result.state = this.state;
    result.snapshot = this.getSnapshot();
    return result;
  }

  getSnapshot() {
    const cycleDurationMs = this.phaseDurationMs * this.phases.length;
    const phaseIndex = Math.floor(this.elapsedMs / this.phaseDurationMs) % this.phases.length;
    return {
      state: this.state,
      triggerSource: this.triggerSource,
      elapsedMs: this.elapsedMs,
      phase: this.phases[phaseIndex].id,
      phaseElapsedMs: this.elapsedMs % this.phaseDurationMs,
      cycle: Math.floor(this.elapsedMs / cycleDurationMs),
      totalEmitted: this.totalEmitted,
      totalDropped: this.totalDropped,
      visibleCapacity: this.visibleCapacity,
      readinessThreshold: this.readinessThreshold
    };
  }

  toJSON() {
    return {
      version: 1,
      phaseDurationMs: this.phaseDurationMs,
      transitionDurationMs: this.transitionDurationMs,
      visibleCapacity: this.visibleCapacity,
      readinessRatio: this.readinessRatio,
      phases: this.phases.map((phase) => ({ ...phase })),
      state: this.state,
      triggerSource: this.triggerSource,
      triggerElapsedMs: this.triggerElapsedMs,
      elapsedMs: this.elapsedMs,
      emissionRemainder: this.emissionRemainder,
      totalEmitted: this.totalEmitted,
      totalDropped: this.totalDropped,
      resumeState: this.resumeState
    };
  }

  static fromJSON(data) {
    if (!data || data.version !== 1) throw new TypeError('Unsupported L.I.G.H.T. scheduler snapshot');
    const states = new Set(['idle', 'triggering', 'emitting', 'ready', 'paused', 'shaping']);
    if (!states.has(data.state)) throw new TypeError('Invalid saved scheduler state');
    if (data.triggerSource !== null && !VALID_SOURCES.has(data.triggerSource)) {
      throw new TypeError('Invalid saved trigger source');
    }
    if (!Number.isFinite(data.elapsedMs) || data.elapsedMs < 0
      || !Number.isFinite(data.triggerElapsedMs) || data.triggerElapsedMs < 0
      || data.triggerElapsedMs > data.transitionDurationMs
      || !Number.isFinite(data.emissionRemainder) || data.emissionRemainder < 0
      || data.emissionRemainder >= 1
      || !Number.isSafeInteger(data.totalEmitted) || data.totalEmitted < 0
      || !Number.isSafeInteger(data.totalDropped) || data.totalDropped < 0) {
      throw new TypeError('Invalid saved scheduler counters');
    }
    if (!VALID_ACTIVE_STATES.has(data.resumeState)) {
      throw new TypeError('Invalid saved resume state');
    }

    const controller = new LightInitiationController({
      phaseDurationMs: data.phaseDurationMs,
      transitionDurationMs: data.transitionDurationMs,
      visibleCapacity: data.visibleCapacity,
      readinessRatio: data.readinessRatio,
      phases: data.phases
    });
    controller.state = data.state;
    controller.triggerSource = data.triggerSource;
    controller.triggerElapsedMs = data.triggerElapsedMs;
    controller.elapsedMs = data.elapsedMs;
    controller.emissionRemainder = data.emissionRemainder;
    controller.totalEmitted = data.totalEmitted;
    controller.totalDropped = data.totalDropped;
    controller.resumeState = data.resumeState;
    return controller;
  }
}
