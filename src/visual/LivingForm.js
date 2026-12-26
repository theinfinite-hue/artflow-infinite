// LivingForm — geometric organism with energy, mood, memory, autonomy & private language
import { PrivateLanguage } from './PrivateLanguage.js';
import { advanceLivingState, getLivingExpression } from './LivingExpression.js';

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

  // Domain-only compatibility API. Rendering is owned by VisualEngine.animate().
  tick(dt, bands = { bass: 0, mid: 0, high: 0 }, globalPulse = 7.8, options = {}) {
    return advanceLivingState(this, dt, bands, globalPulse, options);
  }

  getExpression(inputs = {}) {
    return getLivingExpression(this, inputs);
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
