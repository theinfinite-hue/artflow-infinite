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
  widthSegments = 24,
  heightSegments = 12,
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
    const longitude = Math.floor(u * widthSegments) % widthSegments;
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


function installSurfaceChannels(geometry, map, sampler) {
  const positions = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const count = positions.count;
  const colors = new Float32Array(count * 3);
  const alpha = new Float32Array(count);
  const emission = new Float32Array(count);
  const featureIndex = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const sample = sampler({
      index: i,
      x: positions.getX(i),
      y: positions.getY(i),
      z: positions.getZ(i),
      u: uv?.getX(i) ?? 0,
      v: uv?.getY(i) ?? 0
    });
    const selected = sample.feature
      ? feature(map, sample.feature, sample.fallback ?? feature(map, 'surface:all'))
      : (sample.fallback ?? feature(map, 'surface:all'));
    writeColor(colors, i, selected.color);
    alpha[i] = selected.alpha;
    emission[i] = selected.emission;
    featureIndex[i] = sample.index ?? 0;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('particleAlpha', new THREE.BufferAttribute(alpha, 1));
  geometry.setAttribute('particleEmission', new THREE.BufferAttribute(emission, 1));
  geometry.setAttribute('particleFeatureIndex', new THREE.BufferAttribute(featureIndex, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function buildSphereDerivedGeometry(family, {
  featureColors = [],
  radius = 0.5,
  widthSegments = 24,
  heightSegments = 12,
  radialSegments = 4,
  taper = 0,
  length = 1
} = {}) {
  if (!Number.isFinite(radius) || radius <= 0 || !Number.isFinite(length) || length <= 0
    || !Number.isFinite(taper) || taper < 0 || taper > 0.95) {
    throw new RangeError('Sphere-derived dimensions or taper are outside supported limits');
  }
  const map = colorMap(featureColors);
  const geometry = new THREE.SphereGeometry(radius, widthSegments, heightSegments);
  const positions = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const surface = feature(map, 'surface:all');
  const outerShell = feature(map, 'shell:' + (radialSegments - 1), surface);
  for (let i = 0; i < positions.count; i += 1) {
    const y = positions.getY(i) / radius;
    const radialScale = 1 - taper * Math.max(0, y);
    positions.setXYZ(i,
      positions.getX(i) * radialScale,
      positions.getY(i) * length,
      positions.getZ(i) * radialScale);
  }
  positions.needsUpdate = true;
  const colors = new Float32Array(positions.count * 3);
  const alpha = new Float32Array(positions.count);
  const emission = new Float32Array(positions.count);
  const featureIndex = new Float32Array(positions.count);
  for (let i = 0; i < positions.count; i += 1) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    const longitude = Math.floor(u * widthSegments) % widthSegments;
    const latitude = Math.min(heightSegments - 1, Math.floor((1 - v) * heightSegments));
    const pole = v >= 0.98 ? 'pole:north' : v <= 0.02 ? 'pole:south' : null;
    const longitudinal = feature(map, 'longitude:' + longitude, surface);
    const latitudinal = feature(map, 'latitude:' + latitude, surface);
    const polar = pole ? feature(map, pole, surface) : surface;
    const combined = mixFeature(
      mixFeature(surface, longitudinal, 0.3),
      mixFeature(latitudinal, polar, 0.3),
      0.5
    );
    const finalColor = mixFeature(combined, outerShell, 0.2);
    writeColor(colors, i, finalColor.color);
    alpha[i] = finalColor.alpha;
    emission[i] = finalColor.emission;
    featureIndex[i] = latitude * widthSegments + longitude;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('particleAlpha', new THREE.BufferAttribute(alpha, 1));
  geometry.setAttribute('particleEmission', new THREE.BufferAttribute(emission, 1));
  geometry.setAttribute('particleFeatureIndex', new THREE.BufferAttribute(featureIndex, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return { family, body: geometry, featureAddresses: ['surface:all', 'volume:all', 'pole:north', 'pole:south'] };
}

function buildFacetGeometry({ featureColors = [], radius = 0.5, detail = 1 } = {}) {
  if (!Number.isFinite(radius) || radius <= 0 || !Number.isInteger(detail) || detail < 0 || detail > 3) {
    throw new RangeError('Facet radius or detail is outside supported limits');
  }
  const map = colorMap(featureColors);
  const indexedGeometry = new THREE.IcosahedronGeometry(radius, detail);
  const geometry = indexedGeometry.toNonIndexed();
  indexedGeometry.dispose();
  const positions = geometry.getAttribute('position');
  const faceCount = positions.count / 3;
  const colors = new Float32Array(positions.count * 3);
  const alpha = new Float32Array(positions.count);
  const emission = new Float32Array(positions.count);
  const featureIndex = new Float32Array(positions.count);
  const edgePositions = new Float32Array(faceCount * 3 * 2 * 3);
  const edgeColors = new Float32Array(faceCount * 3 * 2 * 3);
  const edgeAlpha = new Float32Array(faceCount * 3 * 2);
  const edgeEmission = new Float32Array(faceCount * 3 * 2);
  const edgeFeatureIndex = new Float32Array(faceCount * 3 * 2);
  const pairs = [[0, 1], [1, 2], [2, 0]];

  for (let faceIndex = 0; faceIndex < faceCount; faceIndex += 1) {
    const faceColor = feature(map, 'face:' + faceIndex,
      feature(map, 'face:all', feature(map, 'surface:all')));
    for (let vertex = 0; vertex < 3; vertex += 1) {
      const sourceIndex = faceIndex * 3 + vertex;
      writeColor(colors, sourceIndex, faceColor.color);
      alpha[sourceIndex] = faceColor.alpha;
      emission[sourceIndex] = faceColor.emission;
      featureIndex[sourceIndex] = faceIndex;
    }
    pairs.forEach(([from, to], edgeWithinFace) => {
      const edgeIndex = faceIndex * 3 + edgeWithinFace;
      const edgeColor = feature(map, 'edge:' + edgeIndex, feature(map, 'edge:all', faceColor));
      [from, to].forEach((vertex, endpoint) => {
        const targetIndex = edgeIndex * 2 + endpoint;
        const sourceIndex = faceIndex * 3 + vertex;
        edgePositions.set([
          positions.getX(sourceIndex),
          positions.getY(sourceIndex),
          positions.getZ(sourceIndex)
        ], targetIndex * 3);
        writeColor(edgeColors, targetIndex, edgeColor.color);
        edgeAlpha[targetIndex] = edgeColor.alpha;
        edgeEmission[targetIndex] = edgeColor.emission;
        edgeFeatureIndex[targetIndex] = edgeIndex;
      });
    });
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('particleAlpha', new THREE.BufferAttribute(alpha, 1));
  geometry.setAttribute('particleEmission', new THREE.BufferAttribute(emission, 1));
  geometry.setAttribute('particleFeatureIndex', new THREE.BufferAttribute(featureIndex, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const edges = installAttributes(new THREE.BufferGeometry(),
    edgePositions, edgeColors, edgeAlpha, edgeEmission, edgeFeatureIndex);
  edges.computeBoundingSphere();
  const featureAddresses = ['surface:all', 'volume:all', 'face:all', 'edge:all'];
  for (let face = 0; face < faceCount; face += 1) {
    featureAddresses.push('face:' + face);
    for (let edge = 0; edge < 3; edge += 1) featureAddresses.push('edge:' + (face * 3 + edge));
  }
  return { family: 'facet', body: geometry, edges, featureAddresses };
}
function buildFilamentGeometry({
  featureColors = [],
  length = 1,
  tubeRadius = 0.025,
  segmentCount = 8,
  radialSegments = 6,
  taper = 0.8
} = {}) {
  if (![length, tubeRadius, taper].every(Number.isFinite) || length <= 0 || tubeRadius <= 0
    || taper < 0 || taper > 1 || !Number.isInteger(segmentCount) || segmentCount < 1 || segmentCount > 256
    || !Number.isInteger(radialSegments) || radialSegments < 3 || radialSegments > 64) {
    throw new RangeError('Filament dimensions are outside supported limits');
  }
  const map = colorMap(featureColors);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-length / 2, 0, 0),
    new THREE.Vector3(-length / 6, tubeRadius * 2, 0),
    new THREE.Vector3(length / 6, -tubeRadius * 2, 0),
    new THREE.Vector3(length / 2, 0, 0)
  ]);
  const geometry = new THREE.TubeGeometry(curve, segmentCount, tubeRadius, radialSegments, false);
  const positions = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const colors = new Float32Array(positions.count * 3);
  const alpha = new Float32Array(positions.count);
  const emission = new Float32Array(positions.count);
  const featureIndex = new Float32Array(positions.count);
  const strand = feature(map, 'strand:0:body', feature(map, 'surface:all'));
  for (let i = 0; i < positions.count; i += 1) {
    const t = Math.max(0, Math.min(0.999999, uv.getY(i)));
    const segment = Math.min(segmentCount - 1, Math.floor(t * segmentCount));
    const start = feature(map, 'strand:0:segment:' + segment + ':start', strand);
    const end = feature(map, 'strand:0:segment:' + segment + ':end', strand);
    const selected = mixFeature(start, end, (t * segmentCount) % 1);
    const taperScale = 1 - taper * Math.abs(t * 2 - 1) * 0.35;
    const center = curve.getPoint(t);
    const p = new THREE.Vector3().fromBufferAttribute(positions, i);
    p.sub(center).multiplyScalar(taperScale).add(center);
    positions.setXYZ(i, p.x, p.y, p.z);
    writeColor(colors, i, selected.color);
    alpha[i] = selected.alpha;
    emission[i] = selected.emission;
    featureIndex[i] = segment;
  }
  positions.needsUpdate = true;
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('particleAlpha', new THREE.BufferAttribute(alpha, 1));
  geometry.setAttribute('particleEmission', new THREE.BufferAttribute(emission, 1));
  geometry.setAttribute('particleFeatureIndex', new THREE.BufferAttribute(featureIndex, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return { family: 'filament', body: geometry, featureAddresses: ['strand:0:body'] };
}

function buildMembraneGeometry({
  featureColors = [],
  width = 1,
  height = 1,
  widthSegments = 12,
  heightSegments = 12,
  folds = 2,
  thickness = 0.005
} = {}) {
  if (![width, height, thickness, folds].every(Number.isFinite) || width <= 0 || height <= 0
    || thickness < 0 || !Number.isInteger(widthSegments) || widthSegments < 1 || widthSegments > 128
    || !Number.isInteger(heightSegments) || heightSegments < 1 || heightSegments > 128) {
    throw new RangeError('Membrane dimensions are outside supported limits');
  }
  const map = colorMap(featureColors);
  const geometry = new THREE.PlaneGeometry(width, height, widthSegments, heightSegments);
  const positions = geometry.getAttribute('position');
  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i) / width + 0.5;
    const y = positions.getY(i) / height + 0.5;
    positions.setZ(i, Math.sin(x * Math.PI * folds * 2) * Math.sin(y * Math.PI * folds) * thickness);
  }
  positions.needsUpdate = true;
  installSurfaceChannels(geometry, map, ({ u, v }) => {
    const edge = Math.min(u, 1 - u, v, 1 - v) < 0.035;
    return { feature: edge ? 'edge:all' : 'face:all', fallback: feature(map, 'surface:all') };
  });
  geometry.computeVertexNormals();
  return { family: 'membrane', body: geometry, featureAddresses: ['surface:all', 'edge:all', 'face:all'] };
}

function buildVortexGeometry({
  featureColors = [],
  majorRadius = 0.4,
  tubeRadius = 0.06,
  radialSegments = 8,
  tubularSegments = 48,
  arc = Math.PI * 2
} = {}) {
  if (![majorRadius, tubeRadius, arc].every(Number.isFinite) || majorRadius <= 0 || tubeRadius <= 0
    || arc <= 0 || arc > Math.PI * 2 || !Number.isInteger(radialSegments) || radialSegments < 3
    || radialSegments > 64 || !Number.isInteger(tubularSegments) || tubularSegments < 8
    || tubularSegments > 512) {
    throw new RangeError('Vortex dimensions are outside supported limits');
  }
  const map = colorMap(featureColors);
  const geometry = new THREE.TorusGeometry(majorRadius, tubeRadius, radialSegments, tubularSegments, arc);
  installSurfaceChannels(geometry, map, ({ u, v }) => {
    const segment = Math.min(tubularSegments - 1, Math.floor(u * tubularSegments));
    const selected = feature(map, 'segment:' + segment,
      feature(map, 'surface:all', feature(map, 'face:all')));
    return { feature: v < 0.08 || v > 0.92 ? 'edge:all' : 'surface:all', fallback: selected, index: segment };
  });
  return { family: 'vortex', body: geometry, featureAddresses: ['surface:all', 'edge:all', 'segment:0'] };
}

function buildGlyphGeometry({
  featureColors = [],
  radius = 0.5,
  points = 6,
  innerRadius = 0.55
} = {}) {
  if (!Number.isFinite(radius) || radius <= 0 || !Number.isInteger(points) || points < 3 || points > 64
    || !Number.isFinite(innerRadius) || innerRadius <= 0 || innerRadius >= 1) {
    throw new RangeError('Glyph dimensions are outside supported limits');
  }
  const map = colorMap(featureColors);
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i += 1) {
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = radius * (i % 2 === 0 ? 1 : innerRadius);
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geometry = new THREE.ShapeGeometry(shape, 4);
  installSurfaceChannels(geometry, map, () => ({
    feature: 'fill:body',
    fallback: feature(map, 'face:all', feature(map, 'surface:all'))
  }));
  return { family: 'glyph', body: geometry, featureAddresses: ['contour:outer', 'fill:body', 'stroke:edge'] };
}

/** Build a concrete Three.js body for every built-in morphology family. */
export const PARTICLE_BODY_GEOMETRY_FAMILIES = Object.freeze([
  'nucleus', 'triangle', 'orb', 'facet', 'filament',
  'line', 'membrane', 'vortex', 'droplet', 'glyph'
]);

export function buildParticleFamilyGeometry({ template, featureColors = [] } = {}) {
  if (!template || !PARTICLE_BODY_GEOMETRY_FAMILIES.includes(template.family)) {
    throw new TypeError('A supported built-in particle template is required');
  }
  const geometry = template.geometry ?? {};
  const commonColors = { featureColors };
  const radius = geometry.radius ?? template.scale?.base ?? 0.5;
  if (template.family === 'triangle') return buildTriangleParticleGeometry({ ...commonColors, radius });
  if (template.family === 'orb') {
    return buildSphereParticleGeometry({
      ...commonColors,
      radius,
      widthSegments: geometry.longitudeSegments ?? 24,
      heightSegments: geometry.latitudeSegments ?? 12,
      radialSegments: geometry.radialSegments ?? 4
    });
  }
  if (template.family === 'line') {
    return buildLineParticleGeometry({
      ...commonColors,
      count: geometry.bundleCount ?? 3,
      segments: geometry.segmentCount ?? 8,
      length: geometry.length ?? 1,
      spacing: geometry.spacing ?? 0.06,
      pattern: geometry.layout ?? 'parallel'
    });
  }
  if (template.family === 'nucleus' || template.family === 'droplet') {
    return buildSphereDerivedGeometry(template.family, {
      ...commonColors,
      radius,
      widthSegments: geometry.longitudeSegments ?? 24,
      heightSegments: geometry.latitudeSegments ?? 12,
      radialSegments: geometry.radialSegments ?? 4,
      taper: template.family === 'droplet' ? geometry.taper ?? 0.65 : 0,
      length: geometry.length ?? 1
    });
  }
  if (template.family === 'facet') {
    return buildFacetGeometry({ ...commonColors, radius, detail: geometry.detail ?? 1 });
  }
  if (template.family === 'filament') {
    return buildFilamentGeometry({
      ...commonColors,
      length: geometry.length ?? 1,
      tubeRadius: geometry.tubeRadius ?? 0.025,
      segmentCount: geometry.segmentCount ?? 8,
      radialSegments: geometry.radialSegments ?? 6,
      taper: geometry.taper ?? 0.8
    });
  }
  if (template.family === 'membrane') {
    return buildMembraneGeometry({
      ...commonColors,
      width: geometry.width ?? 1,
      height: geometry.height ?? 1,
      widthSegments: geometry.widthSegments ?? 12,
      heightSegments: geometry.heightSegments ?? 12,
      folds: geometry.folds ?? 2,
      thickness: geometry.thickness ?? 0.005
    });
  }
  if (template.family === 'vortex') {
    return buildVortexGeometry({
      ...commonColors,
      majorRadius: geometry.majorRadius ?? 0.4,
      tubeRadius: geometry.tubeRadius ?? 0.06,
      radialSegments: geometry.radialSegments ?? 8,
      tubularSegments: geometry.tubularSegments ?? 48,
      arc: geometry.arc ?? Math.PI * 2
    });
  }
  if (template.family === 'glyph') {
    return buildGlyphGeometry({
      ...commonColors,
      radius,
      points: geometry.points ?? 6,
      innerRadius: geometry.innerRadius ?? 0.55
    });
  }
  throw new TypeError('No geometry adapter is registered for family: ' + template.family);
}
