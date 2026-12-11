import { getStorage } from '../persistence/Storage.js';

/**
 * PrivateLanguage v2 — richer, collision-resistant, multi-modal,
 * intensity-scaled private vocabulary for LivingForms.
 *
 * Design principles:
 * - Embodied, sparse, hierarchical intensity
 * - Invented once, then frozen
 * - Multi-modal when possible (visual + haptic + optional sonic)
 * - Aesthetic coherence with luminous geometry
 */

const SIGNAL_LIBRARY = {
  // Kinetic
  scalePulse:        { modality: ['visual'],     family: 'kinetic',  urgency: 0.4, desc: 'quickly grows and shrinks like a heartbeat' },
  scaleHold:         { modality: ['visual'],     family: 'kinetic',  urgency: 0.5, desc: 'holds a noticeably larger or smaller size' },
  spinBurst:         { modality: ['visual'],     family: 'kinetic',  urgency: 0.6, desc: 'spins faster for a moment' },
  tremor:            { modality: ['visual'],     family: 'kinetic',  urgency: 0.7, desc: 'trembles with fine vibration' },
  drift:             { modality: ['visual'],     family: 'kinetic',  urgency: 0.3, desc: 'slowly drifts in a consistent direction' },
  orbit:             { modality: ['visual'],     family: 'kinetic',  urgency: 0.4, desc: 'makes a small circular orbit' },

  // Chromatic
  hueShift:          { modality: ['visual'],     family: 'color',    urgency: 0.5, desc: 'shifts its main hue' },
  dualSwap:          { modality: ['visual'],     family: 'color',    urgency: 0.5, desc: 'swaps primary and secondary colors' },
  satBreathe:        { modality: ['visual'],     family: 'color',    urgency: 0.3, desc: 'pulses its saturation' },
  tempSlide:         { modality: ['visual'],     family: 'color',    urgency: 0.4, desc: 'slides between warm and cool temperature' },

  // Luminous
  glowSpike:         { modality: ['visual'],     family: 'luminous', urgency: 0.6, desc: 'brightens sharply' },
  dimHold:           { modality: ['visual'],     family: 'luminous', urgency: 0.5, desc: 'dims and holds lower brightness' },
  wireframeFlash:    { modality: ['visual'],     family: 'luminous', urgency: 0.4, desc: 'briefly intensifies its wireframe' },

  // Multi-modal / Haptic
  softBuzz:          { modality: ['haptic'],     family: 'haptic',   urgency: 0.3, desc: 'gives a soft single vibration' },
  patternBuzz:       { modality: ['haptic'],     family: 'haptic',   urgency: 0.6, desc: 'vibrates in a short unique pattern' },
  urgentBuzz:        { modality: ['haptic'],     family: 'haptic',   urgency: 0.9, desc: 'produces a strong repeated vibration' },

  // Combined signatures (preferred for important events)
  heartbeat:         { modality: ['visual','haptic'], family: 'compound', urgency: 0.5, desc: 'pulses in size and gives a soft haptic heartbeat' },
  alertFlash:        { modality: ['visual','haptic'], family: 'compound', urgency: 0.8, desc: 'flashes brightness and vibrates urgently' },
  gentleDriftGlow:   { modality: ['visual'],     family: 'compound', urgency: 0.3, desc: 'drifts while softly glowing' },
  moodWarm:          { modality: ['visual'],     family: 'compound', urgency: 0.4, desc: 'warms its color temperature and breathes' },
  moodCool:          { modality: ['visual'],     family: 'compound', urgency: 0.4, desc: 'cools its color temperature and contracts slightly' }
};

const EVENT_CATALOG = {
  batteryLow:          { label: 'Battery is getting low',           defaultUrgency: 0.75, preferredFamilies: ['compound','haptic','luminous'] },
  batteryHigh:         { label: 'Battery is mostly full',           defaultUrgency: 0.3,  preferredFamilies: ['color','kinetic'] },
  batteryCharging:     { label: 'Device is charging',               defaultUrgency: 0.4,  preferredFamilies: ['luminous','color'] },
  ambientDark:         { label: 'Surroundings became dark',         defaultUrgency: 0.5,  preferredFamilies: ['luminous','color'] },
  ambientBright:       { label: 'Surroundings became bright',       defaultUrgency: 0.4,  preferredFamilies: ['color','kinetic'] },
  orientationFlat:     { label: 'Phone is lying flat',              defaultUrgency: 0.3,  preferredFamilies: ['kinetic'] },
  orientationUpright:  { label: 'Phone is held upright',            defaultUrgency: 0.3,  preferredFamilies: ['kinetic'] },
  orientationFaceDown: { label: 'Phone is face down',               defaultUrgency: 0.6,  preferredFamilies: ['compound','haptic'] },
  audioSpike:          { label: 'Loud sound detected',              defaultUrgency: 0.7,  preferredFamilies: ['compound','kinetic'] },
  silence:             { label: 'Quiet for a while',                defaultUrgency: 0.3,  preferredFamilies: ['luminous','color'] },
  userTouch:           { label: 'You touched me',                   defaultUrgency: 0.5,  preferredFamilies: ['kinetic','color'] },
  userNeglect:         { label: 'You have been away a long time',   defaultUrgency: 0.6,  preferredFamilies: ['compound','haptic'] },
  firstSpawn:          { label: 'I was born',                       defaultUrgency: 0.7,  preferredFamilies: ['compound','luminous'] },
  moodShiftPositive:   { label: 'My mood improved',                 defaultUrgency: 0.4,  preferredFamilies: ['color','compound'] },
  moodShiftNegative:   { label: 'My mood dropped',                  defaultUrgency: 0.5,  preferredFamilies: ['color','kinetic'] },
  energyPeak:          { label: 'Energy peaked',                    defaultUrgency: 0.5,  preferredFamilies: ['kinetic','luminous'] },
  timeDawn:            { label: 'Dawn arrived',                     defaultUrgency: 0.4,  preferredFamilies: ['color','luminous'] },
  timeNight:           { label: 'Night fell',                       defaultUrgency: 0.4,  preferredFamilies: ['color','luminous'] },
  safetyConcern:       { label: 'Something may need your attention',defaultUrgency: 0.85, preferredFamilies: ['compound','haptic'] }
};

export class PrivateLanguage {
  constructor(organismId) {
    this.organismId = organismId;
    this.lexicon = {}; // eventType → binding
    this.load();
  }

  communicate(eventType, intensity = 0.7, form = null) {
    const catalog = EVENT_CATALOG[eventType];
    if (!catalog) return null;

    let binding = this.lexicon[eventType];
    if (!binding) {
      binding = this.invent(eventType, catalog);
      this.lexicon[eventType] = binding;
      this.save();
      console.log(`[Language] ${this.organismId} invented “${binding.signal}” for ${eventType}`);
    }

    const effectiveIntensity = Math.min(1, intensity * (binding.strength || 0.7) * (catalog.defaultUrgency || 0.5) * 1.4);
    this.perform(binding.signal, effectiveIntensity, form, binding);
    binding.timesUsed = (binding.timesUsed || 0) + 1;
    binding.lastUsed = Date.now();
    this.save();
    return binding;
  }

  invent(eventType, catalog) {
    const usedSignals = Object.values(this.lexicon).map(b => b.signal);
    const usedCounts = usedSignals.reduce((acc, s) => { acc[s] = (acc[s] || 0) + 1; return acc; }, {});

    // Prefer signals from preferred families that are still under-used
    let candidates = Object.entries(SIGNAL_LIBRARY)
      .filter(([name, meta]) => {
        const familyMatch = !catalog.preferredFamilies || catalog.preferredFamilies.includes(meta.family);
        const underUsed = (usedCounts[name] || 0) < 2;
        return familyMatch && underUsed;
      })
      .map(([name]) => name);

    if (!candidates.length) {
      candidates = Object.keys(SIGNAL_LIBRARY).filter(n => (usedCounts[n] || 0) < 3);
    }
    if (!candidates.length) candidates = Object.keys(SIGNAL_LIBRARY);

    // Mild preference for compound signals on higher-urgency events
    if (catalog.defaultUrgency > 0.65) {
      const compounds = candidates.filter(n => SIGNAL_LIBRARY[n].family === 'compound');
      if (compounds.length) candidates = compounds;
    }

    const signal = candidates[Math.floor(Math.random() * candidates.length)];
    const meta = SIGNAL_LIBRARY[signal];

    return {
      signal,
      inventedAt: Date.now(),
      strength: 0.55 + Math.random() * 0.4,
      timesUsed: 0,
      lastUsed: null,
      hint: meta.desc,
      modalities: meta.modality,
      family: meta.family
    };
  }

  perform(signalName, intensity, form, binding) {
    if (!form?.mesh) return;
    const mesh = form.mesh;
    const s = Math.max(0.15, Math.min(1, intensity));
    const baseScale = form.baseScale || 1;

    const applyColor = (fn) => {
      mesh.traverse(o => {
        if (o.material?.color) fn(o.material);
      });
    };

    switch (signalName) {
      case 'scalePulse':
        mesh.scale.setScalar(baseScale * (1 + 0.4 * s));
        setTimeout(() => mesh.scale.setScalar(baseScale), 380);
        break;
      case 'scaleHold':
        form.baseScale = baseScale * (1 + 0.22 * (s > 0.5 ? 1 : -0.7));
        break;
      case 'spinBurst':
        form._spinBoost = (form._spinBoost || 0) + 3.2 * s;
        setTimeout(() => { form._spinBoost = Math.max(0, (form._spinBoost || 0) - 3.2 * s); }, 1100);
        break;
      case 'tremor':
        form._tremor = s;
        setTimeout(() => { form._tremor = 0; }, 900);
        break;
      case 'drift': {
        const seed = (form.id.charCodeAt(5) || 3) * 0.9;
        mesh.position.x += Math.cos(seed) * 0.18 * s;
        mesh.position.y += Math.sin(seed) * 0.18 * s;
        break;
      }
      case 'orbit':
        form._orbitT = 0;
        form._orbitAmp = 0.12 * s;
        break;
      case 'hueShift':
        applyColor(m => {
          const hsl = {}; m.color.getHSL(hsl);
          m.color.setHSL((hsl.h + 0.18 * s) % 1, hsl.s, hsl.l);
        });
        break;
      case 'dualSwap': {
        const tmp = form.color1;
        form.color1 = form.color2;
        form.color2 = tmp;
        applyColor((m, i = 0) => {
          m.color.set(form.color1);
        });
        break;
      }
      case 'satBreathe':
        applyColor(m => {
          const hsl = {}; m.color.getHSL(hsl);
          m.color.setHSL(hsl.h, Math.min(1, hsl.s + 0.35 * s), hsl.l);
          setTimeout(() => m.color.setHSL(hsl.h, hsl.s, hsl.l), 700);
        });
        break;
      case 'tempSlide':
        applyColor(m => {
          const hsl = {}; m.color.getHSL(hsl);
          // push toward warm or cool
          const target = s > 0.5 ? 0.08 : 0.55;
          m.color.setHSL(target, hsl.s, hsl.l);
        });
        break;
      case 'glowSpike':
        mesh.traverse(o => {
          if (o.material) {
            const orig = o.material.opacity ?? 0.75;
            o.material.opacity = Math.min(1, orig + 0.45 * s);
            setTimeout(() => { o.material.opacity = orig; }, 600);
          }
        });
        break;
      case 'dimHold':
        mesh.traverse(o => {
          if (o.material) o.material.opacity = Math.max(0.15, (o.material.opacity ?? 0.7) - 0.35 * s);
        });
        break;
      case 'wireframeFlash':
        mesh.traverse(o => {
          if (o.material) {
            o.material.wireframe = true;
            setTimeout(() => { /* leave wireframe as is for aesthetic */ }, 500);
          }
        });
        break;
      case 'softBuzz':
        this.haptic([35 * s]);
        break;
      case 'patternBuzz': {
        // Unique-ish handwriting from id
        const seed = form.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
        const pattern = [50, 30, 70, 30, 50].map(v => v * (0.6 + (seed % 5) * 0.08) * s);
        this.haptic(pattern);
        break;
      }
      case 'urgentBuzz':
        this.haptic([80, 40, 80, 40, 120]);
        break;
      case 'heartbeat':
        mesh.scale.setScalar(baseScale * (1 + 0.28 * s));
        setTimeout(() => mesh.scale.setScalar(baseScale), 280);
        setTimeout(() => {
          mesh.scale.setScalar(baseScale * (1 + 0.18 * s));
          setTimeout(() => mesh.scale.setScalar(baseScale), 220);
        }, 320);
        this.haptic([40, 60, 40]);
        break;
      case 'alertFlash':
        mesh.traverse(o => {
          if (o.material) {
            const orig = o.material.opacity ?? 0.7;
            o.material.opacity = 1;
            setTimeout(() => { o.material.opacity = orig; }, 200);
            setTimeout(() => { o.material.opacity = 1; setTimeout(() => { o.material.opacity = orig; }, 200); }, 280);
          }
        });
        this.haptic([90, 50, 90, 50, 140]);
        break;
      case 'gentleDriftGlow':
        mesh.position.x += 0.08 * s;
        mesh.traverse(o => { if (o.material) o.material.opacity = Math.min(1, (o.material.opacity ?? 0.7) + 0.2 * s); });
        break;
      case 'moodWarm':
        applyColor(m => {
          const hsl = {}; m.color.getHSL(hsl);
          m.color.setHSL(0.06, Math.min(1, hsl.s + 0.15), hsl.l);
        });
        mesh.scale.setScalar(baseScale * (1 + 0.08 * s));
        break;
      case 'moodCool':
        applyColor(m => {
          const hsl = {}; m.color.getHSL(hsl);
          m.color.setHSL(0.55, hsl.s, hsl.l);
        });
        mesh.scale.setScalar(baseScale * (1 - 0.06 * s));
        break;
      default:
        break;
    }
  }

  haptic(pattern) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (_) {}
  }

  getLexiconForUser() {
    return Object.entries(this.lexicon).map(([event, b]) => ({
      event,
      meaning: EVENT_CATALOG[event]?.label || event,
      signal: b.hint,
      modalities: b.modalities?.join(' + ') || 'visual',
      timesSeen: b.timesUsed || 0,
      invented: new Date(b.inventedAt).toLocaleString(),
      family: b.family
    })).sort((a, b) => (b.timesSeen || 0) - (a.timesSeen || 0));
  }

  save() {
    try {
      getStorage().setItem(`artflow-lang-${this.organismId}`, JSON.stringify(this.lexicon));
    } catch (error) {
      console.error(`Could not save the private language for ${this.organismId}.`, error);
    }
  }

  load() {
    try {
      const raw = getStorage().getItem(`artflow-lang-${this.organismId}`);
      if (raw) this.lexicon = JSON.parse(raw);
    } catch (error) {
      console.error(`Could not load the private language for ${this.organismId}.`, error);
    }
  }
}
