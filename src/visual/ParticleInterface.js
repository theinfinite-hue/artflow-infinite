/**
 * Semantic interface model and particle-glyph renderer.
 *
 * DOM elements remain the accessible action/fallback layer. Their visible
 * labels are sampled into one bounded glyph swarm rendered by the app's
 * existing Three.js renderer and frame loop.
 */
import * as THREE from 'three';
import { ParticleSwarmController } from './ParticleSwarmController.js';
import { createDefaultParticleTemplate } from './ParticleTemplateCatalog.js';

const CONTROL_ROLES = new Set(['button', 'link', 'switch', 'menuitem', 'tab', 'status', 'text', 'heading', 'region', 'surface']);
const ACTION_ROLES = new Set(['button', 'link', 'switch', 'menuitem', 'tab']);

export class ParticleInterface {
  constructor() {
    this.controls = new Map();
    this.listeners = new Set();
    this.focusedId = null;
  }

  subscribe(listener) {
    if (typeof listener !== 'function') throw new TypeError('Interface listener must be a function');
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    for (const listener of this.listeners) listener();
  }

  registerControl({
    id, label, displayText = null, role = 'button', element = null,
    disabled = false, onActivate = null, silent = false
  }) {
    if (typeof id !== 'string' || !id.trim()) throw new TypeError('Control id is required');
    if (typeof label !== 'string' || !label.trim()) throw new TypeError('Accessible label is required');
    if (!CONTROL_ROLES.has(role)) throw new TypeError('Unsupported interface role: ' + role);
    if (this.controls.has(id)) throw new Error('Interface control already registered: ' + id);
    if (onActivate !== null && typeof onActivate !== 'function') {
      throw new TypeError('onActivate must be a function');
    }

    const originalOnClick = element?.onclick ?? null;
    const control = {
      id,
      label: label.trim(),
      displayText: String(displayText ?? element?.textContent ?? label).replace(/\s+/g, ' ').trim(),
      role,
      element,
      disabled: Boolean(disabled || element?.disabled),
      onActivate: ACTION_ROLES.has(role)
        ? (onActivate ?? (originalOnClick ? (event) => originalOnClick.call(element, event) : null))
        : null,
      originalOnClick,
      wrappedOnClick: null
    };
    this.controls.set(id, control);

    if (element) {
      if ((ACTION_ROLES.has(role) || role === 'region') && !element.hasAttribute?.('aria-label')
        && !element.hasAttribute?.('aria-labelledby')) {
        element.setAttribute?.('aria-label', control.label);
      }
      if ((role === 'status' || role === 'region') && !element.hasAttribute?.('role')) {
        element.setAttribute?.('role', role);
      }
      const nativeInteractive = ['BUTTON', 'A', 'INPUT', 'SELECT', 'TEXTAREA']
        .includes(String(element.tagName || '').toUpperCase());
      if (ACTION_ROLES.has(role) && !nativeInteractive) {
        if (!element.hasAttribute?.('role')) element.setAttribute?.('role', role);
        if (element.tabIndex < 0) element.tabIndex = 0;
        control.onKeyDown = (event) => {
          if (event.key === 'Enter' || (role !== 'link' && event.key === ' ')) {
            event.preventDefault?.();
            element.click?.();
          }
        };
        element.addEventListener?.('keydown', control.onKeyDown);
      }
      if (element.dataset) element.dataset.particleInterfaceId = id;
      if (role !== 'region' && role !== 'surface') element.classList?.add('particle-interface-source');
      if (ACTION_ROLES.has(role)) {
        control.wrappedOnClick = (event) => { this.activate(id, event); };
        element.onclick = control.wrappedOnClick;
      }
      control.onFocus = () => {
        this.focusedId = id;
        this.notify();
      };
      control.onBlur = () => {
        if (this.focusedId === id) {
          this.focusedId = null;
          this.notify();
        }
      };
      element.addEventListener?.('focus', control.onFocus);
      element.addEventListener?.('blur', control.onBlur);
    }

    if (!silent) this.notify();
    return this.describe(control);
  }

  unregisterControl(id, { silent = false } = {}) {
    const control = this.controls.get(id);
    if (!control) return false;
    if (this.focusedId === id) this.focusedId = null;
    if (control.element) {
      if (control.element.onclick === control.wrappedOnClick) {
        control.element.onclick = control.originalOnClick;
      }
      control.element.removeEventListener?.('focus', control.onFocus);
      control.element.removeEventListener?.('blur', control.onBlur);
      control.element.removeEventListener?.('keydown', control.onKeyDown);
      control.element.classList?.remove('particle-interface-source');
      if (control.element.dataset?.particleInterfaceId === id) {
        delete control.element.dataset.particleInterfaceId;
      }
    }
    this.controls.delete(id);
    if (!silent) this.notify();
    return true;
  }

  setDisabled(id, disabled) {
    const control = this.controls.get(id);
    if (!control) return false;
    control.disabled = Boolean(disabled);
    if (control.disabled && this.focusedId === id) this.focusedId = null;
    if (control.element && 'disabled' in control.element) {
      control.element.disabled = control.disabled;
    } else if (control.element && ACTION_ROLES.has(control.role)) {
      control.element.setAttribute?.('aria-disabled', String(control.disabled));
    }
    this.notify();
    return true;
  }

  hitTest(clientX, clientY) {
    if (![clientX, clientY].every(Number.isFinite)) return null;
    let nearest = null;
    let nearestDistance = Infinity;
    for (const control of this.controls.values()) {
      if (control.disabled || !ACTION_ROLES.has(control.role)
        || !control.element?.getBoundingClientRect) continue;
      const rect = control.element.getBoundingClientRect();
      if (clientX < rect.left || clientX > rect.right
        || clientY < rect.top || clientY > rect.bottom) continue;
      const dx = clientX - (rect.left + rect.width / 2);
      const dy = clientY - (rect.top + rect.height / 2);
      const distance = dx * dx + dy * dy;
      if (distance < nearestDistance) {
        nearest = control;
        nearestDistance = distance;
      }
    }
    return nearest ? this.describe(nearest) : null;
  }

  activate(id, context = undefined) {
    const control = this.controls.get(id);
    if (!control || control.disabled || !ACTION_ROLES.has(control.role) || !control.onActivate) {
      return false;
    }
    control.onActivate(context);
    return true;
  }

  activateAt(clientX, clientY, context = undefined) {
    const hit = this.hitTest(clientX, clientY);
    return hit && this.activate(hit.id, context) ? hit.id : null;
  }

  describe(control) {
    const rect = control.element?.getBoundingClientRect?.();
    return {
      id: control.id,
      label: control.label,
      role: control.role,
      focused: this.focusedId === control.id,
      disabled: control.disabled,
      tabIndex: control.disabled ? -1 : (control.element?.tabIndex ?? 0),
      bounds: rect ? {
        x: rect.x, y: rect.y, width: rect.width, height: rect.height
      } : null
    };
  }

  accessibleSnapshot() {
    return Array.from(this.controls.values(), (control) => this.describe(control));
  }
}

export class ParticleInterfaceRenderer {
  constructor({
    model,
    parent,
    maxParticles = 1536,
    touchRadius = 24,
    touchStrength = 110,
    controller = null,
    groupId = 'interface-glyphs'
  } = {}) {
    if (!(model instanceof ParticleInterface)) throw new TypeError('A ParticleInterface model is required');
    if (!parent?.isObject3D) throw new TypeError('A Three.js Object3D parent is required');
    if (!Number.isInteger(maxParticles) || maxParticles < 32 || maxParticles > 2048) {
      throw new RangeError('Interface glyph budget must be from 32 to 2048 particles');
    }
    if (!Number.isFinite(touchRadius) || touchRadius <= 0
      || !Number.isFinite(touchStrength) || touchStrength < 0) {
      throw new RangeError('Interface touch settings must be finite and non-negative');
    }

    this.model = model;
    this.maxParticles = maxParticles;
    this.touchRadius = touchRadius;
    this.touchStrength = touchStrength;
    this.canvas = document.createElement('canvas');
    this.context = this.canvas.getContext('2d', { willReadFrequently: true });
    this.disposed = false;
    this.lastTimeSeconds = 0;
    this.reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    this.motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;
    this.onMotionChange = (event) => {
      this.reducedMotion = Boolean(event.matches);
      if (this.controller?.breathing) this.controller.breathing.amplitude = this.reducedMotion ? 0 : 0.025;
      this.refresh(this.lastTimeSeconds);
    };
    this.motionQuery?.addEventListener?.('change', this.onMotionChange);

    const template = createDefaultParticleTemplate('glyph', {
      id: 'interface.glyph-particle',
      geometry: { radius: 1, points: 4, innerRadius: 0.52 },
      scale: { base: 0.65, min: 0.25, max: 0.8, aspect: [1, 1, 1] }
    });
    const initialPoints = new Float32Array(maxParticles * 3);
    this.groupId = groupId;
    if (controller) {
      const existingGroup = controller.groups.find((group) => group.id === groupId);
      if (existingGroup) {
        controller.setGroupConnectionDomain(groupId, 'interface');
        if (existingGroup.count !== maxParticles || existingGroup.template.family !== template.family) {
          throw new TypeError('Existing interface particle group does not match the requested glyph population');
        }
        const first = controller.instances.find((instance) => instance.groupId === groupId);
        if (!first) throw new TypeError('Existing interface particle group has no registered particles');
        this.groupStartIndex = first.index;
      } else {
        const registration = controller.addGroup({
          id: groupId,
          connectionDomain: 'interface',
          template,
          count: maxParticles,
          formation: { type: 'points', points: initialPoints }
        });
        this.groupStartIndex = registration.startIndex;
      }
      this.controller = controller;
    } else {
      this.controller = new ParticleSwarmController({
        members: [{ id: groupId, template, count: maxParticles, formation: { type: 'points', points: initialPoints } }],
        formation: { type: 'ring', radius: 0, spacing: 0 },
        palette: [{ at: 0, color: '#37e5ef' }, { at: 1, color: '#37e5ef' }],
        color: { mode: 'shared', speed: 0, featureSpread: 0, particleVariation: 0 },
        connection: { enabled: false },
        breathing: { amplitude: this.reducedMotion ? 0 : 0.025, frequency: 0.55 }
      });
      this.groupStartIndex = 0;
    }
    // One batched point-sprite draw call keeps the interface glyph field cheap.
    this.geometry = new THREE.BufferGeometry();
    const positionStart = this.groupStartIndex * 3;
    const positionEnd = positionStart + maxParticles * 3;
    this.positionView = this.controller.renderPositions.subarray(positionStart, positionEnd);
    this.positionAttribute = new THREE.BufferAttribute(this.positionView, 3);
    this.positionAttribute.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('position', this.positionAttribute);
    this.sizes = new Float32Array(maxParticles);
    this.sizes.fill(2.5 * Math.min(window.devicePixelRatio || 1, 1.8));
    this.sizeAttribute = new THREE.BufferAttribute(this.sizes, 1);
    this.sizeAttribute.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('particleSize', this.sizeAttribute);
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        particleColor: { value: new THREE.Color(0x37e5ef) },
        particleOpacity: { value: 0.96 }
      },
      vertexShader: [
        'attribute float particleSize;',
        'void main() {',
        '  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);',
        '  gl_Position = projectionMatrix * mvPosition;',
        '  gl_PointSize = max(1.0, particleSize);',
        '}'
      ].join('\\n'),
      fragmentShader: [
        'uniform vec3 particleColor;',
        'uniform float particleOpacity;',
        'void main() {',
        '  float radius = length(gl_PointCoord - vec2(0.5));',
        '  float alpha = 1.0 - smoothstep(0.32, 0.5, radius);',
        '  gl_FragColor = vec4(particleColor, alpha * particleOpacity);',
        '}'
      ].join('\\n'),
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 1000;
    parent.add(this.points);

    this.onResize = () => this.refresh(this.lastTimeSeconds);
    this.onTransitionEnd = (event) => {
      const source = event.target?.closest?.('[data-particle-interface-id]');
      const id = source?.dataset?.particleInterfaceId;
      if (id && this.model.controls.has(id)) this.refresh(this.lastTimeSeconds);
    };
    this.resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(this.onResize);
    this.mutationObserver = typeof MutationObserver === 'undefined' ? null : new MutationObserver(this.onResize);
    this.unsubscribe = model.subscribe(() => this.syncObservers());
    this.syncObservers();
    window.addEventListener('resize', this.onResize, { passive: true });
    document.addEventListener('transitionend', this.onTransitionEnd, true);
    this.refresh(0);
  }

  syncObservers() {
    this.resizeObserver?.disconnect();
    this.mutationObserver?.disconnect();
    for (const control of this.model.controls.values()) {
      const element = control.element;
      if (!element) continue;
      this.resizeObserver?.observe(element);
      this.mutationObserver?.observe(element, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['class', 'style', 'hidden', 'aria-pressed', 'aria-selected', 'aria-checked']
      });
    }
    this.refresh(this.lastTimeSeconds);
  }

  refresh(timeSeconds = this.lastTimeSeconds) {
    if (this.disposed || !this.context) return false;
    const group = this.controller.groups.find((item) => item.id === this.groupId);
    if (!group || group.retired) {
      this.points.visible = false;
      document.documentElement.classList.remove('particle-interface-active');
      for (const control of this.model.controls.values()) {
        control.element?.classList?.remove('particle-interface-source');
      }
      return false;
    }
    this.lastTimeSeconds = Number.isFinite(timeSeconds) ? timeSeconds : this.lastTimeSeconds;
    const width = Math.max(1, window.innerWidth || document.documentElement.clientWidth);
    const height = Math.max(1, window.innerHeight || document.documentElement.clientHeight);
    this.canvas.width = width;
    this.canvas.height = height;
    const context = this.context;
    const sampleStep = Math.max(2, Math.ceil(Math.sqrt((width * height) / 400000)));
    context.clearRect(0, 0, width, height);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = getComputedStyle(document.documentElement)
      .getPropertyValue('--accent').trim() || '#37e5ef';
    context.strokeStyle = context.fillStyle;

    for (const control of this.model.controls.values()) {
      const element = control.element;
      const text = control.displayText;
      if (!element || element.hidden || !element.getClientRects?.().length) continue;
      let ancestor = element;
      let hiddenByAncestor = false;
      while (ancestor && ancestor !== document.body) {
        const ancestorStyle = getComputedStyle(ancestor);
        if (ancestorStyle.display === 'none' || ancestorStyle.visibility === 'hidden'
          || Number(ancestorStyle.opacity) === 0) {
          hiddenByAncestor = true;
          break;
        }
        ancestor = ancestor.parentElement;
      }
      if (hiddenByAncestor) continue;
      const rect = element.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0 || rect.bottom < 0
        || rect.top > height || rect.right < 0 || rect.left > width) continue;
      const style = getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) continue;
      if (text) {
        context.font = [
          style.fontStyle || 'normal',
          style.fontWeight || '600',
          style.fontSize || '11px',
          style.fontFamily || 'sans-serif'
        ].join(' ');
        const textX = rect.left + rect.width / 2;
        const textY = rect.top + rect.height / 2;
        const maxWidth = Math.max(2, rect.width - 6);
        context.lineWidth = Math.max(1.2, sampleStep * 0.6);
        context.strokeText(text, textX, textY, maxWidth);
        context.fillText(text, textX, textY, maxWidth);
      }
      if (ACTION_ROLES.has(control.role) || control.role === 'region' || control.role === 'surface') {
        const activeVisual = element.matches?.('.active,.on,.selected,.is-active,[aria-pressed="true"],[aria-selected="true"],[aria-checked="true"]') ?? false;
        context.globalAlpha = activeVisual ? 0.95 : 0.42;
        context.strokeStyle = context.fillStyle;
        context.lineWidth = Math.max(1.2, sampleStep * 0.6);
        context.strokeRect(rect.left + 1, rect.top + 1,
          Math.max(1, rect.width - 2), Math.max(1, rect.height - 2));
        context.globalAlpha = 1;
        if (!text && ACTION_ROLES.has(control.role)) {
          context.globalAlpha = activeVisual ? 1 : 0.48;
          context.beginPath();
          context.arc(rect.left + rect.width / 2, rect.top + rect.height / 2,
            activeVisual ? Math.max(2.4, Math.min(3.8, rect.height * 0.17))
              : Math.max(1.5, Math.min(2.6, rect.height * 0.12)),
            0, Math.PI * 2);
          context.fill();
          context.globalAlpha = 1;
        }
      }
    }

    // Keyboard focus becomes a particle boundary around the whole hit region,
    // not a requirement to focus or select any individual moving particle.
    const focused = this.model.focusedId
      ? this.model.controls.get(this.model.focusedId) : null;
    const focusedRect = focused?.element?.getBoundingClientRect?.();
    if (focusedRect && !focused.disabled) {
      context.lineWidth = Math.max(1.6, sampleStep);
      context.strokeStyle = context.fillStyle;
      context.strokeRect(
        focusedRect.left - 4,
        focusedRect.top - 4,
        focusedRect.width + 8,
        focusedRect.height + 8
      );
    }

    let samples = [];
    try {
      const pixels = context.getImageData(0, 0, width, height).data;
      for (let y = 0; y < height; y += sampleStep) {
        for (let x = 0; x < width; x += sampleStep) {
          if (pixels[(y * width + x) * 4 + 3] > 80) samples.push({ x, y });
        }
      }
    } catch (_) {
      return false;
    }
    if (!samples.length) return false;

    const points = new Float32Array(this.maxParticles * 3);
    for (let i = 0; i < this.maxParticles; i += 1) {
      const sample = samples[Math.floor(i * samples.length / this.maxParticles) % samples.length];
      const jitter = (i % 3 - 1) * 0.18;
      points[i * 3] = sample.x + jitter;
      points[i * 3 + 1] = height - sample.y + jitter;
      points[i * 3 + 2] = 0;
    }
    this.controller.setGroupFormationFromPoints(this.groupId, points, {
      duration: this.reducedMotion ? 0 : 0.22,
      timeSeconds: this.lastTimeSeconds
    });

    document.documentElement.classList.toggle('particle-interface-active', !this.reducedMotion);
    for (const control of this.model.controls.values()) {
      if (control.role !== 'region' && control.role !== 'surface') {
        control.element?.classList?.toggle('particle-interface-source', !this.reducedMotion);
      }
    }
    this.points.visible = !this.reducedMotion;
    return true;
  }

  update(timeSeconds, { updateController = true } = {}) {
    if (this.disposed) return false;
    if (updateController) this.controller.update(timeSeconds);
    const group = this.controller.groups.find((item) => item.id === this.groupId);
    if (!group || group.retired) {
      this.points.visible = false;
      this.sizes.fill(0);
      this.positionAttribute.needsUpdate = true;
      this.sizeAttribute.needsUpdate = true;
      return true;
    }
    const start = this.groupStartIndex;
    const positionStart = start * 3;
    const positionEnd = positionStart + this.maxParticles * 3;
    if (this.positionView?.buffer !== this.controller.renderPositions.buffer) {
      this.positionView = this.controller.renderPositions.subarray(positionStart, positionEnd);
      this.positionAttribute.array = this.positionView;
    }
    for (let i = 0; i < this.maxParticles; i += 1) {
      this.sizes[i] = 2.5 * Math.min(window.devicePixelRatio || 1, 1.8)
        * (this.controller.scales[(start + i) * 3] / 0.65);
    }
    this.positionAttribute.needsUpdate = true;
    this.sizeAttribute.needsUpdate = true;
    this.points.visible = !this.reducedMotion;
    return true;
  }

  applyTouchAt(clientX, clientY) {
    const group = this.controller.groups.find((item) => item.id === this.groupId);
    if (this.disposed || !group || group.retired
      || ![clientX, clientY].every(Number.isFinite)) return 0;
    return this.controller.applyTouchImpulseAt({
      x: clientX,
      y: (window.innerHeight || 0) - clientY,
      z: 0
    }, this.touchRadius, this.touchStrength, { groupId: this.groupId });
  }

  dispose() {
    if (this.disposed) return false;
    this.disposed = true;
    this.unsubscribe?.();
    this.resizeObserver?.disconnect();
    this.mutationObserver?.disconnect();
    this.motionQuery?.removeEventListener?.('change', this.onMotionChange);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('transitionend', this.onTransitionEnd, true);
    this.points.removeFromParent();
    this.geometry.dispose();
    this.material.dispose();
    document.documentElement.classList.remove('particle-interface-active');
    for (const control of this.model.controls.values()) {
      control.element?.classList?.remove('particle-interface-source');
    }
    return true;
  }
}
