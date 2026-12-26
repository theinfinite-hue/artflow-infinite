// LivingForm — geometric organism with energy, mood, memory, autonomy & private language
import * as THREE from 'three';
import { PrivateLanguage } from './PrivateLanguage.js';
import { createOrganismState, reduceOrganism } from '../core/OrganismState.js';

let nextOrganismId = 1;
export const ORGANISM_SCHEMA = 'artflow-organism';
export const ORGANISM_SCHEMA_VERSION = 2;

export class LivingForm {
  constructor({ type = 'icosahedron', color1 = '#37e5ef', color2 = '#f04a9a', mesh = null } = {}) {
    this.id = 'org_' + (nextOrganismId++) + '_' + Math.random().toString(36).slice(2, 6);
    this.type = type;
    this.name = '';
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
    this.coreState = createOrganismState({
      organismId: this.id,
      type,
      name: this.name,
      createdAt: new Date(this.born).toISOString(),
      color1,
      color2
    });
  }

  dispatch(event, context = {}) {
    this.coreState = reduceOrganism(this.coreState, event, context);
    this.name = this.coreState.identity.name;
    const next = this.coreState.state;
    this.type = next.type;
    this.age = next.age;
    this.energy = next.energy;
    this.mood = next.mood;
    this.memory.set(next.memory.slice(0, this.memory.length));
    this.lineage = next.lineage;
    this.color1 = next.color1;
    this.color2 = next.color2;
    this.baseScale = next.baseScale;
    this.autonomy = next.autonomy;
    if (this.mesh && next.position) this.mesh.position.set(next.position.x, next.position.y, next.position.z);
    return this.coreState;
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
    const breathe = 1 + Math.sin(this.age * globalPulse * 0.5) * 0.04 * this.energy + bands.bass * 0.25;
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

  syncCoreState() {
    const position = this.mesh ? { x: this.mesh.position.x, y: this.mesh.position.y, z: this.mesh.position.z } : { x: 0, y: 0, z: 0 };
    this.coreState = {
      identity: { organismId: this.id, createdAt: new Date(this.born).toISOString(), name: this.name },
      state: { type: this.type, age: this.age, energy: this.energy, mood: this.mood, memory: Array.from(this.memory), lineage: this.lineage, color1: this.color1, color2: this.color2, baseScale: this.baseScale, autonomy: this.autonomy, position },
      metadata: { schema: ORGANISM_SCHEMA, version: ORGANISM_SCHEMA_VERSION, lastSavedAt: null }
    };
    return this.coreState;
  }

  toJSON() {
    this.syncCoreState();
    return {
      schema: ORGANISM_SCHEMA,
      version: ORGANISM_SCHEMA_VERSION,
      id: this.id,
      type: this.type,
      name: this.name,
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
      position: this.mesh ? { x: this.mesh.position.x, y: this.mesh.position.y, z: this.mesh.position.z } : null
    };
  }

  static validateData(data) {
    if (!data || typeof data !== 'object') throw new Error('Invalid organism data');
    if (data.schema && data.schema !== ORGANISM_SCHEMA) throw new Error('Unsupported organism schema');
    if (data.version != null && (!Number.isInteger(data.version) || data.version < 1 || data.version > ORGANISM_SCHEMA_VERSION)) {
      throw new Error('Unsupported organism version');
    }
    if (typeof data.id !== 'string' || data.id.length < 1 || data.id.length > 128) throw new Error('Invalid organism id');
    if (typeof data.type !== 'string' || data.type.length < 1 || data.type.length > 64) throw new Error('Invalid organism type');
    if (data.name != null && (typeof data.name !== 'string' || data.name.length > 48)) throw new Error('Invalid organism name');
    if (data.memory != null && (!Array.isArray(data.memory) || data.memory.length > 256)) throw new Error('Invalid organism memory');
    if (data.lineage != null && (!Array.isArray(data.lineage) || data.lineage.length > 128)) throw new Error('Invalid organism lineage');
    for (const key of ['energy', 'mood', 'baseScale', 'autonomy']) {
      if (data[key] != null && !Number.isFinite(Number(data[key]))) throw new Error('Invalid organism state');
    }
    return true;
  }

  static fromJSON(data, meshFactory) {
    LivingForm.validateData(data);
    const form = new LivingForm({ type: data.type, color1: data.color1, color2: data.color2 });
    form.id = data.id;
    form.name = typeof data.name === 'string' ? data.name.slice(0, 48) : '';
    form.born = data.born;
    form.age = data.age || 0;
    form.energy = data.energy ?? 0.5;
    form.mood = data.mood ?? 0;
    form.memory = new Float32Array(data.memory || 16);
    form.lineage = data.lineage || [];
    form.baseScale = data.baseScale ?? 1;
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
