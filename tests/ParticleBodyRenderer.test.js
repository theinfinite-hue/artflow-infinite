import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  createParticleShaderMaterial,
  createParticleBodyObject,
  getParticleShaderSource
} from '../src/visual/ParticleBodyRenderer.js';
import {
  buildTriangleParticleGeometry,
  buildSphereParticleGeometry,
  buildLineParticleGeometry
} from '../src/visual/ParticleBodyGeometry.js';

test('shader material consumes feature color, alpha, and emission channels', () => {
  const material = createParticleShaderMaterial({ emissionGain: 2 });
  const source = getParticleShaderSource();
  assert.equal(material.isShaderMaterial, true);
  assert.equal(material.vertexColors, true);
  assert.equal(material.uniforms.emissionGain.value, 2);
  assert.match(source.vertexShader, /particleAlpha/);
  assert.match(source.vertexShader, /particleEmission/);
  assert.match(source.fragmentShader, /tonemapping_fragment/);
  assert.match(source.fragmentShader, /colorspace_fragment/);
  assert.throws(() => createParticleShaderMaterial({ emissionGain: 101 }), /between zero and 100/);
  material.dispose();
});

test('triangle creates a body and separate edge object under one detachable group', () => {
  const geometry = buildTriangleParticleGeometry();
  const rendered = createParticleBodyObject(geometry, { emissionGain: 1.5 });
  assert.equal(rendered.object.isGroup, true);
  assert.equal(rendered.object.children.length, 2);
  assert.equal(rendered.body.isMesh, true);
  assert.equal(rendered.edges.isLineSegments, true);
  assert.equal(rendered.body.material, rendered.edges.material);

  const parent = new THREE.Group();
  parent.add(rendered.object);
  let materialDisposals = 0;
  let bodyDisposals = 0;
  let edgeDisposals = 0;
  rendered.material.addEventListener('dispose', () => { materialDisposals += 1; });
  geometry.body.addEventListener('dispose', () => { bodyDisposals += 1; });
  geometry.edges.addEventListener('dispose', () => { edgeDisposals += 1; });

  assert.equal(rendered.dispose(), true);
  assert.equal(rendered.dispose(), false);
  assert.equal(rendered.object.parent, null);
  assert.deepEqual([materialDisposals, bodyDisposals, edgeDisposals], [1, 1, 1]);
});

test('sphere and line bodies use mesh and LineSegments object types respectively', () => {
  const sphere = createParticleBodyObject(buildSphereParticleGeometry());
  const line = createParticleBodyObject(buildLineParticleGeometry({ count: 3, segments: 2 }));
  assert.equal(sphere.body.isMesh, true);
  assert.equal(line.body.isLineSegments, true);
  assert.equal(sphere.object.children.length, 1);
  assert.equal(line.object.children.length, 1);
  sphere.dispose();
  line.dispose();
});

test('rejects unsupported or incomplete geometry results before creating render objects', () => {
  assert.throws(() => createParticleBodyObject({ family: 'membrane', body: new THREE.BufferGeometry() }), /Unsupported/);
  assert.throws(() => createParticleBodyObject({ family: 'triangle', body: new THREE.BufferGeometry() }), /edge BufferGeometry/);
});
