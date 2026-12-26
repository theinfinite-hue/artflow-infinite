import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildParticleFamilyGeometry } from '../src/visual/ParticleBodyGeometry.js';
import { createParticleBodyObject } from '../src/visual/ParticleBodyRenderer.js';
import { createDefaultParticleTemplateSet } from '../src/visual/ParticleTemplateCatalog.js';
import { getParticleFeatureAddresses } from '../src/visual/ParticleSystemSpec.js';

const host = document.querySelector('#stage');
const labels = document.querySelector('#labels');
if (!host || !labels) throw new Error('Particle morphology harness host elements are missing');

const palette = ['#38e8ee', '#8b5cf6', '#f05b9c', '#ffc857', '#54e0a0', '#4d8dff'];
const families = createDefaultParticleTemplateSet();
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setClearColor(0x000000, 0);
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
camera.position.set(0, 0.5, 9.5);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.55;

const root = new THREE.Group();
scene.add(root);
const ambient = new THREE.AmbientLight(0xffffff, 0.35);
scene.add(ambient);

const handles = [];
families.forEach((template, index) => {
  const geometry = template.geometry;
  const addresses = getParticleFeatureAddresses(template.family, {
    bundleCount: geometry.bundleCount ?? 1,
    segmentCount: geometry.segmentCount ?? 1,
    latitudeSegments: geometry.latitudeSegments ?? 6,
    longitudeSegments: geometry.longitudeSegments ?? 12,
    radialSegments: geometry.radialSegments ?? 4,
    facetDetail: geometry.detail ?? 1,
    customFeatureAddresses: geometry.featureAddresses ?? null
  });
  const featureColors = addresses.map((id, featureIndex) => ({
    id,
    color: palette[(featureIndex * 2 + index) % palette.length],
    alpha: 1,
    emission: 0.25 + ((featureIndex + index) % 3) * 0.18
  }));
  const geometryResult = buildParticleFamilyGeometry({ template, featureColors });
  const handle = createParticleBodyObject(geometryResult, { emissionGain: 1.25 });
  const column = index % 5;
  const row = Math.floor(index / 5);
  handle.object.position.set((column - 2) * 1.65, row === 0 ? 0.8 : -1.05, 0);
  handle.object.scale.setScalar(template.family === 'vortex' ? 1.7 : 2.6);
  handle.object.rotation.set(0.12 * (index % 3), index * 0.19, 0.08 * (index % 2));
  root.add(handle.object);
  handles.push({ handle, index });
  const label = document.createElement('div');
  label.className = 'label';
  label.innerHTML = '<strong>' + template.family.toUpperCase() + '</strong><small>' +
    addresses.length + ' feature addresses · ' + template.render.mode + '</small>';
  labels.appendChild(label);
});

function resize() {
  const width = Math.max(1, host.clientWidth);
  const height = Math.max(1, host.clientHeight);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}
const observer = new ResizeObserver(resize);
observer.observe(host);
resize();

let frame = 0;
function animate() {
  frame = requestAnimationFrame(animate);
  const time = performance.now() * 0.00025;
  handles.forEach(({ handle, index }) => {
    handle.object.rotation.y += 0.0015 * (index % 2 ? 1 : -1);
    handle.object.rotation.x = Math.sin(time + index) * 0.08;
  });
  controls.update();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('pagehide', () => {
  cancelAnimationFrame(frame);
  observer.disconnect();
  controls.dispose();
  handles.forEach(({ handle }) => handle.dispose());
  renderer.dispose();
}, { once: true });
