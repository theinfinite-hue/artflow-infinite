/**
 * Geometry adapters for the first three feature-addressable body families.
 *
 * These factories produce GPU-friendly BufferGeometry data only. They do not
 * create materials, meshes, render loops, or own parent transforms. Custom
 * shaders may consume particleAlpha/particleEmission/particleFeatureIndex;
 * standard vertexColors consume the color attribute.
 */
import * as THREE from 'three';
import { createLineBundle } from './ParticleSystemSpec.js';

const DEFAULT_COLOR = '#ffffff';

function colorMap(featureColors = []) {
  if (!Array.isArray(featureColors)) throw new TypeError('featureColors must be an array');
  const result = new Map();
  for (const item of featureColors) {
    if (!item || typeof item.id !== 'string' || typeof item.color !== 'string') {
      throw new TypeError('Every feature color needs an id and hex color');
    }
    if (!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(item.color)) {
      throw new TypeError('Feature colors must be #RGB or #RRGGBB');
    }
    for (const key of ['alpha', 'emission']) {
      if (item[key] !== undefined && (!Number.isFinite(item[key])
        || item[key] < 0 || (key === 'alpha' && item[key] > 1))) {
        throw new RangeError('Feature ' + key + ' is outside its supported range');
      }
    }
    result.set(item.id, {
      color: new THREE.Color(item.color),
      alpha: item.alpha ?? 1,
      emission: item.emission ?? 0
    });
  }
  return result;
}

function feature(map, id, fallback) {
  return map.get(id) ?? fallback ?? {
    color: new THREE.Color(DEFAULT_COLOR),
    alpha: 1,
    emission: 0
  };
}

function mixFeature(a, b, weight = 0.5) {
  return {
    color: a.color.clone().lerp(b.color, weight),
    alpha: a.alpha + (b.alpha - a.alpha) * weight,
    emission: a.emission + (b.emission - a.emission) * weight
  };
}

function installAttributes(geometry, positions, colors, alpha, emission, featureIndex) {
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('particleAlpha', new THREE.BufferAttribute(alpha, 1));
  geometry.setAttribute('particleEmission', new THREE.BufferAttribute(emission, 1));
  geometry.setAttribute('particleFeatureIndex', new THREE.BufferAttribute(featureIndex, 1));
  return geometry;
}

function writeColor(array, vertex, color) {
  color.toArray(array, vertex * 3);
}

/**
 * Three independently colored triangle tips, three colored edges, and one
 * face. Vertex colors interpolate smoothly across the triangular body.
 */
export function buildTriangleParticleGeometry({
  featureColors = [],
  radius = 0.5
} = {}) {
  if (!Number.isFinite(radius) || radius <= 0) throw new RangeError('radius must be finite and positive');
  const map = colorMap(featureColors);
  const vertices = [
    [0, radius, 0],
    [-radius * Math.sqrt(3) / 2, -radius / 2, 0],
    [radius * Math.sqrt(3) / 2, -radius / 2, 0]
  ];
  const face = feature(map, 'face:0');
  const tips = [0, 1, 2].map((index) => mixFeature(
    face,
    feature(map, 'vertex:' + index, face),
    map.has('vertex:' + index) ? 0.8 : 0
  ));

  const bodyPositions = new Float32Array(vertices.flat());
  const bodyColors = new Float32Array(9);
  const bodyAlpha = new Float32Array(3);
  const bodyEmission = new Float32Array(3);
  const bodyFeatureIndex = new Float32Array([0, 1, 2]);
  for (let i = 0; i < 3; i += 1) {
    writeColor(bodyColors, i, tips[i].color);
    bodyAlpha[i] = tips[i].alpha;
    bodyEmission[i] = tips[i].emission;
  }
  const body = new THREE.BufferGeometry();
  body.setIndex([0, 1, 2]);
  installAttributes(body, bodyPositions, bodyColors, bodyAlpha, bodyEmission, bodyFeatureIndex);
  body.computeVertexNormals();
  body.computeBoundingSphere();

  const edgePairs = [[0, 1], [1, 2], [2, 0]];
  const edgePositions = new Float32Array(18);
  const edgeColors = new Float32Array(18);
  const edgeAlpha = new Float32Array(6);
  const edgeEmission = new Float32Array(6);
  const edgeFeatureIndex = new Float32Array(6);
  edgePairs.forEach(([start, end], edgeIndex) => {
    const edge = feature(map, 'edge:' + edgeIndex, face);
    const startColor = mixFeature(edge, tips[start], 0.35);
    const endColor = mixFeature(edge, tips[end], 0.35);
    [start, end].forEach((vertexIndex, endpoint) => {
      const vertex = edgeIndex * 2 + endpoint;
      edgePositions.set(vertices[vertexIndex], vertex * 3);
      writeColor(edgeColors, vertex, endpoint === 0 ? startColor.color : endColor.color);
      edgeAlpha[vertex] = endpoint === 0 ? startColor.alpha : endColor.alpha;
      edgeEmission[vertex] = endpoint === 0 ? startColor.emission : endColor.emission;
      edgeFeatureIndex[vertex] = edgeIndex + 3;
    });
  });
  const edges = installAttributes(new THREE.BufferGeometry(),
    edgePositions, edgeColors, edgeAlpha, edgeEmission, edgeFeatureIndex);
  edges.computeBoundingSphere();
  return {
    family: 'triangle',
    body,
    edges,
    featureAddresses: ['vertex:0', 'vertex:1', 'vertex:2', 'edge:0', 'edge:1', 'edge:2', 'face:0']
  };
}

/**
 * Spherical surface whose vertex colors are composed from whole-surface,
 * latitude-band, and longitude-band feature channels.
 */
export function buildSphereParticleGeometry({
  featureColors = [],
  radius = 0.5,
  widthSegments = 32,
  heightSegments = 16,
  radialSegments = 4
} = {}) {
  if (!Number.isFinite(radius) || radius <= 0) throw new RangeError('radius must be finite and positive');
  if (!Number.isInteger(widthSegments) || widthSegments < 3 || widthSegments > 512
    || !Number.isInteger(heightSegments) || heightSegments < 2 || heightSegments > 256
    || !Number.isInteger(radialSegments) || radialSegments < 1 || radialSegments > 256) {
    throw new RangeError('Sphere tessellation is outside supported limits');
  }
  const map = colorMap(featureColors);
  const geometry = new THREE.SphereGeometry(radius, widthSegments, heightSegments);
  const uv = geometry.getAttribute('uv');
  const count = geometry.getAttribute('position').count;
  const colors = new Float32Array(count * 3);
  const alpha = new Float32Array(count);
  const emission = new Float32Array(count);
  const featureIndex = new Float32Array(count);
  const surface = feature(map, 'surface:all');
  const outerShell = feature(map, 'shell:' + (radialSegments - 1), surface);

  for (let i = 0; i < count; i += 1) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    const longitude = Math.min(widthSegments - 1, Math.floor(u * widthSegments));
    const latitude = Math.min(heightSegments - 1, Math.floor((1 - v) * heightSegments));
    const longColor = feature(map, 'longitude:' + longitude, surface);
    const latColor = feature(map, 'latitude:' + latitude, surface);
    const combined = mixFeature(
      mixFeature(surface, longColor, 0.35),
      mixFeature(latColor, outerShell, 0.35),
      0.5
    );
    writeColor(colors, i, combined.color);
    alpha[i] = combined.alpha;
    emission[i] = combined.emission;
    featureIndex[i] = latitude * widthSegments + longitude;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('particleAlpha', new THREE.BufferAttribute(alpha, 1));
  geometry.setAttribute('particleEmission', new THREE.BufferAttribute(emission, 1));
  geometry.setAttribute('particleFeatureIndex', new THREE.BufferAttribute(featureIndex, 1));
  geometry.computeBoundingSphere();
  return {
    family: 'orb',
    body: geometry,
    featureAddresses: ['surface:all', 'volume:all', 'pole:north', 'pole:south']
  };
}

/**
 * A line family body is a bundle of segmented strands. Each segment endpoint
 * can have an independent color/alpha/emission attribute.
 */
export function buildLineParticleGeometry({
  featureColors = [],
  count = 5,
  segments = 8,
  length = 1,
  spacing = 0.06,
  pattern = 'parallel',
  amplitude = 0.08
} = {}) {
  const map = colorMap(featureColors);
  const bundle = createLineBundle({ count, segments, length, spacing, pattern, amplitude });
  const vertices = bundle.count * 2;
  const colors = new Float32Array(vertices * 3);
  const alpha = new Float32Array(vertices);
  const emission = new Float32Array(vertices);
  const featureIndex = new Float32Array(vertices);
  for (let i = 0; i < bundle.count; i += 1) {
    const strand = bundle.strandIds[i];
    const segment = bundle.segmentIds[i];
    const body = feature(map, 'strand:' + strand + ':body');
    const start = feature(map, 'strand:' + strand + ':segment:' + segment + ':start', body);
    const end = feature(map, 'strand:' + strand + ':segment:' + segment + ':end', body);
    const startVertex = i * 2;
    const endVertex = startVertex + 1;
    writeColor(colors, startVertex, start.color);
    writeColor(colors, endVertex, end.color);
    alpha[startVertex] = start.alpha;
    alpha[endVertex] = end.alpha;
    emission[startVertex] = start.emission;
    emission[endVertex] = end.emission;
    featureIndex[startVertex] = i;
    featureIndex[endVertex] = i;
  }
  const geometry = installAttributes(new THREE.BufferGeometry(),
    bundle.positions, colors, alpha, emission, featureIndex);
  geometry.computeBoundingSphere();
  return {
    family: 'line',
    body: geometry,
    bundle,
    featureAddresses: Array.from({ length: bundle.count }, (_, i) => (
      'strand:' + bundle.strandIds[i] + ':segment:' + bundle.segmentIds[i]
    ))
  };
}
