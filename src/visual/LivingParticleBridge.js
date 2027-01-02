/**
 * Lifecycle-only adapter between LivingForm instances and the shared particle
 * population. It registers, parents, and retires particle groups; it never
 * advances LivingForm state or writes organism transforms. Transform ownership
 * is defined by the VisualEngine frame-composition contract.
 */
export class LivingParticleBridge {
  constructor({ controller, renderer, template, particlesPerForm = 4, radius = 0.48 } = {}) {
    if (!controller?.addGroup || !controller?.retireGroup) {
      throw new TypeError('LivingParticleBridge requires a shared ParticleSwarmController');
    }
    if (renderer && (!renderer.setGroupParent || renderer.controller !== controller)) {
      throw new TypeError('LivingParticleBridge renderer must use the same shared population');
    }
    if (!template) throw new TypeError('A particle template is required');
    if (!Number.isInteger(particlesPerForm) || particlesPerForm < 1 || particlesPerForm > 32) {
      throw new RangeError('particlesPerForm must be from 1 to 32');
    }
    if (!Number.isFinite(radius) || radius < 0 || radius > 10) {
      throw new RangeError('radius must be finite and between zero and 10');
    }
    this.controller = controller;
    this.renderer = renderer ?? null;
    this.template = template;
    this.particlesPerForm = particlesPerForm;
    this.radius = radius;
    this.groupByFormId = new Map();
    this.parentByFormId = new Map();
  }

  groupIdFor(form) {
    if (!form || typeof form.id !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,35}$/i.test(form.id)) {
      throw new TypeError('LivingForm needs a stable, safe ID');
    }
    return 'living.' + form.id;
  }

  setRenderer(renderer) {
    if (renderer && (!renderer.setGroupParent || renderer.controller !== this.controller)) {
      throw new TypeError('LivingParticleBridge renderer must use the same shared population');
    }
    this.renderer = renderer ?? null;
    if (this.renderer) {
      for (const [formId, groupId] of this.groupByFormId) {
        const parent = this.parentByFormId.get(formId);
        if (parent) this.renderer.setGroupParent(groupId, parent);
      }
    }
    return this;
  }

  register(form) {
    if (!form?.mesh?.isObject3D) throw new TypeError('LivingForm needs a Three.js mesh');
    if (this.groupByFormId.has(form.id)) return this.groupByFormId.get(form.id);
    const groupId = this.groupIdFor(form);
    this.controller.addGroup({
      id: groupId,
      template: this.template,
      count: this.particlesPerForm,
      sizeTier: 'S',
      formation: { type: 'sphere', radius: this.radius },
      connectionDomain: groupId
    });
    this.groupByFormId.set(form.id, groupId);
    this.parentByFormId.set(form.id, form.mesh);
    this.renderer?.setGroupParent(groupId, form.mesh);
    return groupId;
  }

  unregister(formOrId) {
    const formId = typeof formOrId === 'string' ? formOrId : formOrId?.id;
    const groupId = this.groupByFormId.get(formId);
    if (!groupId) return false;
    const retired = this.controller.retireGroup(groupId);
    this.renderer?.clearGroupParent(groupId);
    this.groupByFormId.delete(formId);
    this.parentByFormId.delete(formId);
    return retired;
  }

  sync(forms) {
    if (!Array.isArray(forms)) throw new TypeError('Living forms must be an array');
    let registered = 0;
    for (const form of forms) {
      if (!this.groupByFormId.has(form?.id)) {
        this.register(form);
        registered += 1;
      }
    }
    return registered;
  }
}
