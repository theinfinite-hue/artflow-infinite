/**
 * Three.js material/object adapter for feature-addressable particle bodies.
 *
 * The adapter consumes ParticleBodyGeometry BufferGeometry attributes and
 * returns a detachable object group. It does not attach itself to LivingForm
 * or take ownership of any parent scene object.
 */
import * as THREE from 'three';
import { PARTICLE_BODY_GEOMETRY_FAMILIES } from './ParticleBodyGeometry.js';

const VERTEX_SHADER = [
  'attribute vec3 color;',
  'attribute float particleAlpha;',
  'attribute float particleEmission;',
  'attribute float particleFeatureIndex;',
  'uniform float emissionGain;',
  'varying vec3 vParticleColor;',
  'varying float vParticleAlpha;',
  'varying float vParticleEmission;',
  'varying float vParticleFeatureIndex;',
  'void main() {',
  '  vParticleColor = color;',
  '  vParticleAlpha = clamp(particleAlpha, 0.0, 1.0);',
  '  vParticleEmission = max(0.0, particleEmission) * emissionGain;',
  '  vParticleFeatureIndex = particleFeatureIndex;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const FRAGMENT_SHADER = [
  'varying vec3 vParticleColor;',
  'varying float vParticleAlpha;',
  'varying float vParticleEmission;',
  'varying float vParticleFeatureIndex;',
  'void main() {',
  '  vec3 colorOut = vParticleColor + (vParticleColor * vParticleEmission);',
  '  gl_FragColor = vec4(colorOut, vParticleAlpha);',
  '  #include <tonemapping_fragment>',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export function createParticleShaderMaterial({
  emissionGain = 1,
  side = THREE.DoubleSide,
  depthWrite = false,
  transparent = true,
  toneMapped = true
} = {}) {
  if (!Number.isFinite(emissionGain) || emissionGain < 0 || emissionGain > 100) {
    throw new RangeError('emissionGain must be between zero and 100');
  }
  if (typeof transparent !== 'boolean' || typeof depthWrite !== 'boolean'
    || typeof toneMapped !== 'boolean') {
    throw new TypeError('Material rendering flags must be booleans');
  }
  return new THREE.ShaderMaterial({
    uniforms: { emissionGain: { value: emissionGain } },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent,
    depthWrite,
    toneMapped,
    side,
    vertexColors: true
  });
}

/**
 * Convert a geometry-factory result into a detachable Three.js scene object.
 * dispose() is idempotent and disposes each adapter-owned resource once.
 */
function validateParticleGeometry(geometry, label) {
  const expected = {
    position: 3,
    color: 3,
    particleAlpha: 1,
    particleEmission: 1,
    particleFeatureIndex: 1
  };
  const position = geometry.getAttribute('position');
  if (!position || position.itemSize !== 3 || position.count < 1) {
    throw new TypeError(label + ' needs a non-empty vec3 position attribute');
  }
  for (const [name, itemSize] of Object.entries(expected)) {
    const attribute = geometry.getAttribute(name);
    if (!attribute || attribute.itemSize !== itemSize || attribute.count !== position.count) {
      throw new TypeError(label + ' needs a matching ' + name + ' attribute');
    }
    for (let i = 0; i < attribute.array.length; i += 1) {
      if (!Number.isFinite(attribute.array[i])) {
        throw new RangeError(label + ' ' + name + ' attribute contains a non-finite value');
      }
    }
  }
}

export function createParticleBodyObject(geometryResult, materialOptions = {}) {
  if (!geometryResult || !PARTICLE_BODY_GEOMETRY_FAMILIES.includes(geometryResult.family)) {
    throw new TypeError('Unsupported feature-addressable particle geometry family');
  }
  if (!geometryResult.body?.isBufferGeometry) {
    throw new TypeError('Particle geometry result must include a BufferGeometry body');
  }
  if (['triangle', 'facet'].includes(geometryResult.family) && !geometryResult.edges?.isBufferGeometry) {
    throw new TypeError('This morphology result must include edge BufferGeometry');
  }
  validateParticleGeometry(geometryResult.body, 'Particle body');
  if (geometryResult.edges) validateParticleGeometry(geometryResult.edges, geometryResult.family + ' edges');

  const material = createParticleShaderMaterial(materialOptions);
  const object = new THREE.Group();
  const body = geometryResult.family === 'line'
    ? new THREE.LineSegments(geometryResult.body, material)
    : new THREE.Mesh(geometryResult.body, material);
  body.name = geometryResult.family + '-body';
  object.add(body);

  let edges = null;
  if (geometryResult.edges) {
    edges = new THREE.LineSegments(geometryResult.edges, material);
    edges.name = geometryResult.family + '-edges';
    object.add(edges);
  }

  let disposed = false;
  return {
    object,
    body,
    edges,
    material,
    dispose() {
      if (disposed) return false;
      disposed = true;
      object.removeFromParent();
      geometryResult.body.dispose();
      if (geometryResult.edges) geometryResult.edges.dispose();
      material.dispose();
      return true;
    }
  };
}

export function getParticleShaderSource() {
  return { vertexShader: VERTEX_SHADER, fragmentShader: FRAGMENT_SHADER };
}
