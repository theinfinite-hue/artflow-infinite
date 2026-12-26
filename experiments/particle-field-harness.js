import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ParticleField } from '../src/visual/ParticleField.js';
import { ParticleFieldRenderer } from '../src/visual/ParticleFieldRenderer.js';

const stage = document.querySelector('#stage');
const stateLabel = document.querySelector('#state');
const metrics = document.querySelector('#metrics');
const countLabel = document.querySelector('#count');
const impulseInput = document.querySelector('#impulse');
const impulseValue = document.querySelector('#impulse-value');
const pauseButton = document.querySelector('#pause');
const resetButton = document.querySelector('#reset');

if (!stage || !stateLabel || !metrics || !countLabel || !impulseInput || !impulseValue || !pauseButton || !resetButton) {
  throw new Error('Particle field harness markup is incomplete');
}

const params = new URLSearchParams(window.location.search);
const requestedGrid = Number(params.get('grid') ?? 28);
const gridSize = Number.isInteger(requestedGrid) && requestedGrid >= 8 && requestedGrid <= 80
  ? requestedGrid
  : 28;
const requestedDpr = Number(params.get('dpr') ?? 1.5);
const pixelRatioCap = Number.isFinite(requestedDpr) && requestedDpr >= 0.5 && requestedDpr <= 2
  ? requestedDpr
  : 1.5;

const field = new ParticleField({
  columns: gridSize,
  rows: gridSize,
  seed: 20261225,
  spacing: 0.34,
  jitter: 0.035,
  damping: 2.4,
  waveSpeed: 3.2,
  maxDisplacement: 0.55
});

const scene = new THREE.Scene();
scene.background = new THREE.Color('#05080f');

const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 80);
camera.position.set(0, 0, Math.max(12, gridSize * 0.43));

const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'low-power' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioCap));
renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 5;
controls.maxDistance = 40;

const projection = new ParticleFieldRenderer(field, {
  color: '#37e5ef',
  size: 0.12,
  opacity: 0.9,
  sizeAttenuation: true
});
scene.add(projection.points);

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const hit = new THREE.Vector3();
const interactionPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const fixedStep = 1 / 60;
const maxCatchUpSteps = 4;
let accumulator = 0;
let previousFrame = performance.now();
let paused = false;
let disposed = false;
let frameCount = 0;
let metricWindowStart = previousFrame;
let metricDeltaTotal = 0;

countLabel.textContent = `${field.count.toLocaleString()} PARTICLES · DPR CAP ${pixelRatioCap.toFixed(1)}`;

function resize() {
  const width = Math.max(1, stage.clientWidth);
  const height = Math.max(1, stage.clientHeight);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}

function disturbAt(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  if (!raycaster.ray.intersectPlane(interactionPlane, hit)) return;

  const strength = Number(impulseInput.value);
  field.disturb(hit.x, hit.y, strength, field.spacing * 3.5);
  projection.update();
}

function animate(now) {
  if (disposed) return;
  requestAnimationFrame(animate);

  if (document.hidden) {
    previousFrame = now;
    accumulator = 0;
    return;
  }

  const elapsed = Math.min(Math.max(0, (now - previousFrame) / 1000), 0.1);
  previousFrame = now;
  frameCount += 1;
  metricDeltaTotal += elapsed;

  if (!paused) {
    accumulator = Math.min(accumulator + elapsed, fixedStep * maxCatchUpSteps);
    let steps = 0;
    while (accumulator >= fixedStep && steps < maxCatchUpSteps) {
      field.step(fixedStep);
      accumulator -= fixedStep;
      steps += 1;
    }
    projection.update();
  }

  controls.update();
  renderer.render(scene, camera);

  if (now - metricWindowStart >= 600) {
    const fps = metricDeltaTotal > 0 ? frameCount / metricDeltaTotal : 0;
    const frameMs = frameCount > 0 ? (metricDeltaTotal * 1000) / frameCount : 0;
    metrics.textContent = `${fps.toFixed(0)} FPS · ${frameMs.toFixed(1)} ms`;
    frameCount = 0;
    metricDeltaTotal = 0;
    metricWindowStart = now;
  }
}

impulseInput.addEventListener('input', () => {
  impulseValue.value = Number(impulseInput.value).toFixed(1);
  impulseValue.textContent = impulseValue.value;
});

pauseButton.addEventListener('click', () => {
  paused = !paused;
  pauseButton.textContent = paused ? 'Resume' : 'Pause';
  stateLabel.textContent = paused ? 'SIMULATION PAUSED' : 'SIMULATION RUNNING';
  accumulator = 0;
  previousFrame = performance.now();
});

resetButton.addEventListener('click', () => {
  field.reset();
  projection.update();
});

renderer.domElement.addEventListener('pointerdown', disturbAt, { passive: true });
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  previousFrame = performance.now();
  accumulator = 0;
});

function dispose() {
  if (disposed) return;
  disposed = true;
  renderer.domElement.removeEventListener('pointerdown', disturbAt);
  window.removeEventListener('resize', resize);
  controls.dispose();
  projection.dispose();
  renderer.dispose();
}

window.addEventListener('pagehide', dispose, { once: true });
resize();
requestAnimationFrame(animate);
