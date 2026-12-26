/**
 * Three.js projection for the renderer-agnostic Living Particle Field.
 *
 * The adapter owns only its Points geometry and material. It does not own the
 * field, a LivingForm, or the parent scene object. Attach `points` to an
 * existing organism mesh/group when integrating so the organism's established
 * transform owner remains authoritative.
 */
import * as THREE from 'three';

function validateField(field) {
  if (!field || !Number.isInteger(field.count) || field.count < 1) {
    throw new TypeError('ParticleFieldRenderer requires a non-empty ParticleField');
  }

  for (const key of ['x', 'y', 'z']) {
    if (!(field[key] instanceof Float32Array) || field[key].length !== field.count) {
      throw new TypeError(`ParticleFieldRenderer requires a ${key} Float32Array matching count`);
    }
  }
}

export class ParticleFieldRenderer {
  constructor(field, { color, size, opacity = 1, sizeAttenuation = true } = {}) {
    validateField(field);
    if (color === undefined || color === null) {
      throw new TypeError('A color must be selected explicitly');
    }
    if (!Number.isFinite(size) || size <= 0) {
      throw new RangeError('size must be a finite number greater than zero');
    }
    if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) {
      throw new RangeError('opacity must be between zero and one');
    }
    if (typeof sizeAttenuation !== 'boolean') {
      throw new TypeError('sizeAttenuation must be a boolean');
    }

    this.field = field;
    this.disposed = false;
    this.positions = new Float32Array(field.count * 3);
    this.geometry = new THREE.BufferGeometry();
    this.positionAttribute = new THREE.BufferAttribute(this.positions, 3);
    this.geometry.setAttribute('position', this.positionAttribute);
    this.material = new THREE.PointsMaterial({
      color,
      size,
      opacity,
      transparent: opacity < 1,
      depthWrite: opacity === 1,
      sizeAttenuation
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.update();
  }

  /** Copy the current field coordinates into the existing GPU upload buffer. */
  update() {
    if (this.disposed) {
      throw new Error('Cannot update a disposed ParticleFieldRenderer');
    }
    validateField(this.field);

    for (let i = 0; i < this.field.count; i += 1) {
      const offset = i * 3;
      this.positions[offset] = this.field.x[i];
      this.positions[offset + 1] = this.field.y[i];
      this.positions[offset + 2] = this.field.z[i];
    }

    this.positionAttribute.needsUpdate = true;
    this.geometry.computeBoundingSphere();
    return this.points;
  }

  /** Dispose only adapter-owned GPU resources and detach its projection. */
  dispose() {
    if (this.disposed) return false;
    this.points.removeFromParent();
    this.geometry.dispose();
    this.material.dispose();
    this.disposed = true;
    return true;
  }
}
