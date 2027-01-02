// LivingForm — geometric organism with energy, mood, memory, autonomy & private language
import { PrivateLanguage } from './PrivateLanguage.js';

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
    return this.language;
  }

  getDictionary() {
    this.initLanguage();
    return this.language.getLexiconForUser();
  }

  tick(dt, bands = { bass: 0, mid: 0, high: 0 }, globalPulse = 7.8) {
    // Domain-state update only; VisualEngine owns the rendered projection.
    const frameDt = Math.max(0, Math.min(Number.isFinite(dt) ? dt : 0, 0.05));
    const signals = {
      bass: Math.max(0, Math.min(1, Number(bands.bass) || 0)),
      mid: Math.max(0, Math.min(1, Number(bands.mid) || 0)),
      high: Math.max(0, Math.min(1, Number(bands.high) || 0))
    };
    this.age += frameDt;
    const targetEnergy = 0.35 + signals.bass * 0.5 + Math.sin(this.age * 0.07) * 0.08;
    this.energy += (targetEnergy - this.energy) * 0.04;
    this.mood += (signals.mid - 0.3) * 0.01 + (Math.random() - 0.5) * 0.002 * this.autonomy;
    this.mood = Math.max(-1, Math.min(1, this.mood));
    const memIdx = Math.floor(this.age * 0.1) % this.memory.length;
    this.memory[memIdx] = this.memory[memIdx] * 0.98 + this.energy * 0.02;
    const auto = this.autonomy * (0.4 + this.energy);
    let rotationY = frameDt * (0.04 + this.mood * 0.03 + signals.mid * 0.1) * auto;
    const rotationX = frameDt * (0.02 + signals.high * 0.05) * auto;
    if (this._spinBoost > 0) {
      rotationY += frameDt * this._spinBoost;
      this._spinBoost *= Math.pow(0.96, frameDt * 60);
    }
    let rotationZ;
    if (this._tremor > 0) {
      rotationZ = (Math.random() - 0.5) * 0.08 * this._tremor;
      this._tremor *= Math.pow(0.94, frameDt * 60);
    } else {
      rotationZ = Math.sin(this.age * 0.11 + this.mood) * 0.12 * this.energy;
    }
    let orbitX = 0, orbitY = 0;
    if (this._orbitAmp > 0.001) {
      this._orbitT = (this._orbitT || 0) + frameDt * 2.2;
      orbitX = Math.cos(this._orbitT) * this._orbitAmp * frameDt * 3;
      orbitY = Math.sin(this._orbitT) * this._orbitAmp * frameDt * 3;
      this._orbitAmp *= Math.pow(0.985, frameDt * 60);
    }
    const pulse = Math.max(0, Number(globalPulse) || 0);
    const scaleMultiplier = 1 + Math.sin(this.age * pulse * 0.5) * 0.04 * this.energy + signals.bass * 0.25;
    const driftX = Math.sin(this.age * 0.03 + this.id.length) * 0.0015 * auto;
    const driftY = Math.cos(this.age * 0.025) * 0.0012 * auto;
    return {
      rotationDelta: { x: rotationX, y: rotationY, z: rotationZ },
      positionDelta: { x: orbitX + driftX, y: orbitY + driftY, z: 0 },
      scaleMultiplier: Math.max(0.75, Math.min(1.35, scaleMultiplier))
    };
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
      baseScale: this.baseScale,
      autonomy: this.autonomy,
      position: this.mesh ? { x: this.mesh.position.x, y: this.mesh.position.y, z: this.mesh.position.z } : null,
      rotation: this.mesh ? { x: this.mesh.rotation.x, y: this.mesh.rotation.y, z: this.mesh.rotation.z } : null,
      drawingPoints: Array.isArray(this.drawingPoints)
        ? this.drawingPoints.map((point) => ({ x: point.x, y: point.y, z: point.z }))
        : null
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
    form.autonomy = data.autonomy ?? 0.35;
    form.drawingPoints = Array.isArray(data.drawingPoints)
      ? data.drawingPoints.map((point) => ({ x: point.x, y: point.y, z: point.z }))
      : null;
    if (meshFactory) {
      form.mesh = meshFactory(form.type, form.color1, form.color2);
      // Restore data is retained as domain metadata; VisualEngine applies
      // the projection when it registers this form with the active scene.
      form.restoreTransform = {
        position: data.position ? { x: data.position.x, y: data.position.y, z: data.position.z } : null,
        rotation: data.rotation ? { x: data.rotation.x, y: data.rotation.y, z: data.rotation.z } : null
      };
    }
    form.initLanguage();
    return form;
  }
}
