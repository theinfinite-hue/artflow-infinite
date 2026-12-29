/**
 * Semantic control registry for a particle-native interface.
 * Rendering and input adapters consume this model; action meaning remains
 * stable while particle formations morph independently.
 */
export class ParticleInterface {
  constructor({ field = null } = {}) {
    this.field = field;
    this.controls = new Map();
  }

  registerControl({
    id, label, role = 'button', center, hitRadius = 0.6,
    disabled = false, onActivate = null, particleRange = null
  }) {
    if (typeof id !== 'string' || !id.trim()) throw new TypeError('Control id is required');
    if (typeof label !== 'string' || !label.trim()) throw new TypeError('Accessible control label is required');
    if (!['button', 'link', 'switch', 'menuitem', 'tab'].includes(role)) {
      throw new TypeError('Unsupported semantic control role');
    }
    if (!center || ![center.x, center.y, center.z ?? 0].every(Number.isFinite)) {
      throw new TypeError('Control center must contain finite coordinates');
    }
    if (!Number.isFinite(hitRadius) || hitRadius <= 0) throw new RangeError('Hit radius must be positive');
    if (this.controls.has(id)) throw new Error('Particle control already registered: ' + id);
    if (onActivate !== null && typeof onActivate !== 'function') {
      throw new TypeError('onActivate must be a function');
    }
    const control = {
      id, label: label.trim(), role,
      center: { x: center.x, y: center.y, z: center.z ?? 0 },
      hitRadius, disabled: Boolean(disabled), onActivate, particleRange
    };
    this.controls.set(id, control);
    return this.accessibleDescriptor(control);
  }

  unregisterControl(id) {
    return this.controls.delete(id);
  }

  setDisabled(id, disabled) {
    const control = this.controls.get(id);
    if (!control) return false;
    control.disabled = Boolean(disabled);
    return true;
  }

  hitTest(x, y, z = 0) {
    if (![x, y, z].every(Number.isFinite)) return null;
    let nearest = null;
    let nearestDistance = Infinity;
    for (const control of this.controls.values()) {
      if (control.disabled) continue;
      const dx = x - control.center.x;
      const dy = y - control.center.y;
      const dz = z - control.center.z;
      const distanceSq = dx * dx + dy * dy + dz * dz;
      if (distanceSq <= control.hitRadius * control.hitRadius && distanceSq < nearestDistance) {
        nearest = control;
        nearestDistance = distanceSq;
      }
    }
    return nearest ? this.accessibleDescriptor(nearest) : null;
  }

  activate(id, context = undefined) {
    const control = this.controls.get(id);
    if (!control || control.disabled || !control.onActivate) return false;
    control.onActivate(context);
    return true;
  }

  activateAt(x, y, z = 0, context = undefined) {
    const hit = this.hitTest(x, y, z);
    return hit && this.activate(hit.id, context) ? hit.id : null;
  }

  accessibleSnapshot() {
    return Array.from(this.controls.values(), control => this.accessibleDescriptor(control));
  }

  accessibleDescriptor(control) {
    return {
      id: control.id,
      role: control.role,
      label: control.label,
      disabled: control.disabled,
      tabIndex: control.disabled ? -1 : 0,
      bounds: { center: { ...control.center }, radius: control.hitRadius }
    };
  }
}

export function createRingFormation(count, centerX = 0, centerY = 0, radius = 1, z = 0) {
  if (!Number.isInteger(count) || count < 1) throw new RangeError('Ring count must be positive');
  if (![centerX, centerY, radius, z].every(Number.isFinite) || radius < 0) {
    throw new TypeError('Ring formation parameters must be finite and radius non-negative');
  }
  const targets = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    targets[i * 3] = centerX + Math.cos(angle) * radius;
    targets[i * 3 + 1] = centerY + Math.sin(angle) * radius;
    targets[i * 3 + 2] = z;
  }
  return targets;
}
