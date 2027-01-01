import { Capacitor, registerPlugin } from "@capacitor/core";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { AudioEngine } from "./audio/AudioEngine.js";
import { ParticleSwarmController } from "./visual/ParticleSwarmController.js";
import { ParticleSwarmRenderer } from "./visual/ParticleSwarmRenderer.js";
import { createDefaultParticleTemplateSet } from "./visual/ParticleTemplateCatalog.js";
import { getParticleFeatureAddresses } from "./visual/ParticleSystemSpec.js";
import { LightInitiationController } from "./visual/LightInitiationController.js";
import { LightParticleField } from "./visual/LightParticleField.js";
import { PowerStateAdapter } from "./visual/PowerStateAdapter.js";
import { LightCompassGestureController } from "./visual/LightCompassGestureController.js";
const HomeRole = registerPlugin("HomeRole");
const AppInventory = registerPlugin("AppInventory");

// ─────────────────────────────────────────────────────────────
// Utilities
// ─────────────────────────────────────────────────────────────
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0));
const tracks = ['KICK', 'SNARE', 'HAT', 'LEAD', 'PAD', 'SUB', 'FX', 'VOX'];


const NAMED_COLORS = {
  cyan: '#37e5ef', magenta: '#f04a9a', violet: '#b66cff', amber: '#ffc45d',
  green: '#48e0a0', blue: '#3979ff', coral: '#ff6b6b', gold: '#ffd166',
  mint: '#00f5d4', rose: '#ff8fab', indigo: '#7b68ee', lime: '#c0ff33',
  peach: '#ff9a76', sky: '#7ec8e3', lavender: '#c3aed6', teal: '#2ec4b6'
};

const state = {
  mode: 'production',
  visualMode: 'hybrid',
  theme: 'cyan',
  pulse: 7.8,
  rotation: 0.45,
  depth: 0.5,
  brightness: 0.6,
  tone: 528,
  bassMap: 0.7,
  midMap: 0.6,
  highMap: 0.35,
  bpm: 110,
  patternLength: 16,          // expandable: 16 → 32 → 64 → 128
  grid: null,                 // filled below
  muted: Array(8).fill(false),
  step: 0,
  playing: false,
  audio: null,
  recorder: null,
  chunks: [],
  tool: 'select',
  selectedId: null,
  primaryColor: '#37e5ef',
  secondaryColor: '#f04a9a',
  shapes: [],
  selectedSampleId: null,     // currently highlighted sample in library
  micRecording: false
};

// Initialise empty pattern of current length
function createEmptyGrid(len = state.patternLength) {
  return Array.from({ length: tracks.length }, () => Array(len).fill(0));
}
state.grid = createEmptyGrid(16);
// seed a basic groove
state.grid[0] = [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0];
state.grid[1] = [0,0,0,0, 0.85,0,0,0, 0,0,0,0, 0.85,0,0,0];
state.grid[2] = [0,0,0.6,0, 0,0,0.6,0, 0,0,0.6,0, 0,0,0.6,0];


// ─────────────────────────────────────────────────────────────
// Haptics + UI Sounds
// ─────────────────────────────────────────────────────────────
function haptic(ms = 12) {
  try {
    if (navigator.vibrate) navigator.vibrate(ms);
  } catch (_) {}
}

class UISound {
  constructor() {
    this.ctx = null;
  }
  async ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    return this.ctx;
  }
  async blip(freq = 880, dur = 0.04, type = 'sine', gain = 0.08) {
    const ctx = await this.ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') await ctx.resume();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur + 0.02);
  }
  click() { this.blip(1200, 0.03, 'triangle', 0.06); }
  tick() { this.blip(600, 0.025, 'sine', 0.04); }
  whoosh() { this.blip(220, 0.12, 'sawtooth', 0.05); }
}
const uiSound = new UISound();

// Color splash visual feedback
function splashAt(x, y, color = '#37e5ef') {
  const el = document.createElement('div');
  el.className = 'splash';
  el.style.left = x - 40 + 'px';
  el.style.top = y - 40 + 'px';
  el.style.width = '80px';
  el.style.height = '80px';
  el.style.background = `radial-gradient(circle, ${color}aa 0%, transparent 70%)`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 650);
}

// ─────────────────────────────────────────────────────────────
// Legacy Audio Engine kept only as fallback reference (imported module is used)
// ─────────────────────────────────────────────────────────────
class LegacyAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.filter = null;
    this.analyser = null;
    this.streamDest = null;
    this.left = null;
    this.right = null;
    this.binauralGain = null;
    this.isoOsc = null;
    this.isoDepth = null;
    this.isoGate = null;
    this.noiseGain = null;
    this.noiseSource = null;
  }
  async init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('Web Audio is not supported.');
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.7;
    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 8000;
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.72;
    this.streamDest = this.ctx.createMediaStreamDestination();
    this.master.connect(this.filter);
    this.filter.connect(comp);
    comp.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
    this.analyser.connect(this.streamDest);
    this.createBinaural();
    this.createNoise();
    this.setCarrier(Number($('carrier').value));
    this.setBeat(Number($('beat').value));
    this.setVolume(Number($('volume').value));
    this.setTone(Number($('tone').value));
    this.setFilter(Number($('filter').value));
    this.setIso($('iso').checked);
    this.setNoise($('noise').checked);
    await this.ctx.resume();
    $('engine-status').textContent = 'AUDIO READY';
  }
  createBinaural() {
    const merger = this.ctx.createChannelMerger(2);
    this.left = this.ctx.createOscillator();
    this.right = this.ctx.createOscillator();
    this.left.type = this.right.type = 'sine';
    this.left.frequency.value = 216;
    this.right.frequency.value = 223.8;
    this.binauralGain = this.ctx.createGain();
    this.binauralGain.gain.value = 0.2;
    this.isoGate = this.ctx.createGain();
    this.isoGate.gain.value = 1;
    this.isoOsc = this.ctx.createOscillator();
    this.isoOsc.frequency.value = 7.8;
    this.isoDepth = this.ctx.createGain();
    this.isoDepth.gain.value = 0;
    this.isoOsc.connect(this.isoDepth);
    this.isoDepth.connect(this.isoGate.gain);
    this.left.connect(merger, 0, 0);
    this.right.connect(merger, 0, 1);
    merger.connect(this.isoGate);
    this.isoGate.connect(this.binauralGain);
    this.binauralGain.connect(this.master);
    this.left.start();
    this.right.start();
    this.isoOsc.start();
  }
  createNoise() {
    const length = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.532952;
      b5 = -0.7616 * b5 - w * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.04;
      b6 = w * 0.115926;
    }
    this.noiseSource = this.ctx.createBufferSource();
    this.noiseSource.buffer = buffer;
    this.noiseSource.loop = true;
    this.noiseGain = this.ctx.createGain();
    this.noiseGain.gain.value = 0;
    this.noiseSource.connect(this.noiseGain);
    this.noiseGain.connect(this.master);
    this.noiseSource.start();
  }
  setBeat(v) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.right.frequency.setTargetAtTime(Number($('carrier').value) + v, t, 0.03);
    this.isoOsc.frequency.setTargetAtTime(v, t, 0.03);
  }
  setCarrier(v) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.left.frequency.setTargetAtTime(v, t, 0.03);
    this.right.frequency.setTargetAtTime(v + Number($('beat').value), t, 0.03);
  }
  setVolume(v) {
    if (this.binauralGain) this.binauralGain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.04);
  }
  setTone(v) { state.tone = Number(v); }
  setFilter(v) {
    if (this.filter) this.filter.frequency.setTargetAtTime(v, this.ctx.currentTime, 0.04);
  }
  setIso(on) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.isoGate.gain.setTargetAtTime(on ? 0.65 : 1, t, 0.04);
    this.isoDepth.gain.setTargetAtTime(on ? 0.35 : 0, t, 0.04);
  }
  setNoise(on) {
    if (this.noiseGain) this.noiseGain.gain.setTargetAtTime(on ? 0.12 : 0, this.ctx.currentTime, 0.08);
  }
  trigger(track, time, velocity) {
    if (!this.ctx || !this.master) return;
    const t = time;
    const v = clamp(velocity, 0.05, 1);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const presets = [
      ['sine', 135, 38, 0.22, 0.9],
      ['triangle', 260, 90, 0.13, 0.55],
      ['square', 2200, 500, 0.045, 0.18],
      ['sawtooth', state.tone, state.tone * 0.65, 0.28, 0.18],
      ['sine', state.tone / 4, state.tone / 4, 0.65, 0.12],
      ['triangle', 55, 48, 0.32, 0.5]
    ][track];
    osc.type = presets[0];
    osc.frequency.setValueAtTime(presets[1], t);
    if (track <= 3) osc.frequency.exponentialRampToValueAtTime(Math.max(20, presets[2]), t + presets[3]);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(presets[4] * v, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + presets[3] + 0.02);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + presets[3] + 0.04);
  }
  fft() {
    if (!this.analyser) return null;
    const a = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(a);
    return a;
  }
  async startRecording(canvas) {
    await this.init();
    if (!canvas.captureStream) throw new Error('Canvas recording unavailable.');
    const video = canvas.captureStream(30);
    const audioTracks = this.streamDest.stream;
    const mixed = new MediaStream([...video.getVideoTracks(), ...audioTracks.getAudioTracks()]);
    const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
      .find((t) => MediaRecorder.isTypeSupported(t));
    if (!mime) throw new Error('WebM recording not supported.');
    const rec = new MediaRecorder(mixed, { mimeType: mime, videoBitsPerSecond: 6000000, audioBitsPerSecond: 192000 });
    state.chunks = [];
    rec.ondataavailable = (e) => { if (e.data.size) state.chunks.push(e.data); };
    rec.onstop = () => {
      const blob = new Blob(state.chunks, { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `artflow-infinite-${Date.now()}.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      video.getTracks().forEach((t) => t.stop());
    };
    rec.start(500);
    state.recorder = rec;
    return rec;
  }
}

// ─────────────────────────────────────────────────────────────
// Shape factory & Visual Engine (multi-object, selectable, morphable)
// ─────────────────────────────────────────────────────────────
let shapeIdCounter = 1;

function createShapeMesh(type, color1, color2, brightness) {
  const group = new THREE.Group();
  group.userData = { type, id: shapeIdCounter++, name: type, reactive: true };
  const mat = (c, wire = true) =>
    new THREE.MeshBasicMaterial({
      color: c,
      wireframe: wire,
      transparent: true,
      opacity: brightness
    });

  if (type === 'metatron') {
    const pts = [new THREE.Vector3(0, 0, 0)];
    for (let r = 1; r <= 2; r++)
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        pts.push(new THREE.Vector3(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35, 0));
      }
    const pairs = [];
    for (let i = 0; i < pts.length; i++)
      for (let j = i + 1; j < pts.length; j++) pairs.push(pts[i], pts[j]);
    const geo = new THREE.BufferGeometry().setFromPoints(pairs);
    group.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: color1, transparent: true, opacity: 0.75 })));
    group.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), mat(color2)));
  } else if (type === 'flower') {
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI) / 3;
      const x = i ? Math.cos(a) * 1.25 : 0;
      const y = i ? Math.sin(a) * 1.25 : 0;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.25, 0.014, 6, 96),
        new THREE.MeshBasicMaterial({ color: i ? color1 : color2 })
      );
      ring.position.set(x, y, 0);
      group.add(ring);
    }
  } else if (type === 'icosahedron') {
    group.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.8, 1), mat(color1)));
  } else if (type === 'torus') {
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(1.1 + i * 0.22, 0.014, 5, 100),
        new THREE.MeshBasicMaterial({ color: i % 2 ? color1 : color2 })
      );
      m.rotation.x = i * 0.28;
      group.add(m);
    }
  } else if (type === 'merkabah') {
    const a = new THREE.Mesh(new THREE.TetrahedronGeometry(1.9), mat(color1));
    const b = new THREE.Mesh(new THREE.TetrahedronGeometry(1.9), mat(color2));
    b.rotation.set(Math.PI, 0, Math.PI / 4);
    group.add(a, b);
  } else if (type === 'hypercube') {
    const a = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), mat(color1));
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 2.6), mat(color2));
    b.rotation.set(0.2, 0.2, 0.2);
    group.add(a, b);
    const v = [-1, 1];
    for (const x of v)
      for (const y of v)
        for (const z of v) {
          const line = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(x * 0.7, y * 0.7, z * 0.7),
              new THREE.Vector3(x * 1.3, y * 1.3, z * 1.3)
            ]),
            new THREE.LineBasicMaterial({ color: color1, transparent: true, opacity: 0.55 })
          );
          group.add(line);
        }
  } else if (type === 'sphere') {
    group.add(new THREE.Mesh(new THREE.SphereGeometry(1.5, 32, 24), mat(color1)));
  } else if (type === 'box') {
    group.add(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), mat(color1)));
  } else if (type === 'octahedron') {
    group.add(new THREE.Mesh(new THREE.OctahedronGeometry(1.7, 0), mat(color1)));
  } else if (type === 'particles') {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(400 * 3);
    for (let i = 0; i < p.length; i++) p[i] = (Math.random() - 0.5) * 6;
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    group.add(
      new THREE.Points(
        g,
        new THREE.PointsMaterial({ color: color1, size: 0.04, transparent: true, opacity: 0.7 })
      )
    );
  } else {
    // fallback
    group.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 0), mat(color1)));
  }

  // random gentle offset so multiple shapes don't stack
  group.position.set((Math.random() - 0.5) * 3.5, (Math.random() - 0.5) * 2.5, (Math.random() - 0.5) * 2);
  group.rotation.set(Math.random() * 0.4, Math.random() * Math.PI, Math.random() * 0.4);
  group.scale.setScalar(0.7 + Math.random() * 0.5);
  return group;
}

class VisualEngine {
  constructor(host) {
    this.host = host;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#05080f');
    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 120);
    this.camera.position.set(0, 0.6, 9);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.8));
    host.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enabled = false; // toggled by tool

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.particleSwarmRenderer = null;
    this.lightParticleField = null;
    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.shapes = []; // { id, mesh, baseScale, ... }
    this.drawingPoints = [];
    this.drawLine = null;
    this.bgParticles = null;
    this.buildBackgroundParticles();
    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);

    // pointer interactions
    this.renderer.domElement.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    this.renderer.domElement.addEventListener('pointermove', (e) => this.onPointerMove(e));
    this.renderer.domElement.addEventListener('pointerup', (e) => this.onPointerUp(e));
  }

  buildBackgroundParticles() {
    if (this.bgParticles) {
      this.scene.remove(this.bgParticles);
      this.bgParticles.geometry.dispose();
      this.bgParticles.material.dispose();
    }
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(600 * 3);
    for (let i = 0; i < p.length; i++) p[i] = (Math.random() - 0.5) * 28;
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.bgParticles = new THREE.Points(
      g,
      new THREE.PointsMaterial({ color: 0x37e5ef, size: 0.02, transparent: true, opacity: 0.35 })
    );
    this.scene.add(this.bgParticles);
  }

  attachParticleSwarm(controller, options = {}) {
    this.detachParticleSwarm();
    this.particleSwarmRenderer = new ParticleSwarmRenderer({
      controller,
      parent: this.root,
      ...options
    });
    return this.particleSwarmRenderer;
  }

  detachParticleSwarm() {
    if (!this.particleSwarmRenderer) return false;
    this.particleSwarmRenderer.dispose();
    this.particleSwarmRenderer = null;
    return true;
  }

  addShape(type) {
    const c1 = new THREE.Color(state.primaryColor);
    const c2 = new THREE.Color(state.secondaryColor);
    const mesh = createShapeMesh(type, c1, c2, state.brightness);
    this.root.add(mesh);
    const entry = {
      id: mesh.userData.id,
      mesh,
      type,
      baseScale: mesh.scale.x,
      color1: state.primaryColor,
      color2: state.secondaryColor
    };
    this.shapes.push(entry);
    state.shapes = this.shapes;
    this.updateShapeCount();
    this.select(entry.id);
    uiSound.whoosh();
    haptic(18);
    return entry;
  }

  select(id) {
    state.selectedId = id;
    this.shapes.forEach((s) => {
      s.mesh.traverse((o) => {
        if (o.material && o.material.opacity !== undefined) {
          o.material.opacity = s.id === id ? Math.min(1, state.brightness + 0.25) : state.brightness * 0.85;
        }
      });
    });
    const hud = $('selection-hud');
    if (id) {
      const s = this.shapes.find((x) => x.id === id);
      $('sel-name').textContent = s ? `${s.type} #${s.id}` : 'Shape';
      hud.hidden = false;
    } else {
      hud.hidden = true;
    }
  }

  deleteSelected() {
    if (!state.selectedId) return;
    const idx = this.shapes.findIndex((s) => s.id === state.selectedId);
    if (idx < 0) return;
    const [removed] = this.shapes.splice(idx, 1);
    this.unregisterLivingShape?.(removed);
    this.root.remove(removed.mesh);
    removed.mesh.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach((m) => m.dispose());
      }
    });
    state.selectedId = null;
    $('selection-hud').hidden = true;
    this.updateShapeCount();
    uiSound.click();
    haptic(25);
  }

  clearAll() {
    while (this.shapes.length) {
      state.selectedId = this.shapes[0].id;
      this.deleteSelected();
    }
  }

  applyColorToSelected(c1, c2) {
    const s = this.shapes.find((x) => x.id === state.selectedId);
    if (!s) return;
    s.color1 = c1;
    s.color2 = c2 || c1;
    const col1 = new THREE.Color(c1);
    const col2 = new THREE.Color(c2 || c1);
    let i = 0;
    s.mesh.traverse((o) => {
      if (o.material && o.material.color) {
        o.material.color = i++ % 2 === 0 ? col1 : col2;
      }
    });
    uiSound.tick();
    haptic(10);
  }

  updateShapeCount() {
    $('shape-count').textContent = `${this.shapes.length} shape${this.shapes.length === 1 ? '' : 's'}`;
  }

  setTool(tool) {
    state.tool = tool;
    this.controls.enabled = tool === 'orbit';
    document.querySelectorAll('.tool').forEach((b) => b.classList.toggle('active', b.dataset.tool === tool));
    this.renderer.domElement.style.cursor =
      tool === 'draw' ? 'crosshair' : tool === 'brush' ? 'cell' : tool === 'orbit' ? 'grab' : 'default';
  }

  onPointerDown(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    if (state.tool === 'select' || state.tool === 'brush') {
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.root.children, true);
      if (hits.length) {
        let obj = hits[0].object;
        while (obj && !obj.userData.id && obj.parent) obj = obj.parent;
        if (obj && obj.userData.id) {
          this.select(obj.userData.id);
          if (state.tool === 'brush') {
            this.applyColorToSelected(state.primaryColor, state.secondaryColor);
            splashAt(e.clientX, e.clientY, state.primaryColor);
          }
          haptic(8);
          return;
        }
      } else if (state.tool === 'select') {
        this.select(null);
      }
    }

    if (state.tool === 'draw') {
      this.drawingPoints = [];
      this._drawing = true;
      this.addDrawPoint(e);
    }
  }

  onPointerMove(e) {
    if (state.tool === 'draw' && this._drawing) {
      this.addDrawPoint(e);
    }
  }

  onPointerUp() {
    if (state.tool === 'draw' && this._drawing) {
      this._drawing = false;
      this.finalizeDrawing();
    }
  }

  addDrawPoint(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera({ x, y }, this.camera);
    // project onto z=0 plane
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const target = new THREE.Vector3();
    this.raycaster.ray.intersectPlane(plane, target);
    if (target) {
      this.drawingPoints.push(target.clone());
      if (this.drawLine) {
        this.root.remove(this.drawLine);
        this.drawLine.geometry.dispose();
      }
      if (this.drawingPoints.length > 1) {
        const geo = new THREE.BufferGeometry().setFromPoints(this.drawingPoints);
        this.drawLine = new THREE.Line(
          geo,
          new THREE.LineBasicMaterial({ color: state.primaryColor, linewidth: 2 })
        );
        this.root.add(this.drawLine);
      }
    }
  }

  finalizeDrawing() {
    if (this.drawingPoints.length < 3) {
      if (this.drawLine) {
        this.root.remove(this.drawLine);
        this.drawLine.geometry.dispose();
        this.drawLine = null;
      }
      this.drawingPoints = [];
      return;
    }
    // Convert path to a simple closed shape (line loop + optional fill approximation via tube)
    const curve = new THREE.CatmullRomCurve3(this.drawingPoints, true);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, Math.min(120, this.drawingPoints.length * 2), 0.04, 6, true),
      new THREE.MeshBasicMaterial({
        color: state.primaryColor,
        wireframe: false,
        transparent: true,
        opacity: state.brightness
      })
    );
    tube.userData = { type: 'drawing', id: shapeIdCounter++, name: 'drawing', reactive: true };
    this.root.add(tube);
    const entry = {
      id: tube.userData.id,
      mesh: tube,
      type: 'drawing',
      baseScale: 1,
      color1: state.primaryColor,
      color2: state.secondaryColor
    };
    this.shapes.push(entry);
    this.registerLivingShape?.(entry);
    if (this.drawLine) {
      this.root.remove(this.drawLine);
      this.drawLine.geometry.dispose();
      this.drawLine = null;
    }
    this.drawingPoints = [];
    this.updateShapeCount();
    this.select(tube.userData.id);
    uiSound.whoosh();
    haptic(20);
  }

  bands(fft) {
    if (!fft) return { bass: 0, mid: 0, high: 0 };
    const avg = (a, b) => {
      let s = 0;
      for (let i = a; i < b; i++) s += fft[i] || 0;
      return s / Math.max(1, b - a) / 255;
    };
    return { bass: avg(1, 8), mid: avg(8, 48), high: avg(48, 160) };
  }

  animate() {
    requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;
    const fft = state.audio?.fft();
    const bands = this.bands(fft);
    const active = state.visualMode !== 'independent';
    const pulse = state.visualMode === 'audio' && active ? 0 : Math.sin(t * Math.PI * 2 * state.pulse);
    const audioExpand = active ? bands.bass * state.bassMap : 0;

    // LivingForm is the sole transform owner for registered organisms.
    this.shapes.forEach((s, i) => {
      if (s.livingId && this.livingFormsByShapeId?.has(s.id)) return;
      const mesh = s.mesh;
      const scale = s.baseScale * (1 + audioExpand * 0.45 + pulse * 0.03 * state.depth);
      mesh.scale.setScalar(scale);
      mesh.rotation.y += dt * (0.06 + bands.mid * state.midMap * 0.7) * state.rotation * (i % 2 ? 1 : -0.85);
      mesh.rotation.x += dt * (0.03 + bands.high * state.highMap * 0.35);
      mesh.rotation.z = Math.sin(t * 0.11 + i) * 0.1 * state.depth;
    });

    // One authoritative simulation step per rendered frame, using the real capped frame delta.
    this.livingFormsByShapeId?.forEach((form) => form.tick(dt, bands, state.pulse));

    if (this.bgParticles) {
      this.bgParticles.rotation.y -= dt * 0.02;
      this.bgParticles.rotation.x += dt * 0.008;
      this.bgParticles.material.opacity = 0.25 + bands.high * 0.35;
    }

    this.lightParticleField?.update(dt * 1000, t);
    this.particleSwarmRenderer?.update(t);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    // readouts (shared)
    const lowEl = $('low-readout');
    if (lowEl) {
      // optional legacy readouts may not exist
    }
  }

  resize() {
    const w = Math.max(1, this.host.clientWidth);
    const h = Math.max(1, this.host.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  screenshot() {
    const a = document.createElement('a');
    a.download = `artflow-infinite-${Date.now()}.png`;
    a.href = this.renderer.domElement.toDataURL('image/png');
    a.click();
  }
}

// ─────────────────────────────────────────────────────────────
// App bootstrap
// ─────────────────────────────────────────────────────────────
const audio = new AudioEngine();
state.audio = audio;
let visual = null;
let lightPowerAdapter = null;
let lightSaveTimer = null;
const LIGHT_FIELD_STORAGE_KEY = 'artflow.lightInitiation.v1';

function loadLightFieldSnapshot() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LIGHT_FIELD_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function saveLightFieldSnapshot() {
  if (typeof localStorage === 'undefined' || !visual?.lightParticleField) return false;
  try {
    localStorage.setItem(LIGHT_FIELD_STORAGE_KEY,
      JSON.stringify(visual.lightParticleField.toJSON()));
    return true;
  } catch (_) {
    return false;
  }
}

function clearLightFieldSnapshot() {
  if (typeof localStorage === 'undefined') return;
  try { localStorage.removeItem(LIGHT_FIELD_STORAGE_KEY); } catch (_) { /* storage may be locked */ }
}

function makeSequencer() {
  const root = $('sequencer');
  if (!root) return;
  root.innerHTML = '';
  root.style.setProperty('--steps', state.patternLength);
  const len = state.patternLength;

  // Ensure grid matches length
  while (state.grid.length < tracks.length) state.grid.push(Array(len).fill(0));
  state.grid.forEach((row, i) => {
    if (row.length < len) {
      state.grid[i] = row.concat(Array(len - row.length).fill(0));
    } else if (row.length > len) {
      state.grid[i] = row.slice(0, len);
    }
  });

  tracks.forEach((name, t) => {
    const label = document.createElement('div');
    const hasSample = audio.trackSamples && audio.trackSamples[t];
    label.className = 'track-name' + (state.muted[t] ? ' muted' : '') + (hasSample ? ' has-sample' : '');
    label.textContent = name + (hasSample ? ' ●' : '');
    label.title = hasSample
      ? 'Sample assigned — click to mute, long-press or use sample list to reassign'
      : 'Click to mute · select a sample first then click track to assign';
    label.onclick = () => {
      // If a sample is selected in library → assign it
      if (state.selectedSampleId) {
        audio.assignSampleToTrack(t, state.selectedSampleId);
        state.selectedSampleId = null;
        renderSampleList();
        makeSequencer();
        uiSound.whoosh();
        haptic(15);
        return;
      }
      state.muted[t] = !state.muted[t];
      label.classList.toggle('muted', state.muted[t]);
      uiSound.tick();
      haptic(8);
    };
    root.append(label);

    for (let s = 0; s < len; s++) {
      const b = document.createElement('button');
      b.className = 'step' + (state.grid[t][s] ? ' on' : '');
      b.dataset.track = t;
      b.dataset.step = s;
      b.setAttribute('aria-label', `${name} step ${s + 1}`);
      b.onclick = () => {
        state.grid[t][s] = state.grid[t][s] ? 0 : 0.8;
        b.classList.toggle('on', !!state.grid[t][s]);
        uiSound.click();
        haptic(6);
      };
      root.append(b);
    }
  });

  if ($('seq-label')) {
    $('seq-label').textContent = `${len}-STEP · ${tracks.length} VOICES · SCROLLABLE`;
  }
}

function updatePlayhead() {
  const cells = [...document.querySelectorAll('#sequencer .step')];
  const len = state.patternLength;
  cells.forEach((c, i) => {
    const stepIdx = i % len;
    c.classList.toggle('playhead', stepIdx === state.step);
  });
}

let timer = null;
let nextTime = 0;

function scheduler() {
  if (!audio.ctx) return;
  const interval = 60 / state.bpm / 4;
  const len = state.patternLength;
  while (nextTime < audio.ctx.currentTime + 0.12) {
    const step = state.step;
    for (let t = 0; t < tracks.length; t++) {
      if (state.grid[t] && state.grid[t][step] > 0 && !state.muted[t]) {
        audio.trigger(t, nextTime, state.grid[t][step], state.tone);
      }
    }
    const delay = Math.max(0, (nextTime - audio.ctx.currentTime) * 1000);
    setTimeout(() => {
      if (state.playing) updatePlayhead();
    }, delay);
    nextTime += interval;
    state.step = (state.step + 1) % len;
  }
}

async function togglePlay() {
  if (!state.playing) {
    try {
      await audio.init();
      state.playing = true;
      state.step = 0;
      nextTime = audio.ctx.currentTime + 0.03;
      timer = setInterval(scheduler, 25);
      $('play').textContent = '■ STOP';
      $('play').classList.add('playing');
      $('engine-status').textContent = 'SEQUENCER RUNNING';
      uiSound.whoosh();
      haptic(20);
    } catch (e) {
      $('engine-status').textContent = e.message;
    }
  } else {
    state.playing = false;
    clearInterval(timer);
    $('play').textContent = '▶ START';
    $('play').classList.remove('playing');
    $('engine-status').textContent = 'AUDIO READY';
    document.querySelectorAll('.playhead').forEach((x) => x.classList.remove('playhead'));
    uiSound.click();
  }
}

function extendPattern() {
  const next = Math.min(128, state.patternLength * 2);
  if (next === state.patternLength) return;
  state.grid = state.grid.map(row => {
    const copy = row.slice();
    while (copy.length < next) copy.push(...row.slice(0, Math.min(row.length, next - copy.length)));
    return copy.slice(0, next);
  });
  state.patternLength = next;
  makeSequencer();
  uiSound.whoosh();
  haptic(18);
}

function renderSampleList() {
  const list = $('sample-list');
  if (!list || !audio.samples) return;
  const items = audio.getSampleList();
  list.innerHTML = items.length
    ? items.map(s => `
      <div class="sample-item ${state.selectedSampleId === s.id ? 'selected' : ''}" data-id="${s.id}">
        <span>${s.name}</span>
        <span class="dur">${s.duration.toFixed(1)}s · ${s.type}</span>
      </div>`).join('')
    : '<div class="hint">No samples yet — import or record</div>';

  list.querySelectorAll('.sample-item').forEach(el => {
    el.onclick = () => {
      state.selectedSampleId = el.dataset.id;
      renderSampleList();
      uiSound.tick();
    };
  });
}

function bindRange(id, out, format, fn) {
  const el = $(id);
  if (!el) return;
  el.oninput = (e) => {
    const v = Number(e.target.value);
    if ($(out)) $(out).textContent = format(v);
    fn?.(v);
  };
}

function hslToHex(h, s, l) {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function setupColorUI() {
  const hue = $('hue');
  const sat = $('sat');
  const light = $('light');
  const updateFromSliders = () => {
    const hex = hslToHex(Number(hue.value), Number(sat.value), Number(light.value));
    state.primaryColor = hex;
    $('color-primary').value = hex;
    $('hue-out').textContent = Math.round(hue.value) + '°';
    $('sat-out').textContent = Math.round(sat.value) + '%';
    $('light-out').textContent = Math.round(light.value) + '%';
  };
  [hue, sat, light].forEach((el) => (el.oninput = updateFromSliders));

  $('color-primary').oninput = (e) => {
    state.primaryColor = e.target.value;
  };
  $('color-secondary').oninput = (e) => {
    state.secondaryColor = e.target.value;
  };

  $('apply-color').onclick = () => {
    if (visual) visual.applyColorToSelected(state.primaryColor, state.secondaryColor);
    splashAt(window.innerWidth / 2, window.innerHeight / 2, state.primaryColor);
  };

  // Color search
  const search = $('color-search');
  const sug = $('color-suggestions');
  search.oninput = () => {
    const q = search.value.trim().toLowerCase();
    if (!q) {
      sug.hidden = true;
      return;
    }
    const matches = Object.entries(NAMED_COLORS).filter(
      ([name, hex]) => name.includes(q) || hex.includes(q)
    );
    if (!matches.length) {
      sug.hidden = true;
      return;
    }
    sug.innerHTML = matches
      .map(
        ([name, hex]) =>
          `<button type="button" data-hex="${hex}"><span class="swatch" style="background:${hex}"></span>${name} ${hex}</button>`
      )
      .join('');
    sug.hidden = false;
    sug.querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        state.primaryColor = b.dataset.hex;
        $('color-primary').value = b.dataset.hex;
        search.value = '';
        sug.hidden = true;
        uiSound.tick();
      };
    });
  };

  // Palette swatches
  const row = $('palette-swatches');
  row.innerHTML = Object.entries(NAMED_COLORS)
    .slice(0, 12)
    .map(([name, hex]) => `<button type="button" title="${name}" style="background:${hex}" data-hex="${hex}"></button>`)
    .join('');
  row.querySelectorAll('button').forEach((b) => {
    b.onclick = () => {
      state.primaryColor = b.dataset.hex;
      $('color-primary').value = b.dataset.hex;
      uiSound.tick();
      haptic(6);
    };
  });
}

function bindAppDrawer() {
  const toggle = $('app-drawer-button');
  const drawer = $('app-drawer');
  const closeButton = $('app-drawer-close');
  const search = $('app-search');
  const grid = $('app-drawer-grid');
  const status = $('app-drawer-status');
  const allFilter = $('app-filter-all');
  const favoritesFilter = $('app-filter-favorites');
  const favoriteCount = $('app-favorite-count');
  if (!toggle || !drawer || !closeButton || !search || !grid || !status
      || !allFilter || !favoritesFilter || !favoriteCount) return;

  if (Capacitor.getPlatform() !== 'android') {
    toggle.hidden = true;
    return;
  }
  toggle.hidden = false;

  const FAVORITES_KEY = 'artflow.launcher.favorites.v1';
  const RECENTS_KEY = 'artflow.launcher.recents.v1';
  const FAVORITE_ORDER_KEY = 'artflow.launcher.favorite-order.v1';
  let apps = [];
  let favorites = new Set();
  let recents = [];
  let favoriteOrder = [];
  let activeFilter = 'all';

  const readList = (key) => {
    try {
      const value = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
    } catch (_) {
      return [];
    }
  };
  const writeList = (key, values) => {
    try { localStorage.setItem(key, JSON.stringify(values)); } catch (_) { /* storage may be unavailable */ }
  };
  favorites = new Set(readList(FAVORITES_KEY));
  recents = readList(RECENTS_KEY).slice(0, 12);
  favoriteOrder = readList(FAVORITE_ORDER_KEY).filter((name) => favorites.has(name));
  for (const packageName of favorites) {
    if (!favoriteOrder.includes(packageName)) favoriteOrder.push(packageName);
  }
  writeList(FAVORITE_ORDER_KEY, favoriteOrder);

  const close = () => {
    drawer.hidden = true;
    drawer.setAttribute('aria-hidden', 'true');
    toggle.focus();
  };

  const setFilter = (filter) => {
    activeFilter = filter;
    allFilter.classList.toggle('active', filter === 'all');
    favoritesFilter.classList.toggle('active', filter === 'favorites');
    allFilter.setAttribute('aria-pressed', String(filter === 'all'));
    favoritesFilter.setAttribute('aria-pressed', String(filter === 'favorites'));
    render();
  };

  const moveFavorite = (packageName, direction) => {
    const index = favoriteOrder.indexOf(packageName);
    const nextIndex = index + direction;
    if (index < 0 || nextIndex < 0 || nextIndex >= favoriteOrder.length) return;
    [favoriteOrder[index], favoriteOrder[nextIndex]] = [favoriteOrder[nextIndex], favoriteOrder[index]];
    writeList(FAVORITE_ORDER_KEY, favoriteOrder);
    render();
  };

  const render = () => {
    const query = search.value.trim().toLocaleLowerCase();
    const matching = apps.filter((app) => {
      const label = String(app.label || app.packageName).toLocaleLowerCase();
      return label.includes(query) && (activeFilter !== 'favorites' || favorites.has(app.packageName));
    });
    const orderRank = new Map((activeFilter === 'favorites' ? favoriteOrder : recents)
      .map((packageName, index) => [packageName, index]));
    matching.sort((a, b) => {
      const aRank = orderRank.has(a.packageName) ? orderRank.get(a.packageName) : Number.MAX_SAFE_INTEGER;
      const bRank = orderRank.has(b.packageName) ? orderRank.get(b.packageName) : Number.MAX_SAFE_INTEGER;
      if (aRank !== bRank) return aRank - bRank;
      return String(a.label || a.packageName).localeCompare(String(b.label || b.packageName));
    });

    favoriteCount.textContent = String(favorites.size);
    const fragment = document.createDocumentFragment();
    grid.replaceChildren();

    for (const app of matching) {
      const labelText = String(app.label || app.packageName);
      const tile = document.createElement('article');
      tile.className = 'app-drawer-tile';

      const launch = document.createElement('button');
      launch.type = 'button';
      launch.className = 'app-drawer-launch';
      launch.setAttribute('aria-label', 'Launch ' + labelText);

      const icon = app.iconBase64 ? document.createElement('img') : document.createElement('span');
      icon.className = 'app-drawer-icon';
      icon.setAttribute('aria-hidden', 'true');
      if (app.iconBase64) {
        icon.classList.add('app-drawer-native-icon');
        icon.alt = '';
        icon.decoding = 'async';
        icon.src = 'data:image/png;base64,' + app.iconBase64;
      } else {
        icon.textContent = labelText.trim().charAt(0).toLocaleUpperCase() || '•';
      }

      const label = document.createElement('span');
      label.className = 'app-drawer-label';
      label.textContent = labelText;
      launch.append(icon, label);

      const favorite = document.createElement('button');
      favorite.type = 'button';
      favorite.className = 'app-drawer-favorite';
      const isFavorite = favorites.has(app.packageName);
      favorite.textContent = isFavorite ? '★' : '☆';
      favorite.setAttribute('aria-pressed', String(isFavorite));
      favorite.setAttribute('aria-label', (isFavorite ? 'Remove ' : 'Add ') + labelText + (isFavorite ? ' from' : ' to') + ' favorites');
      favorite.addEventListener('click', () => {
        if (favorites.has(app.packageName)) {
          favorites.delete(app.packageName);
          favoriteOrder = favoriteOrder.filter((name) => name !== app.packageName);
        } else {
          favorites.add(app.packageName);
          favoriteOrder.push(app.packageName);
        }
        writeList(FAVORITES_KEY, [...favorites]);
        writeList(FAVORITE_ORDER_KEY, favoriteOrder);
        render();
      });

      launch.addEventListener('click', async () => {
        launch.disabled = true;
        status.textContent = 'Opening ' + labelText + '…';
        try {
          await AppInventory.launchApp({
            packageName: app.packageName,
            activityName: app.activityName
          });
          recents = [app.packageName, ...recents.filter((name) => name !== app.packageName)].slice(0, 12);
          writeList(RECENTS_KEY, recents);
          close();
        } catch (_) {
          launch.disabled = false;
          status.textContent = 'Android could not open ' + labelText + '.';
        }
      });

      tile.append(launch, favorite);
      if (activeFilter === 'favorites') {
        const order = document.createElement('div');
        order.className = 'app-favorite-order';
        const position = favoriteOrder.indexOf(app.packageName);
        const earlier = document.createElement('button');
        earlier.type = 'button';
        earlier.className = 'app-favorite-order-button';
        earlier.textContent = '↑';
        earlier.disabled = position <= 0;
        earlier.setAttribute('aria-label', 'Move ' + labelText + ' earlier in favorites');
        earlier.addEventListener('click', () => moveFavorite(app.packageName, -1));
        const later = document.createElement('button');
        later.type = 'button';
        later.className = 'app-favorite-order-button';
        later.textContent = '↓';
        later.disabled = position < 0 || position >= favoriteOrder.length - 1;
        later.setAttribute('aria-label', 'Move ' + labelText + ' later in favorites');
        later.addEventListener('click', () => moveFavorite(app.packageName, 1));
        order.append(earlier, later);
        tile.append(order);
      }
      fragment.append(tile);
    }

    grid.append(fragment);
    status.textContent = matching.length
      ? matching.length + (activeFilter === 'favorites' ? ' favorite app' : ' app') + (matching.length === 1 ? '' : 's')
      : (activeFilter === 'favorites' && !query
        ? 'No favorites yet. Tap ☆ on an app to pin it here.'
        : (apps.length ? 'No matching apps.' : 'No launchable apps were found.'));
  };

  const open = async () => {
    drawer.hidden = false;
    drawer.setAttribute('aria-hidden', 'false');
    search.value = '';
    setFilter('all');
    status.textContent = 'Loading installed apps…';
    grid.replaceChildren();
    try {
      const result = await AppInventory.listApps();
      apps = Array.isArray(result.apps) ? result.apps : [];
      const installedPackages = new Set(apps.map((app) => app.packageName));
      const installedFavorites = [...favorites].filter((packageName) => installedPackages.has(packageName));
      if (installedFavorites.length !== favorites.size) {
        favorites = new Set(installedFavorites);
        writeList(FAVORITES_KEY, installedFavorites);
      }
      const validOrder = favoriteOrder.filter((packageName) => favorites.has(packageName));
      for (const packageName of favorites) {
        if (!validOrder.includes(packageName)) validOrder.push(packageName);
      }
      if (validOrder.join('|') !== favoriteOrder.join('|')) {
        favoriteOrder = validOrder;
        writeList(FAVORITE_ORDER_KEY, favoriteOrder);
      }
      recents = recents.filter((packageName) => installedPackages.has(packageName));
      writeList(RECENTS_KEY, recents);
      render();
      search.focus();
    } catch (_) {
      status.textContent = 'App inventory is unavailable in this Android build.';
    }
  };

  toggle.addEventListener('click', open);
  closeButton.addEventListener('click', close);
  allFilter.addEventListener('click', () => setFilter('all'));
  favoritesFilter.addEventListener('click', () => setFilter('favorites'));
  search.addEventListener('input', render);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !drawer.hidden) close();
  });
}

function bindHomeLauncherAction() {
  const button = $('home-launcher');
  if (!button) return;
  if (Capacitor.getPlatform() !== 'android') {
    button.hidden = true;
    return;
  }
  button.hidden = false;

  const refresh = async () => {
    try {
      const status = await HomeRole.getStatus();
      button.textContent = status.isHome ? 'ARTFLOW HOME' : 'SET AS HOME';
      button.disabled = Boolean(status.isHome);
      button.title = status.isHome
        ? 'ArtFlow Infinite is your Android Home app'
        : 'Ask Android to make ArtFlow Infinite your Home app';
    } catch (_) {
      button.textContent = 'HOME UNAVAILABLE';
      button.disabled = true;
      button.title = 'Android Home-role support is unavailable in this build';
    }
  };

  button.onclick = async () => {
    button.disabled = true;
    try {
      const result = await HomeRole.requestHomeRole();
      if (result.settingsOpened) {
        button.textContent = 'CHOOSE ARTFLOW IN SETTINGS';
        button.disabled = false;
        return;
      }
      await refresh();
    } catch (_) {
      button.disabled = false;
      button.textContent = 'SET AS HOME';
      button.title = 'Android did not open the Home-role request';
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
  refresh();
}

function bindUI() {
  $('play').onclick = togglePlay;
  bindHomeLauncherAction();
  bindAppDrawer();
  $('bpm').oninput = (e) => {
    state.bpm = clamp(e.target.value, 40, 240);
  };

  bindRange('beat', 'beat-out', (v) => v.toFixed(1) + ' Hz', (v) => audio.setBeat(v));
  bindRange('carrier', 'carrier-out', (v) => v + ' Hz', (v) => audio.setCarrier(v));
  bindRange('tone', 'tone-out', (v) => v + ' Hz', (v) => audio.setTone(v));
  bindRange('volume', 'volume-out', (v) => Math.round(v * 100) + '%', (v) => audio.setVolume(v));
  bindRange('filter', 'filter-out', (v) => Math.round(v).toLocaleString() + ' Hz', (v) => audio.setFilter(v));
  $('iso').onchange = (e) => {
    audio.setIso(e.target.checked);
    uiSound.tick();
  };
  $('noise').onchange = (e) => {
    audio.setNoise(e.target.checked);
    uiSound.tick();
  };

  bindRange('pulse', 'pulse-out', (v) => v.toFixed(1) + ' Hz', (v) => (state.pulse = v));
  bindRange('rotation', 'rotation-out', (v) => Math.round(v * 100) + '%', (v) => (state.rotation = v));
  bindRange('depth', 'depth-out', (v) => Math.round(v * 100) + '%', (v) => (state.depth = v));
  bindRange('brightness', 'brightness-out', (v) => Math.round(v * 100) + '%', (v) => (state.brightness = v));
  bindRange('bass-map', 'bass-map-out', (v) => Math.round(v * 100) + '%', (v) => (state.bassMap = v));
  bindRange('mid-map', 'mid-map-out', (v) => Math.round(v * 100) + '%', (v) => (state.midMap = v));
  bindRange('high-map', 'high-map-out', (v) => Math.round(v * 100) + '%', (v) => (state.highMap = v));

  $('visual-mode').onchange = (e) => {
    state.visualMode = e.target.value;
    $('mode-label').textContent = e.target.value.toUpperCase();
    uiSound.tick();
  };

  // Shape palette
  document.querySelectorAll('#shape-palette button').forEach((btn) => {
    btn.onclick = () => {
      if (visual) visual.addShape(btn.dataset.shape);
      splashAt(
        btn.getBoundingClientRect().left + 20,
        btn.getBoundingClientRect().top + 20,
        state.primaryColor
      );
    };
  });

  // Tools
  document.querySelectorAll('.tool').forEach((btn) => {
    btn.onclick = () => {
      if (visual) visual.setTool(btn.dataset.tool);
      uiSound.click();
      haptic(10);
    };
  });

  $('sel-delete').onclick = () => visual?.deleteSelected();
  $('clear-scene').onclick = () => {
    visual?.clearAll();
    uiSound.whoosh();
  };
  $('randomize').onclick = () => {
    visual?.clearAll();
    const types = ['metatron', 'flower', 'icosahedron', 'torus', 'merkabah', 'sphere', 'octahedron', 'particles'];
    for (let i = 0; i < 4 + Math.floor(Math.random() * 4); i++) {
      visual?.addShape(types[Math.floor(Math.random() * types.length)]);
    }
  };

  $('snapshot').onclick = () => {
    visual?.screenshot();
    uiSound.click();
  };

  async function toggleRecord(button, status) {
    try {
      if (state.recorder?.state === 'recording') {
        state.recorder.stop();
        button.textContent = '● RECORD A/V';
        status.textContent = 'Finalizing WebM…';
        return;
      }
      await audio.init();
      await audio.startRecording(visual.renderer.domElement);
      button.textContent = '■ STOP & SAVE';
      status.textContent = 'Recording audio + visual…';
      uiSound.whoosh();
    } catch (e) {
      status.textContent = e.message;
    }
  }
  $('lab-record').onclick = () => toggleRecord($('lab-record'), $('record-state'));
  $('record').onclick = () => toggleRecord($('record'), $('engine-status'));

  $('clear').onclick = () => {
    state.grid = createEmptyGrid(state.patternLength);
    makeSequencer();
    uiSound.click();
  };
  $('random').onclick = () => {
    state.grid = state.grid.map((row, t) =>
      row.map((_, s) =>
        Math.random() < (t === 0 && s % 4 === 0 ? 0.85 : t === 2 && s % 2 === 0 ? 0.65 : 0.18)
          ? 0.45 + Math.random() * 0.5
          : 0
      )
    );
    makeSequencer();
    uiSound.whoosh();
  };

  // Extend pattern length (infinite-feel)
  if ($('btn-extend')) {
    $('btn-extend').onclick = () => extendPattern();
  }

  // Sample import
  if ($('btn-import-sample') && $('sample-import')) {
    $('btn-import-sample').onclick = () => $('sample-import').click();
    $('sample-import').onchange = async (e) => {
      const files = [...(e.target.files || [])];
      for (const f of files) {
        try {
          await audio.loadSampleFromFile(f);
        } catch (err) {
          console.warn('Sample load failed', err);
        }
      }
      renderSampleList();
      uiSound.whoosh();
      haptic(12);
      e.target.value = '';
    };
  }

  // Mic record
  if ($('btn-mic-record')) {
    $('btn-mic-record').onclick = async () => {
      if (!state.micRecording) {
        try {
          const { done } = await audio.startMicRecord();
          state.micRecording = true;
          $('btn-mic-record').textContent = '■ STOP MIC';
          $('btn-mic-record').classList.add('primary');
          done.then(id => {
            state.micRecording = false;
            $('btn-mic-record').textContent = '● MIC REC';
            $('btn-mic-record').classList.remove('primary');
            if (id) {
              renderSampleList();
              uiSound.whoosh();
            }
          });
        } catch (err) {
          alert('Microphone access denied or unavailable');
        }
      } else {
        audio.stopMicRecord();
      }
    };
  }

  // Export / import pack (pattern + sample metadata)
  if ($('btn-export-pack')) {
    $('btn-export-pack').onclick = async () => {
      const pack = {
        schemaVersion: 3,
        name: $('session-name')?.value || 'Artflow Pack',
        patternLength: state.patternLength,
        pattern: state.grid,
        muted: state.muted,
        trackSamples: audio.trackSamples,
        samples: await audio.exportSamplesAsJSON(),
        createdAt: new Date().toISOString()
      };
      const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u;
      a.download = `artflow-pack-${Date.now()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 20000);
      uiSound.click();
    };
  }

  // Panel toggles
  $('toggle-panel').onclick = () => {
    $('rack').classList.toggle('open');
    uiSound.tick();
    haptic(8);
  };
  $('close-rack').onclick = () => {
    $('rack').classList.remove('open');
    uiSound.tick();
  };
  $('toggle-seq').onclick = () => {
    $('sequencer-bar').classList.toggle('collapsed');
    uiSound.tick();
  };

  $('fullscreen').onclick = async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
      uiSound.click();
    } catch (_) {}
  };

  // Presets (simplified)
  $('save-preset').onclick = () => {
    const data = {
      schemaVersion: 2,
      name: $('session-name').value,
      notes: $('notes').value,
      createdAt: new Date().toISOString(),
      settings: {
        bpm: state.bpm,
        beatHz: Number($('beat').value),
        carrierHz: Number($('carrier').value),
        toneHz: Number($('tone').value),
        visualMode: state.visualMode,
        pulseHz: state.pulse,
        rotation: state.rotation,
        depth: state.depth,
        brightness: state.brightness,
        primaryColor: state.primaryColor,
        secondaryColor: state.secondaryColor
      },
      pattern: state.grid,
      muted: state.muted
    };
    localStorage.setItem('artflow-infinite-preset', JSON.stringify(data));
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = `${($('session-name').value || 'session').toLowerCase().replace(/\s+/g, '-')}.artflow.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 20000);
    uiSound.click();
  };

  $('load-preset').onclick = () => {
    const raw = localStorage.getItem('artflow-infinite-preset');
    if (!raw) {
      $('record-state').textContent = 'No saved preset yet.';
      return;
    }
    try {
      const d = JSON.parse(raw);
      state.bpm = clamp(d.settings.bpm, 40, 240);
      $('bpm').value = state.bpm;
      // apply more settings as needed
      state.grid = d.pattern || state.grid;
      state.muted = d.muted || state.muted;
      makeSequencer();
      $('session-name').value = d.name || 'Loaded';
      $('notes').value = d.notes || '';
      $('record-state').textContent = 'Preset loaded.';
      uiSound.whoosh();
    } catch {
      $('record-state').textContent = 'Could not read preset.';
    }
  };

  setupColorUI();
  makeSequencer();
}

// L.I.G.H.T. initiation — external power is the trigger, never a forced wait.
async function runIntro() {
  const intro = $('intro');
  const manual = $('light-manual-start');
  const status = $('light-status');
  const burst = $('light-burst');
  let savedSnapshot = loadLightFieldSnapshot();
  let scheduler = new LightInitiationController({
    visibleCapacity: 1800,
    readinessRatio: 0.72
  });
  if (savedSnapshot) {
    try {
      scheduler = LightInitiationController.fromJSON(savedSnapshot.scheduler);
      if (scheduler.state === 'idle' || scheduler.state === 'triggering'
        || scheduler.visibleCapacity !== 1800) throw new Error('No resumable field state');
    } catch (_) {
      clearLightFieldSnapshot();
      savedSnapshot = null;
      scheduler = new LightInitiationController({
        visibleCapacity: 1800,
        readinessRatio: 0.72
      });
    }
  }

  const power = new PowerStateAdapter();
  lightPowerAdapter = power;
  let started = false;
  let entered = false;
  let autoPaused = false;

  const revealWorkspace = (snapshot = null) => {
    if (entered) return;
    entered = true;
    power.stop();
    intro.classList.add('fade-out');
    $('app').hidden = false;

    // Initialize the existing renderer and restore/attach the field to its one frame owner.
    setTimeout(() => {
      visual = new VisualEngine($('visual-stage'));
      attachLivingSystem(visual);
      const cue = $('light-shaping-invitation');
      const onReady = () => {
        cue.hidden = false;
        cue.textContent = 'Your field is ready · Pinch or choose Start shaping';
        saveLightFieldSnapshot();
      };
      try {
        visual.lightParticleField = snapshot
          ? LightParticleField.fromJSON(visual, snapshot, { onReady })
          : new LightParticleField(visual, scheduler, { capacity: 1800, onReady });
      } catch (_) {
        clearLightFieldSnapshot();
        scheduler = new LightInitiationController({
          visibleCapacity: 1800,
          readinessRatio: 0.72
        });
        // Corrupt snapshots recover into a fresh, explicit manual-start sequence.
        scheduler.trigger('manual');
        scheduler.advance(1200);
        visual.lightParticleField = new LightParticleField(visual, scheduler, {
          capacity: 1800, onReady
        });
        cue.hidden = false;
        cue.textContent = 'Saved field needed recovery · Rebuilding safely';
      }
      scheduler = visual.lightParticleField.scheduler;

      const controls = $('light-field-controls');
      const pause = $('light-field-pause');
      const resume = $('light-field-resume');
      const shape = $('light-field-shape');
      controls.hidden = false;

      const applyCompassDirection = (direction, strength = 0.85) => {
        const progress = visual.lightParticleField.applyDirection(direction, strength);
        cue.hidden = false;
        cue.textContent = progress.complete
          ? 'Four-direction form emerged · Rotate to explore'
          : 'First form · ' + progress.completed + '/4 directions shaped';
        pause.hidden = true;
        resume.hidden = true;
        pause.disabled = true;
        resume.disabled = true;
        shape.disabled = true;
        if (progress.complete) visual.controls.enabled = true;
        saveLightFieldSnapshot();
      };

      const compass = new LightCompassGestureController({
        onDirection: ({ direction, strength }) => applyCompassDirection(direction, strength)
      });
      visual.lightCompass = compass;
      const canvas = visual.renderer.domElement;
      canvas.style.touchAction = 'none';
      const pointerDown = (event) => {
        if (compass.pointerDown(event)) event.preventDefault();
      };
      const pointerMove = (event) => {
        if (compass.pointerMove(event)) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      };
      const pointerUp = (event) => compass.pointerUp(event);
      const pointerCancel = () => compass.pointerCancel();
      canvas.addEventListener('pointerdown', pointerDown, { capture: true, passive: false });
      canvas.addEventListener('pointermove', pointerMove, { capture: true, passive: false });
      canvas.addEventListener('pointerup', pointerUp, { capture: true });
      canvas.addEventListener('pointercancel', pointerCancel, { capture: true });
      visual.lightCompassCleanup = () => {
        canvas.removeEventListener('pointerdown', pointerDown, true);
        canvas.removeEventListener('pointermove', pointerMove, true);
        canvas.removeEventListener('pointerup', pointerUp, true);
        canvas.removeEventListener('pointercancel', pointerCancel, true);
      };

      document.querySelectorAll('[data-light-direction]').forEach((button) => {
        button.onclick = () => applyCompassDirection(button.dataset.lightDirection);
      });
      pause.onclick = () => {
        if (scheduler.pause()) {
          pause.hidden = true;
          resume.hidden = false;
          saveLightFieldSnapshot();
        }
      };
      resume.onclick = () => {
        if (scheduler.resume()) {
          pause.hidden = false;
          resume.hidden = true;
          saveLightFieldSnapshot();
        }
      };
      shape.onclick = () => {
        if (visual.lightParticleField.beginShaping()) {
          pause.hidden = true;
          resume.hidden = true;
          pause.disabled = true;
          resume.disabled = true;
          shape.disabled = true;
          cue.hidden = false;
          cue.textContent = 'Shaping mode · Your particle field is preserved';
          saveLightFieldSnapshot();
        }
      };

      const progress = visual.lightParticleField.getCompassProgress();
      if (progress.completed > 0) {
        cue.hidden = false;
        cue.textContent = progress.complete
          ? 'Four-direction form emerged · Rotate to explore'
          : 'First form · ' + progress.completed + '/4 directions shaped';
        shape.disabled = true;
      }
      if (progress.complete) visual.controls.enabled = true;
      if (scheduler.state === 'paused') {
        pause.hidden = true;
        resume.hidden = false;
      } else if (scheduler.state === 'shaping') {
        pause.hidden = true;
        resume.hidden = true;
        pause.disabled = true;
        resume.disabled = true;
        shape.disabled = true;
        cue.hidden = false;
        if (progress.completed === 0) cue.textContent = 'Shaping mode · Your particle field is preserved';
      } else if (scheduler.state === 'ready') {
        cue.hidden = false;
        cue.textContent = 'Your field is ready · Pinch or choose Start shaping';
      }

      const onVisibilityChange = () => {
        if (document.hidden) {
          if (scheduler.pause()) autoPaused = true;
          saveLightFieldSnapshot();
        } else if (autoPaused) {
          scheduler.resume();
          autoPaused = false;
          saveLightFieldSnapshot();
        }
      };
      document.addEventListener('visibilitychange', onVisibilityChange);
      visual.lightVisibilityCleanup = () =>
        document.removeEventListener('visibilitychange', onVisibilityChange);

      if (lightSaveTimer !== null) clearInterval(lightSaveTimer);
      lightSaveTimer = setInterval(saveLightFieldSnapshot, 15000);
      saveLightFieldSnapshot();
      visual.select(null);
      $('rack').classList.add('open');
    }, 100);
  };

  const createBurst = () => {
    burst.replaceChildren();
    const particleCount = 28;
    for (let i = 0; i < particleCount; i += 1) {
      const particle = document.createElement('span');
      particle.style.setProperty('--angle', (i * 360 / particleCount) + 'deg');
      particle.style.setProperty('--distance', (64 + (i % 5) * 17) + 'px');
      particle.style.setProperty('--delay', (i % 7) * 10 + 'ms');
      particle.style.setProperty('--hue', (178 + i * 19) % 360);
      burst.appendChild(particle);
    }
    burst.classList.add('active');
  };

  const begin = (source) => {
    if (started || !scheduler.trigger(source)) return;
    started = true;
    manual.hidden = true;
    intro.classList.add('light-triggering');
    // The CSS three-jump sequence and state-machine trigger share one fixed duration.
    // The production Three.js frame loop remains the only continuous animation owner.
    setTimeout(() => {
      const result = scheduler.advance(1200);
      if (!result.burstComplete) return;
      createBurst();
      setTimeout(revealWorkspace, 420);
    }, 1200);
  };

  if (savedSnapshot) {
    started = true;
    revealWorkspace(savedSnapshot);
    return;
  }

  manual.onclick = () => begin('manual');
  const availability = await power.start((powerState) => {
    if (powerState.charging) begin('charger');
  });
  if (!availability.supported) {
    manual.hidden = false;
    status.textContent = 'External-power detection is unavailable. Start manually.';
  } else if (!availability.charging) {
    status.textContent = 'Waiting for external power.';
  }
}

// Boot
window.addEventListener('DOMContentLoaded', () => {
  bindUI();
  runIntro();
});

window.addEventListener('beforeunload', () => {
  if (state.playing) clearInterval(timer);
  if (living.interval) clearInterval(living.interval);
  saveLightFieldSnapshot();
  if (lightSaveTimer !== null) clearInterval(lightSaveTimer);
  lightPowerAdapter?.stop?.();
  visual?.lightVisibilityCleanup?.();
  visual?.lightParticleField?.dispose?.();
  visual?.lightCompassCleanup?.();
});

// ─────────────────────────────────────────────────────────────
// Living Forms integration (the unheard-of direction)
// ─────────────────────────────────────────────────────────────
import { LivingForm } from './visual/LivingForm.js';

const living = {
  forms: [],          // LivingForm instances, retained for persistence and public API
  cultivate: false,   // autosave mode; simulation always advances in the render loop
  lastCultivateSave: 0,
  interval: null,
  autonomyBeforeCultivate: new Map()
};

// Monkey-patch / extend the existing visual engine after it is created
function attachLivingSystem(visualEngine) {
  if (!visualEngine || visualEngine.__livingAttached) return;
  visualEngine.__livingAttached = true;
  visualEngine.livingFormsByShapeId = new Map();
  visualEngine.registerLivingShape = (entry) => {
    if (!entry?.mesh || visualEngine.livingFormsByShapeId.has(entry.id)) return null;
    const form = new LivingForm({
      type: entry.type,
      color1: entry.color1 || state.primaryColor,
      color2: entry.color2 || state.secondaryColor,
      mesh: entry.mesh
    });
    form.baseScale = entry.baseScale || entry.mesh.scale.x || 1;
    living.forms.push(form);
    if (living.cultivate) {
      living.autonomyBeforeCultivate.set(form.id, form.autonomy);
      form.autonomy = Math.min(1, form.autonomy + 0.25);
    }
    visualEngine.livingFormsByShapeId.set(entry.id, form);
    entry.livingId = form.id;
    return form;
  };
  visualEngine.unregisterLivingShape = (entry) => {
    if (!entry) return;
    const form = visualEngine.livingFormsByShapeId.get(entry.id);
    if (!form) return;
    visualEngine.livingFormsByShapeId.delete(entry.id);
    living.autonomyBeforeCultivate.delete(form.id);
    const index = living.forms.indexOf(form);
    if (index >= 0) living.forms.splice(index, 1);
  };

  // When a shape is added through the normal palette, wrap it as LivingForm
  const originalAddShape = visualEngine.addShape?.bind(visualEngine);
  if (originalAddShape) {
    visualEngine.addShape = function(type) {
      const entry = originalAddShape(type);
      if (entry && entry.mesh) {
        const form = visualEngine.registerLivingShape(entry);
        if (form) console.log('[Living] New organism born:', form.id, type);
      }
      return entry;
    };
  }

  // Explicit opt-in bridge for the production Three.js scene.
  const createParticleSwarm = (options = {}) => {
    const {
      countPerFamily = 1,
      members = null,
      ...controllerOptions
    } = options;
    const templates = createDefaultParticleTemplateSet();
    const swarmMembers = members ?? templates.map((template) => ({
      id: template.family,
      template,
      count: countPerFamily
    }));
    return new ParticleSwarmController({
      ...controllerOptions,
      members: swarmMembers
    });
  };
  window.__artflow = {
    visual: visualEngine,
    createParticleSwarm,
    attachParticleSwarm: (controller, options = {}) => (
      visualEngine.attachParticleSwarm(controller, options)
    ),
    createAndAttachParticleSwarm: (options = {}) => {
      const controller = createParticleSwarm(options);
      const renderer = visualEngine.attachParticleSwarm(controller, options.renderer ?? {});
      return { controller, renderer };
    },
    detachParticleSwarm: () => visualEngine.detachParticleSwarm()
  };

  // Expose for UI
  window.__living = living;
}

// Cultivate mode — low-power autonomous evolution
function toggleCultivate() {
  living.cultivate = !living.cultivate;
  const btn = document.getElementById('btn-cultivate');
  if (btn) {
    btn.textContent = living.cultivate ? '● CULTIVATING' : 'CULTIVATE';
    btn.classList.toggle('primary', living.cultivate);
  }
  if (living.cultivate) {
    living.forms.forEach((form) => {
      if (!living.autonomyBeforeCultivate.has(form.id)) {
        living.autonomyBeforeCultivate.set(form.id, form.autonomy);
        form.autonomy = Math.min(1, form.autonomy + 0.25);
      }
    });
  } else {
    living.forms.forEach((form) => {
      if (living.autonomyBeforeCultivate.has(form.id)) {
        form.autonomy = living.autonomyBeforeCultivate.get(form.id);
      }
    });
    living.autonomyBeforeCultivate.clear();
  }
  if (living.cultivate) {
    uiSound?.whoosh?.();
    if (!living.interval) {
      living.interval = setInterval(() => {
        if (!living.cultivate) return;
        if (Date.now() - living.lastCultivateSave > 30000) {
          saveLivingField();
          living.lastCultivateSave = Date.now();
        }
      }, 1000);
    }
  } else if (living.interval) {
    clearInterval(living.interval);
    living.interval = null;
  }
}

function saveLivingField() {
  const data = {
    schema: 'artflow-organism-field-v1',
    savedAt: new Date().toISOString(),
    forms: living.forms.map(f => f.toJSON())
  };
  localStorage.setItem('artflow-living-field', JSON.stringify(data));
}

function exportOrganism(id) {
  const form = living.forms.find(f => f.id === id);
  if (!form) return;
  const blob = new Blob([JSON.stringify(form.toJSON(), null, 2)], { type: 'application/json' });
  const u = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = u;
  a.download = `organism-${form.type}-${form.id.slice(-6)}.organism.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 15000);
}

// After the intro creates the visual engine, attach the living system
const originalRunIntro = typeof runIntro === 'function' ? runIntro : null;
// We patch the enter button handler that already exists
document.addEventListener('DOMContentLoaded', () => {
  // Wait a moment for the original enter-app handler to be bound, then reinforce
  setTimeout(() => {
    const enter = document.getElementById('enter-app');
    if (enter) {
      const prev = enter.onclick;
      enter.onclick = async (e) => {
        if (prev) await prev.call(enter, e);
        // visual is created inside the original handler; attach after short delay
        setTimeout(() => {
          if (typeof visual !== 'undefined' && visual) {
            attachLivingSystem(visual);
            // Restore any previously cultivated field
            try {
              const raw = localStorage.getItem('artflow-living-field');
              if (raw) {
                const data = JSON.parse(raw);
                console.log('[Living] Restored field with', data.forms?.length || 0, 'organisms');
              }
            } catch (_) {}
          }
        }, 400);
      };
    }

    // Add Cultivate button into the toolbox if possible
    const toolbox = document.getElementById('toolbox');
    if (toolbox && !document.getElementById('btn-cultivate')) {
      const sec = document.createElement('div');
      sec.className = 'panel-section compact particle-studio-section';
      sec.innerHTML = `
        <button id="btn-cultivate" class="ghost full" title="Let the forms evolve autonomously">CULTIVATE</button>
        <button id="btn-particle-swarm" class="ghost full" title="Show or hide the ten-family living particle swarm">LIVING SWARM</button>
        <div id="particle-composition-panel" class="panel-section compact particle-composition-panel" hidden>
          <label for="particle-composition-group">FAMILY / GROUP</label>
          <select id="particle-composition-group" class="full"></select>
          <label for="particle-composition-formation">GROUP FORMATION</label>
          <select id="particle-composition-formation" class="full">
            <option value="ring">RING</option><option value="sphere">SPHERE</option>
            <option value="helix">HELIX</option><option value="grid">GRID</option>
            <option value="line">LINE</option><option value="triangle">TRIANGLE</option>
          </select>
          <label for="particle-composition-group-size">GROUP SIZE TIER</label>
          <select id="particle-composition-group-size" class="full">
            <option value="S">SMALL</option><option value="M" selected>MEDIUM</option><option value="L">LARGE</option>
          </select>
          <button id="particle-group-apply" class="ghost full">APPLY GROUP DESIGN</button>
          <label for="particle-composition-target">INDIVIDUAL PARTICLE</label>
          <select id="particle-composition-target" class="full"></select>
          <label>INDIVIDUAL POSITION · X / Y / Z</label>
          <div class="particle-coordinate-row">
            <input id="particle-position-x" type="number" step="0.1" min="-10" max="10" value="0" aria-label="Particle X position">
            <input id="particle-position-y" type="number" step="0.1" min="-10" max="10" value="0" aria-label="Particle Y position">
            <input id="particle-position-z" type="number" step="0.1" min="-10" max="10" value="0" aria-label="Particle Z position">
          </div>
          <button id="particle-position-apply" class="ghost full">MOVE PARTICLE</button>
          <button id="particle-position-reset" class="ghost full">RESTORE FORMATION POSITION</button>
          <label for="particle-composition-feature">BODY FEATURE</label>
          <select id="particle-composition-feature" class="full"></select>
          <label for="particle-composition-color">FEATURE COLOR</label>
          <input id="particle-composition-color" type="color" value="#37e5ef" class="full">
          <button id="particle-feature-apply" class="ghost full">APPLY COLOR</button>
          <button id="particle-feature-cycle" class="ghost full">LUMINOUS CYCLE</button>
          <button id="particle-feature-reset" class="ghost full">RESTORE INHERITED COLOR</button>
        </div>
        <button id="btn-export-organism" class="ghost full" title="Export selected living form">EXPORT .ORGANISM</button>
      `;
      toolbox.appendChild(sec);
      document.getElementById('btn-cultivate').onclick = toggleCultivate;

      const compositionPanel = document.getElementById('particle-composition-panel');
      const particleTarget = document.getElementById('particle-composition-target');
      const groupTarget = document.getElementById('particle-composition-group');
      const groupFormation = document.getElementById('particle-composition-formation');
      const groupSize = document.getElementById('particle-composition-group-size');
      const positionInputs = ['x', 'y', 'z'].map((axis) => document.getElementById('particle-position-' + axis));
      const featureTarget = document.getElementById('particle-composition-feature');
      const featureColor = document.getElementById('particle-composition-color');
      const currentSwarm = () => visual?.particleSwarmRenderer?.controller ?? null;
      const selectedParticle = () => currentSwarm()?.getParticle(particleTarget.value) ?? null;
      const syncParticlePosition = () => {
        const particle = selectedParticle();
        if (!particle) return;
        for (let i = 0; i < 3; i += 1) positionInputs[i].value = particle.position[['x', 'y', 'z'][i]].toFixed(2);
      };
      const populateGroupTargets = () => {
        const controller = currentSwarm();
        if (!controller) return;
        groupTarget.replaceChildren(...controller.groups.map((group) => {
          const option = document.createElement('option');
          option.value = group.id;
          option.textContent = group.id + ' · ' + group.template.family;
          return option;
        }));
      };
      groupTarget.onchange = () => {
        const group = currentSwarm()?.groups.find((item) => item.id === groupTarget.value);
        if (!group) return;
        const first = currentSwarm().instances.find((item) => item.groupId === group.id);
        if (first) particleTarget.value = first.id;
        populateFeatureTargets();
        syncParticlePosition();
      };
      document.getElementById('particle-group-apply').onclick = () => {
        const controller = currentSwarm();
        const group = controller?.groups.find((item) => item.id === groupTarget.value);
        if (!group) return;
        const type = groupFormation.value;
        const layout = { type, radius: 1.7, spacing: 0.42, height: 3.2, turns: 2 };
        controller.setGroupFormation(group.id, layout, { duration: 0.45, timeSeconds: controller.lastTimeSeconds ?? 0 });
        controller.setGroupSizeTier(group.id, groupSize.value);
        uiSound?.whoosh?.();
        haptic(16);
      };
      document.getElementById('particle-position-apply').onclick = () => {
        const controller = currentSwarm();
        if (!controller || !particleTarget.value) return;
        const values = positionInputs.map((input) => Number(input.value));
        if (values.some((value) => !Number.isFinite(value) || value < -10 || value > 10)) return;
        controller.setParticlePosition(particleTarget.value, { x: values[0], y: values[1], z: values[2] },
          { duration: 0.35, timeSeconds: controller.lastTimeSeconds ?? 0 });
        uiSound?.tick?.();
        haptic(12);
      };
      document.getElementById('particle-position-reset').onclick = () => {
        const controller = currentSwarm();
        if (!controller || !particleTarget.value) return;
        controller.clearParticlePosition(particleTarget.value,
          { duration: 0.35, timeSeconds: controller.lastTimeSeconds ?? 0 });
        syncParticlePosition();
        uiSound?.tick?.();
        haptic(10);
      };
      const populateFeatureTargets = () => {
        const controller = currentSwarm();
        if (!controller) return;
        const particle = controller.instances.find((item) => item.id === particleTarget.value)
          ?? controller.instances[0];
        if (!particle) return;
        particleTarget.value = particle.id;
        const geometry = particle.template.geometry ?? {};
        const addresses = getParticleFeatureAddresses(particle.family, {
          bundleCount: geometry.bundleCount ?? 1,
          segmentCount: geometry.segmentCount ?? 1,
          latitudeSegments: geometry.latitudeSegments ?? 6,
          longitudeSegments: geometry.longitudeSegments ?? 12,
          radialSegments: geometry.radialSegments ?? 4,
          facetDetail: geometry.detail ?? 1,
          customFeatureAddresses: geometry.featureAddresses ?? null
        });
        featureTarget.replaceChildren(...addresses.map((address) => {
          const option = document.createElement('option');
          option.value = address;
          option.textContent = address;
          return option;
        }));
      };
      const populateParticleTargets = () => {
        const controller = currentSwarm();
        if (!controller) return;
        particleTarget.replaceChildren(...controller.instances.map((particle) => {
          const option = document.createElement('option');
          option.value = particle.id;
          option.textContent = particle.id + ' · ' + particle.family;
          return option;
        }));
        populateGroupTargets();
        populateFeatureTargets();
        syncParticlePosition();
      };
      const applyFeaturePalette = (stops) => {
        const controller = currentSwarm();
        if (!controller || !particleTarget.value || !featureTarget.value) return;
        controller.setParticleFeaturePalette(particleTarget.value, featureTarget.value, stops);
        uiSound?.tick?.();
        haptic(12);
      };
      particleTarget.onchange = () => { populateFeatureTargets(); syncParticlePosition(); };
      document.getElementById('particle-feature-apply').onclick = () => {
        const color = featureColor.value.toLowerCase();
        applyFeaturePalette([{ at: 0, color }, { at: 1, color }]);
      };
      document.getElementById('particle-feature-cycle').onclick = () => {
        const color = featureColor.value.toLowerCase();
        applyFeaturePalette([
          { at: 0, color },
          { at: 0.5, color: '#a66bff' },
          { at: 1, color }
        ]);
      };
      document.getElementById('particle-feature-reset').onclick = () => {
        const controller = currentSwarm();
        if (!controller) return;
        controller.clearParticleFeaturePalette(particleTarget.value, featureTarget.value);
        uiSound?.tick?.();
        haptic(10);
      };
      document.getElementById('btn-particle-swarm').onclick = () => {
        if (!visual || !window.__artflow) return;
        const button = document.getElementById('btn-particle-swarm');
        if (visual.particleSwarmRenderer) {
          visual.detachParticleSwarm();
          compositionPanel.hidden = true;
          button.textContent = 'LIVING SWARM';
          button.classList.remove('primary');
        } else {
          const controller = window.__artflow.createParticleSwarm({
            formation: { type: 'ring', radius: 2.15, spacing: 0.42 },
            color: { mode: 'spatial-wave', speed: 0.08 },
            breathing: { amplitude: 0.08, frequency: 0.42 },
            connection: { enabled: true, neighborRadius: 1.4, maxNeighbors: 6 }
          });
          visual.attachParticleSwarm(controller, {
            maxParticles: 32,
            maxVertexCount: 50000,
            colorRefreshHz: 5
          });
          populateParticleTargets();
          compositionPanel.hidden = false;
          button.textContent = '● SWARM ACTIVE';
          button.classList.add('primary');
        }
        uiSound.whoosh();
        haptic(18);
      };
      document.getElementById('btn-export-organism').onclick = () => {
        if (state.selectedId && living.forms.length) {
          // export the most recently interacted or first
          const f = living.forms[living.forms.length - 1];
          exportOrganism(f.id);
          uiSound?.click?.();
        }
      };
    }
  }, 600);
});

// ─────────────────────────────────────────────────────────────
// Private Language + Event Watcher integration
// ─────────────────────────────────────────────────────────────
import { EventWatcher } from './visual/PrivateLanguage.js';

let eventWatcher = null;

function ensureLanguageSystem() {
  if (eventWatcher) return;
  eventWatcher = new EventWatcher(() => (window.__living ? window.__living.forms : []));
  eventWatcher.start();

  // When user interacts with a form, notify
  document.addEventListener('pointerdown', () => {
    if (eventWatcher) eventWatcher.notifyTouch();
  }, { passive: true });

  // Expose dictionary viewer
  window.showOrganismDictionary = (formId) => {
    const forms = window.__living?.forms || [];
    const form = forms.find(f => f.id === formId) || forms[forms.length - 1];
    if (!form) return alert('No living form yet. Add a shape first.');
    form.initLanguage?.();
    const dict = form.getDictionary();
    if (!dict.length) {
      alert('This organism has not invented any signals yet.\n\nInteract with the world — change light, plug in the charger, lay the phone flat or face-down, make sound, touch the canvas, or simply leave and return.\n\nThe first time it experiences each event it will invent a private signal. After that it will always use the same signal for that event.');
      return;
    }
    const text = dict.map(d => 
      `• ${d.meaning}\n  → ${d.signal}\n  [${d.modalities || 'visual'}] · seen ${d.timesSeen}× · since ${d.invented}`
    ).join('\n\n');
    alert(`Private language of this organism\n(only you share this history)\n\n${text}\n\n— Signals were invented at the moment of first shared experience and remain stable.`);
  };
}

// Hook after visual is ready
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    ensureLanguageSystem();

    // Add "Language / Hints" button
    const toolbox = document.getElementById('toolbox');
    if (toolbox && !document.getElementById('btn-language')) {
      const sec = document.createElement('div');
      sec.className = 'panel-section compact';
      sec.innerHTML = `<button id="btn-language" class="ghost full" title="View the private language this organism has invented with you">LANGUAGE / HINTS</button>`;
      toolbox.appendChild(sec);
      document.getElementById('btn-language').onclick = () => {
        window.showOrganismDictionary();
        if (typeof uiSound !== 'undefined') uiSound.tick?.();
      };
    }
  }, 900);
});
