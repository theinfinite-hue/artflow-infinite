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

  if (!Number.isFinite(field.maxDisplacement) || field.maxDisplacement <= 0) {
    throw new TypeError('ParticleFieldRenderer requires a finite positive maxDisplacement');
  }
}

function createConservativeBounds(field) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (let i = 0; i < field.count; i += 1) {
    minX = Math.min(minX, field.x[i]);
    maxX = Math.max(maxX, field.x[i]);
    minY = Math.min(minY, field.y[i]);
    maxY = Math.max(maxY, field.y[i]);
  }

  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const extent = Math.hypot(
    (maxX - minX) / 2,
    (maxY - minY) / 2,
    Math.fround(field.maxDisplacement)
  );
  // Add a small scale-aware margin for Float32 coordinate rounding.
  const radius = extent + Math.max(1e-5, extent * 1e-5);
  return new THREE.Sphere(new THREE.Vector3(centerX, centerY, 0), radius);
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
    // The field's x/y lattice is static and z is bounded by maxDisplacement.
    // A conservative sphere avoids rescanning every vertex on every frame.
    this.geometry.boundingSphere = createConservativeBounds(field);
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
    const maxZ = Math.fround(this.field.maxDisplacement);
    const zTolerance = Math.max(1e-7, Math.abs(maxZ) * 1e-6);

    for (let i = 0; i < this.field.count; i += 1) {
      const offset = i * 3;
      const x = this.field.x[i];
      const y = this.field.y[i];
      const z = this.field.z[i];
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
        throw new RangeError('ParticleField coordinates must remain finite');
      }
      if (Math.abs(z) > maxZ + zTolerance) {
        throw new RangeError('ParticleField z coordinates exceed maxDisplacement');
      }
      this.positions[offset] = x;
      this.positions[offset + 1] = y;
      this.positions[offset + 2] = z;
    }

    this.positionAttribute.needsUpdate = true;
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
