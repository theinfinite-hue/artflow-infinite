// LivingForm — geometric organism with energy, mood, memory, autonomy & private language
import * as THREE from 'three';
import { PrivateLanguage } from './PrivateLanguage.js';
import { colorMorphologyFor } from './ColorMorphology.js';

let nextOrganismId = 1;

export class LivingForm {
  constructor({ type = 'icosahedron', color1 = '#37e5ef', color2 = '#f04a9a', mesh = null } = {}) {
    this.id = 'org_' + (nextOrganismId++) + '_' + Math.random().toString(36).slice(2, 6);
    this.type = type;
    this.born = Date.now();
    this.age = 0;
    this.energy = 0.55 + Math.random() * 0.3;
    this.mood = Math.random() * 2 - 1;
    this.memory = new Float32Array(16).map(() => Math.random() * 0.1);
    this.lineage = [];
    this.color1 = color1;
    this.color2 = color2;
    this.baseScale = 0.7 + Math.random() * 0.5;
    this.autonomy = 0.35;
    this.mesh = mesh;
    this.lastInteraction = Date.now();

    // Signal runtime state
    this._spinBoost = 0;
    this._tremor = 0;
    this._orbitT = null;
    this._orbitAmp = 0;
    this._colorSignal = null;
    this._colorMorphology = null;
    this._colorPhase = Math.random() * 360;
    this._baseMaterialHsl = new Map();

    this.language = null;
  }

  initLanguage() {
    if (!this.language) {
      this.language = new PrivateLanguage(this.id);
      // Birth announcement after a short moment of existence
      if (Object.keys(this.language.lexicon).length === 0) {
        setTimeout(() => {
          this.language.communicate('firstSpawn', 0.9, this);
        }, 900);
      }
    }
    const latestSignal = Object.values(this.language.lexicon).sort((a, b) => (b.lastUsed || 0) - (a.lastUsed || 0))[0];
    if (latestSignal?.signal && this._colorSignal !== latestSignal.signal) this.setColorSignal(latestSignal.signal);
    return this.language;
  }

  setColorSignal(signal) {
    if (!signal) return;
    let phase = this._colorPhase;
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const candidate = Math.random() * 360;
      const distance = Math.abs(((candidate - phase + 540) % 360) - 180);
      if (distance > 72) { phase = candidate; break; }
    }
    this._colorPhase = phase;
    this._colorSignal = signal;
    this._colorMorphology = colorMorphologyFor(signal);
    if (this.mesh) this.mesh.userData.companionColorSignal = signal;
    try {
      if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
        window.dispatchEvent(new CustomEvent('artflow:color-signal', {
          detail: { organismId: this.id, signal, morphology: this._colorMorphology, phase: this._colorPhase }
        }));
      }
    } catch (_) {}
  }

  updateColorMorphology(dt) {
    if (!this._colorMorphology || !this.mesh) return;
    const profile = this._colorMorphology;
    const amount = Math.min(0.12, Math.max(0.015, dt * 2.4));
    this.mesh.traverse(object => {
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(material => {
        if (!material?.color?.getHSL || !material.color.setHSL) return;
        if (!this._baseMaterialHsl.has(material)) {
          const base = {};
          material.color.getHSL(base);
          this._baseMaterialHsl.set(material, base);
        }
        const base = this._baseMaterialHsl.get(material);
        const current = {};
        material.color.getHSL(current);
        const targetHue = (base.h + ((profile.hue - base.h + 1.5) % 1 - 0.5) * 0.42 + 1) % 1;
        const targetSat = base.s * 0.65 + profile.saturation * 0.35;
        const targetLight = base.l * 0.68 + profile.lightness * 0.32;
        const hueDelta = ((targetHue - current.h + 1.5) % 1) - 0.5;
        const hue = (current.h + hueDelta * amount + 1) % 1;
        material.color.setHSL(
          hue,
          current.s + (targetSat - current.s) * amount,
          current.l + (targetLight - current.l) * amount
        );
      });
    });
  }

  getDictionary() {
    this.initLanguage();
    return this.language.getLexiconForUser();
  }

  tick(dt, bands = { bass: 0, mid: 0, high: 0 }, globalPulse = 7.8) {
    this.age += dt;

    const targetEnergy = 0.35 + bands.bass * 0.5 + Math.sin(this.age * 0.07) * 0.08;
    this.energy += (targetEnergy - this.energy) * 0.04;

    this.mood += (bands.mid - 0.3) * 0.01 + (Math.random() - 0.5) * 0.002 * this.autonomy;
    this.mood = Math.max(-1, Math.min(1, this.mood));

    const memIdx = Math.floor(this.age * 0.1) % this.memory.length;
    this.memory[memIdx] = this.memory[memIdx] * 0.98 + this.energy * 0.02;

    if (!this.mesh) return;

    const auto = this.autonomy * (0.4 + this.energy);
    let rotY = dt * (0.04 + this.mood * 0.03 + bands.mid * 0.1) * auto;
    let rotX = dt * (0.02 + bands.high * 0.05) * auto;

    // Apply signal-driven boosts
    if (this._spinBoost > 0) {
      rotY += dt * this._spinBoost;
      this._spinBoost *= 0.96;
    }

    this.mesh.rotation.y += rotY;
    this.mesh.rotation.x += rotX;

    // Tremor
    if (this._tremor > 0) {
      this.mesh.rotation.z = (Math.random() - 0.5) * 0.08 * this._tremor;
      this._tremor *= 0.94;
    } else {
      this.mesh.rotation.z = Math.sin(this.age * 0.11 + this.mood) * 0.12 * this.energy;
    }

    // Orbit
    if (this._orbitAmp > 0.001) {
      this._orbitT = (this._orbitT || 0) + dt * 2.2;
      this.mesh.position.x += Math.cos(this._orbitT) * this._orbitAmp * dt * 3;
      this.mesh.position.y += Math.sin(this._orbitT) * this._orbitAmp * dt * 3;
      this._orbitAmp *= 0.985;
    }

    // Natural breathe + audio
    this.updateColorMorphology(dt);
    const colorPulse = this._colorMorphology?.pulse || 0;
    const breathe = 1 + Math.sin(this.age * globalPulse * 0.5) * (0.04 * this.energy + colorPulse) + bands.bass * 0.25;
    this.mesh.scale.setScalar(this.baseScale * breathe);

    // Gentle autonomous drift
    this.mesh.position.x += Math.sin(this.age * 0.03 + this.id.length) * 0.0015 * auto;
    this.mesh.position.y += Math.cos(this.age * 0.025) * 0.0012 * auto;
  }

  interact(intensity = 0.5) {
    this.lastInteraction = Date.now();
    this.energy = Math.min(1.2, this.energy + intensity * 0.15);
    this.mood += (Math.random() - 0.3) * 0.2;
    const idx = Math.floor(Math.random() * this.memory.length);
    this.memory[idx] = Math.min(1, this.memory[idx] + intensity * 0.3);
    this.initLanguage();
  }

  toJSON() {
    return {
      id: this.id,
      type: this.type,
      born: this.born,
      age: this.age,
      energy: this.energy,
      mood: this.mood,
      memory: Array.from(this.memory),
      lineage: this.lineage,
      color1: this.color1,
      color2: this.color2,
      colorSignal: this._colorSignal,
      colorPhase: this._colorPhase,
      baseScale: this.baseScale,
      autonomy: this.autonomy,
      position: this.mesh ? { x: this.mesh.position.x, y: this.mesh.position.y, z: this.mesh.position.z } : null
    };
  }

  static fromJSON(data, meshFactory) {
    const form = new LivingForm({ type: data.type, color1: data.color1, color2: data.color2 });
    form.id = data.id;
    form.born = data.born;
    form.age = data.age || 0;
    form.energy = data.energy ?? 0.5;
    form.mood = data.mood ?? 0;
    form.memory = new Float32Array(data.memory || 16);
    form.lineage = data.lineage || [];
    form.baseScale = data.baseScale ?? 1;
    if (data.colorSignal) {
      form._colorPhase = Number.isFinite(data.colorPhase) ? data.colorPhase : form._colorPhase;
      form.setColorSignal(data.colorSignal);
      form._colorPhase = Number.isFinite(data.colorPhase) ? data.colorPhase : form._colorPhase;
    }
    form.autonomy = data.autonomy ?? 0.35;
    if (meshFactory) {
      form.mesh = meshFactory(form.type, form.color1, form.color2);
      if (data.position && form.mesh) {
        form.mesh.position.set(data.position.x, data.position.y, data.position.z);
      }
    }
    form.initLanguage();
    return form;
  }
}
