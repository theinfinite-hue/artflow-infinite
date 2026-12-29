/**
 * Renderer-neutral particle population.
 * Rendered position = base position + transient touch displacement.
 * The base keeps converging to its target while touch displacement decays.
 */
export class ParticleFieldRuntime {
  constructor({
    count = 600, seed = 0xA47F10, stiffness = 26, damping = 9,
    touchStiffness = 42, touchDamping = 11,
    pulseAmplitude = 0.012, pulseFrequency = 1.35
  } = {}) {
    if (!Number.isInteger(count) || count < 1 || count > 100000) {
      throw new RangeError('Particle count must be an integer from 1 to 100000');
    }
    this.count = count;
    this.stiffness = stiffness;
    this.damping = damping;
    this.touchStiffness = touchStiffness;
    this.touchDamping = touchDamping;
    this.pulseAmplitude = pulseAmplitude;
    this.pulseFrequency = pulseFrequency;
    this.elapsed = 0;
    this.basePositions = new Float32Array(count * 3);
    this.targetPositions = new Float32Array(count * 3);
    this.velocities = new Float32Array(count * 3);
    this.touchOffsets = new Float32Array(count * 3);
    this.touchVelocities = new Float32Array(count * 3);
    this.positions = new Float32Array(count * 3);
    this.phases = new Float32Array(count);

    let state = seed >>> 0;
    const random = () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
    for (let i = 0; i < count; i++) {
      const k = i * 3;
      const x = (random() - 0.5) * 26;
      const y = (random() - 0.5) * 18;
      const z = (random() - 0.5) * 8;
      this.basePositions[k] = this.targetPositions[k] = this.positions[k] = x;
      this.basePositions[k + 1] = this.targetPositions[k + 1] = this.positions[k + 1] = y;
      this.basePositions[k + 2] = this.targetPositions[k + 2] = this.positions[k + 2] = z;
      this.phases[i] = random() * Math.PI * 2;
    }
  }

  setFormation(targets) {
    if (!targets || targets.length !== this.count * 3) {
      throw new TypeError('Formation targets must contain exactly three coordinates per particle');
    }
    for (let i = 0; i < targets.length; i++) {
      if (!Number.isFinite(targets[i])) throw new TypeError('Formation coordinates must be finite numbers');
    }
    this.targetPositions.set(targets);
    return this;
  }

  applyTouch(x, y, z = 0, radius = 1, strength = 0.8) {
    if (![x, y, z, radius, strength].every(Number.isFinite) || radius <= 0 || strength < 0) return 0;
    const radiusSq = radius * radius;
    let affected = 0;
    for (let i = 0; i < this.count; i++) {
      const k = i * 3;
      const dx = this.positions[k] - x;
      const dy = this.positions[k + 1] - y;
      const dz = this.positions[k + 2] - z;
      const distanceSq = dx * dx + dy * dy + dz * dz;
      if (distanceSq > radiusSq) continue;
      const distance = Math.sqrt(distanceSq);
      const falloff = Math.exp(-4 * distanceSq / radiusSq);
      const angle = this.phases[i];
      const inverse = distance > 1e-5 ? 1 / distance : 0;
      const nx = distance > 1e-5 ? dx * inverse : Math.cos(angle);
      const ny = distance > 1e-5 ? dy * inverse : Math.sin(angle);
      const nz = distance > 1e-5 ? dz * inverse : 0.18;
      const impulse = strength * falloff;
      this.touchVelocities[k] += nx * impulse;
      this.touchVelocities[k + 1] += ny * impulse;
      this.touchVelocities[k + 2] += nz * impulse;
      affected++;
    }
    return affected;
  }

  step(deltaSeconds, elapsedSeconds = null) {
    const dt = Math.max(0, Math.min(0.05, Number(deltaSeconds) || 0));
    if (elapsedSeconds !== null && Number.isFinite(elapsedSeconds)) {
      this.elapsed = Math.max(this.elapsed, elapsedSeconds);
    } else {
      this.elapsed += dt;
    }
    if (dt === 0) return this.positions;

    for (let i = 0; i < this.count; i++) {
      const k = i * 3;
      const phase = this.phases[i];
      const pulse = Math.sin(this.elapsed * this.pulseFrequency + phase) * this.pulseAmplitude;
      const pulseX = Math.cos(phase) * pulse;
      const pulseY = Math.sin(phase * 1.31) * pulse;
      const pulseZ = Math.cos(phase * 0.73) * pulse * 0.35;

      for (let axis = 0; axis < 3; axis++) {
        const pulseOffset = axis === 0 ? pulseX : axis === 1 ? pulseY : pulseZ;
        const base = this.basePositions[k + axis];
        const target = this.targetPositions[k + axis] + pulseOffset;
        const velocity = this.velocities[k + axis] +
          ((target - base) * this.stiffness - this.velocities[k + axis] * this.damping) * dt;
        const nextBase = base + velocity * dt;
        this.velocities[k + axis] = velocity;
        this.basePositions[k + axis] = nextBase;

        const touchVelocity = this.touchVelocities[k + axis] +
          (-this.touchOffsets[k + axis] * this.touchStiffness -
            this.touchVelocities[k + axis] * this.touchDamping) * dt;
        const touchOffset = this.touchOffsets[k + axis] + touchVelocity * dt;
        this.touchVelocities[k + axis] = touchVelocity;
        this.touchOffsets[k + axis] = touchOffset;
        this.positions[k + axis] = nextBase + touchOffset;
      }
    }
    return this.positions;
  }
}
