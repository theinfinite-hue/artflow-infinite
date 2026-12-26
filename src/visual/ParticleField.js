/**
 * Deterministic, renderer-agnostic particle lattice for the Living Core.
 *
 * This is the CPU reference model, not a replacement for LivingForm or the
 * current Three.js renderer. Stable integer particle IDs and fixed-step wave
 * integration make the simulation reproducible and easy to validate.
 */
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export class ParticleField {
  constructor({ columns = 24, rows = 24, seed = 1, spacing = 1, jitter = 0.08, damping = 2.4, waveSpeed = 8, maxDisplacement = 0.7 } = {}) {
    if (!Number.isInteger(columns) || columns < 2) throw new RangeError('columns must be an integer >= 2');
    if (!Number.isInteger(rows) || rows < 2) throw new RangeError('rows must be an integer >= 2');
    if (!Number.isFinite(spacing) || !(spacing > 0)) throw new RangeError('spacing must be a finite number greater than zero');
    if (!Number.isFinite(jitter) || jitter < 0) throw new RangeError('jitter must be a finite non-negative number');
    if (!Number.isFinite(damping) || damping < 0) throw new RangeError('damping must be a finite non-negative number');
    if (!Number.isFinite(waveSpeed) || waveSpeed < 0) throw new RangeError('waveSpeed must be a finite non-negative number');
    if (!Number.isFinite(maxDisplacement) || maxDisplacement <= 0) throw new RangeError('maxDisplacement must be a finite positive number');

    this.columns = columns;
    this.rows = rows;
    this.count = columns * rows;
    this.seed = seed >>> 0;
    this.spacing = spacing;
    this.jitter = jitter;
    this.damping = Math.max(0, damping);
    this.waveSpeed = Math.max(0, waveSpeed);
    this.maxDisplacement = Math.max(0.001, maxDisplacement);

    this.baseX = new Float32Array(this.count);
    this.baseY = new Float32Array(this.count);
    this.x = new Float32Array(this.count);
    this.y = new Float32Array(this.count);
    this.z = new Float32Array(this.count);
    this.velocity = new Float32Array(this.count);
    this._nextVelocity = new Float32Array(this.count);
    this.ids = new Uint32Array(this.count);
    this._random = createRandom(this.seed);

    const width = (columns - 1) * spacing;
    const height = (rows - 1) * spacing;
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const index = row * columns + column;
        const jx = (this._random() - 0.5) * jitter * spacing;
        const jy = (this._random() - 0.5) * jitter * spacing;
        this.ids[index] = index;
        this.baseX[index] = column * spacing - width / 2 + jx;
        this.baseY[index] = row * spacing - height / 2 + jy;
        this.x[index] = this.baseX[index];
        this.y[index] = this.baseY[index];
      }
    }
  }

  /**
   * Inject a localized disturbance. Coordinates use the field's world units.
   * The impulse adds velocity, allowing multiple waves to interfere naturally.
   */
  disturb(x, y, strength = 1, radius = this.spacing * 3) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(strength)) {
      throw new TypeError('disturb expects finite x, y, and strength values');
    }
    if (!Number.isFinite(radius)) throw new TypeError('disturb radius must be finite');
    const safeRadius = Math.max(this.spacing * 0.25, Number(radius) || this.spacing);
    const radiusSquared = safeRadius * safeRadius;
    for (let i = 0; i < this.count; i += 1) {
      const dx = this.baseX[i] - x;
      const dy = this.baseY[i] - y;
      const distanceSquared = dx * dx + dy * dy;
      if (distanceSquared > radiusSquared) continue;
      const falloff = Math.exp(-4 * distanceSquared / radiusSquared);
      this.velocity[i] += strength * falloff;
    }
  }

  /**
   * Advance one bounded simulation step. Call from a fixed-step accumulator;
   * large tab-resume deltas are intentionally clamped rather than exploding.
   */
  step(deltaSeconds) {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return;
    const dt = Math.min(deltaSeconds, 1 / 30);
    const laplacianScale = this.waveSpeed * this.waveSpeed / (this.spacing * this.spacing);
    const dampingFactor = Math.exp(-this.damping * dt);
    const nextVelocity = this._nextVelocity;

    for (let row = 0; row < this.rows; row += 1) {
      for (let column = 0; column < this.columns; column += 1) {
        const i = row * this.columns + column;
        const center = this.z[i];
        let sum = 0;
        let neighbors = 0;
        if (column > 0) { sum += this.z[i - 1]; neighbors += 1; }
        if (column + 1 < this.columns) { sum += this.z[i + 1]; neighbors += 1; }
        if (row > 0) { sum += this.z[i - this.columns]; neighbors += 1; }
        if (row + 1 < this.rows) { sum += this.z[i + this.columns]; neighbors += 1; }
        const laplacian = neighbors ? sum / neighbors - center : 0;
        const velocity = (this.velocity[i] + laplacian * laplacianScale * dt) * dampingFactor;
        nextVelocity[i] = clamp(velocity, -this.maxDisplacement * 12, this.maxDisplacement * 12);
      }
    }

    for (let i = 0; i < this.count; i += 1) {
      this.z[i] = clamp(this.z[i] + nextVelocity[i] * dt, -this.maxDisplacement, this.maxDisplacement);
    }
    this.velocity.set(nextVelocity);
  }

  reset() {
    this.z.fill(0);
    this.velocity.fill(0);
    this._nextVelocity.fill(0);
  }

  toJSON() {
    return {
      version: 1,
      columns: this.columns,
      rows: this.rows,
      seed: this.seed,
      spacing: this.spacing,
      jitter: this.jitter,
      damping: this.damping,
      waveSpeed: this.waveSpeed,
      maxDisplacement: this.maxDisplacement,
      z: Array.from(this.z),
      velocity: Array.from(this.velocity)
    };
  }

  static fromJSON(data) {
    if (!data || data.version !== 1) throw new TypeError('Unsupported ParticleField snapshot');
    const field = new ParticleField(data);
    if (!Array.isArray(data.z) || !Array.isArray(data.velocity)
      || data.z.length !== field.count || data.velocity.length !== field.count) {
      throw new RangeError('ParticleField snapshot dimensions do not match its state');
    }
    for (let i = 0; i < field.count; i += 1) {
      const z = data.z[i];
      const velocity = data.velocity[i];
      if (!Number.isFinite(z) || Math.abs(z) > field.maxDisplacement) {
        throw new RangeError('ParticleField snapshot contains invalid displacement values');
      }
      if (!Number.isFinite(velocity)) {
        throw new RangeError('ParticleField snapshot contains invalid velocity values');
      }
    }
    field.z.set(data.z);
    field.velocity.set(data.velocity);
    return field;
  }
}
