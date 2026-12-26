/**
 * Deterministic geometry-to-swarm target sampling.
 *
 * Returns packed XYZ Float32Array buffers accepted by
 * ParticleSwarmController.setFormationFromPoints(). Mesh surface sampling is
 * weighted by triangle area and uses uniform barycentric samples.
 */
import * as THREE from 'three';

const MAX_SAMPLE_COUNT = 100000;
const MAX_TRIANGLES = 1000000;

function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function validateSampleRequest(count, seed, normalOffset) {
  if (!Number.isInteger(count) || count < 1 || count > MAX_SAMPLE_COUNT) {
    throw new RangeError('Sample count must be an integer from 1 to 100000');
  }
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new RangeError('Seed must be an unsigned 32-bit integer');
  }
  if (!Number.isFinite(normalOffset)) {
    throw new TypeError('normalOffset must be finite');
  }
}

function readPointInto(target, position, index, matrix) {
  target.set(position.getX(index), position.getY(index), position.getZ(index));
  if (![target.x, target.y, target.z].every(Number.isFinite)) {
    throw new RangeError('Geometry contains a non-finite position');
  }
  if (matrix) target.applyMatrix4(matrix);
  return target;
}

/**
 * Sample a BufferGeometry surface into evenly distributed random points.
 * Area weighting prevents small and large triangles from receiving equal
 * probability. Supply matrixWorld to sample the transformed/world-space shape.
 */
export function sampleMeshSurfacePoints(geometry, count, {
  seed = 1,
  normalOffset = 0,
  matrix = null
} = {}) {
  validateSampleRequest(count, seed, normalOffset);
  if (!geometry?.isBufferGeometry) throw new TypeError('A Three.js BufferGeometry is required');
  if (matrix !== null && !matrix?.isMatrix4) throw new TypeError('matrix must be a THREE.Matrix4');

  const position = geometry.getAttribute('position');
  if (!position || position.itemSize !== 3 || position.count < 3) {
    throw new TypeError('Geometry requires a vec3 position attribute with at least three vertices');
  }
  const index = geometry.getIndex();
  const indexCount = index ? index.count : position.count;
  if (indexCount % 3 !== 0) throw new RangeError('Triangle index count must be divisible by three');
  const triangleCount = indexCount / 3;
  if (triangleCount < 1 || triangleCount > MAX_TRIANGLES) {
    throw new RangeError('Geometry must contain between 1 and 1000000 triangles');
  }

  const cumulativeAreas = new Float64Array(triangleCount);
  const validTriangles = new Uint32Array(triangleCount);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const normal = new THREE.Vector3();
  let validCount = 0;
  let totalArea = 0;

  for (let triangle = 0; triangle < triangleCount; triangle += 1) {
    const base = triangle * 3;
    const ia = index ? index.getX(base) : base;
    const ib = index ? index.getX(base + 1) : base + 1;
    const ic = index ? index.getX(base + 2) : base + 2;
    if ([ia, ib, ic].some((vertex) => !Number.isInteger(vertex) || vertex < 0 || vertex >= position.count)) {
      throw new RangeError('Geometry index references a missing vertex');
    }

    readPointInto(a, position, ia, matrix);
    readPointInto(b, position, ib, matrix);
    readPointInto(c, position, ic, matrix);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    normal.crossVectors(ab, ac);
    const area = normal.length() * 0.5;
    if (!Number.isFinite(area)) throw new RangeError('Geometry contains an invalid triangle area');
    if (area <= 1e-12) continue;

    totalArea += area;
    validTriangles[validCount] = triangle;
    cumulativeAreas[validCount] = totalArea;
    validCount += 1;
  }

  if (validCount === 0 || totalArea <= 0) {
    throw new RangeError('Geometry has no non-degenerate surface triangles');
  }

  const random = createRandom(seed);
  const output = new Float32Array(count * 3);
  for (let sample = 0; sample < count; sample += 1) {
    const targetArea = random() * totalArea;
    let low = 0;
    let high = validCount - 1;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (cumulativeAreas[mid] < targetArea) low = mid + 1;
      else high = mid;
    }

    const triangle = validTriangles[low];
    const base = triangle * 3;
    const ia = index ? index.getX(base) : base;
    const ib = index ? index.getX(base + 1) : base + 1;
    const ic = index ? index.getX(base + 2) : base + 2;
    readPointInto(a, position, ia, matrix);
    readPointInto(b, position, ib, matrix);
    readPointInto(c, position, ic, matrix);

    const root = Math.sqrt(random());
    const second = random();
    const wa = 1 - root;
    const wb = root * (1 - second);
    const wc = root * second;
    const point = new THREE.Vector3()
      .addScaledVector(a, wa)
      .addScaledVector(b, wb)
      .addScaledVector(c, wc);

    if (normalOffset !== 0) {
      ab.subVectors(b, a);
      ac.subVectors(c, a);
      normal.crossVectors(ab, ac).normalize();
      point.addScaledVector(normal, normalOffset);
    }

    point.toArray(output, sample * 3);
  }
  return output;
}

/**
 * Sample any Three.js Curve-like object by normalized arc length.
 * For closed curves, the endpoint is not duplicated.
 */
export function sampleCurvePoints(curve, count, {
  closed = false,
  offset = 0
} = {}) {
  if (!curve || typeof curve.getPointAt !== 'function') {
    throw new TypeError('curve must implement getPointAt(t)');
  }
  if (!Number.isInteger(count) || count < 1 || count > MAX_SAMPLE_COUNT) {
    throw new RangeError('Sample count must be an integer from 1 to 100000');
  }
  if (typeof closed !== 'boolean' || !Number.isFinite(offset)) {
    throw new TypeError('closed must be boolean and offset must be finite');
  }

  const output = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const t = count === 1 ? 0 : closed ? i / count : i / (count - 1);
    const wrapped = closed
      ? ((t + offset) % 1 + 1) % 1
      : Math.max(0, Math.min(1, t + offset));
    const point = curve.getPointAt(wrapped);
    if (!point || ![point.x, point.y, point.z].every(Number.isFinite)) {
      throw new RangeError('Curve returned an invalid point');
    }
    output.set([point.x, point.y, point.z], i * 3);
  }
  return output;
}


/**
 * Sample a 3D density/occupancy grid into packed XYZ targets.
 * Positive cell values act as sampling weights; zero cells are excluded.
 * Set every occupied cell to 1 for uniform sampling inside a voxelized volume.
 */
export function sampleDensityVolumePoints({
  min,
  max,
  dimensions,
  weights
}, count, { seed = 1 } = {}) {
  validateSampleRequest(count, seed, 0);
  if (!min || !max || ['x', 'y', 'z'].some((key) => (
    !Number.isFinite(min[key]) || !Number.isFinite(max[key]) || min[key] >= max[key]
  ))) {
    throw new TypeError('Volume bounds need finite min/max coordinates with positive extents');
  }
  if (!Array.isArray(dimensions) || dimensions.length !== 3
    || dimensions.some((value) => !Number.isInteger(value) || value < 1 || value > 512)) {
    throw new RangeError('Volume dimensions must be three integers from 1 to 512');
  }
  const voxelCount = dimensions[0] * dimensions[1] * dimensions[2];
  if (voxelCount > 2000000) throw new RangeError('Density grid exceeds the 2000000-voxel budget');
  if ((!Array.isArray(weights) && !ArrayBuffer.isView(weights)) || weights.length !== voxelCount) {
    throw new TypeError('Density weights must contain one value per voxel');
  }

  const cumulative = new Float64Array(voxelCount);
  let totalWeight = 0;
  for (let i = 0; i < voxelCount; i += 1) {
    const weight = weights[i];
    if (!Number.isFinite(weight) || weight < 0) {
      throw new RangeError('Density weights must be finite and non-negative');
    }
    totalWeight += weight;
    cumulative[i] = totalWeight;
  }
  if (!Number.isFinite(totalWeight) || totalWeight <= 0) {
    throw new RangeError('Density grid must contain at least one positive weight');
  }

  const [nx, ny, nz] = dimensions;
  const cellSize = {
    x: (max.x - min.x) / nx,
    y: (max.y - min.y) / ny,
    z: (max.z - min.z) / nz
  };
  const random = createRandom(seed);
  const output = new Float32Array(count * 3);
  for (let sample = 0; sample < count; sample += 1) {
    const target = random() * totalWeight;
    let low = 0;
    let high = voxelCount - 1;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (cumulative[mid] < target) low = mid + 1;
      else high = mid;
    }
    const voxel = low;
    const xIndex = voxel % nx;
    const yIndex = Math.floor(voxel / nx) % ny;
    const zIndex = Math.floor(voxel / (nx * ny));
    output[sample * 3] = min.x + (xIndex + random()) * cellSize.x;
    output[sample * 3 + 1] = min.y + (yIndex + random()) * cellSize.y;
    output[sample * 3 + 2] = min.z + (zIndex + random()) * cellSize.z;
  }
  return output;
}
