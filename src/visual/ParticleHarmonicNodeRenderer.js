/**
 * Three.js projection adapter for the renderer-independent Particle Harmonic Node.
 *
 * This module projects canonical particle records into one THREE.Points object.
 * It does not own geometry, LivingForm state, animation, audio mapping or UI.
 * Color stops and point size are required inputs because their calibrated values
 * have not yet been approved for the visual master or target devices.
 */

function assertThree(THREE) {
  if (
    !THREE ||
    typeof THREE.BufferGeometry !== 'function' ||
    typeof THREE.Float32BufferAttribute !== 'function' ||
    typeof THREE.PointsMaterial !== 'function' ||
    typeof THREE.Points !== 'function' ||
    typeof THREE.Color !== 'function'
  ) {
    throw new TypeError('A compatible Three.js namespace is required');
  }
}

function assertColorStops(THREE, colorStops) {
  if (!Array.isArray(colorStops) || colorStops.length !== 3) {
    throw new TypeError('colorStops must contain exactly three { at, color } stops');
  }

  const expected = [0, 0.5, 1];
  return colorStops.map((stop, index) => {
    if (
      !stop ||
      stop.at !== expected[index] ||
      typeof stop.color !== 'string' ||
      stop.color.length === 0
    ) {
      throw new TypeError('colorStops must define colors at 0, 0.5, and 1');
    }
    return { at: stop.at, color: new THREE.Color(stop.color) };
  });
}

function interpolateColor(THREE, stops, progress, intensity) {
  const lowerIndex = progress <= 0.5 ? 0 : 1;
  const lower = stops[lowerIndex];
  const upper = stops[lowerIndex + 1];
  const localProgress = (progress - lower.at) / (upper.at - lower.at);
  return new THREE.Color(lower.color)
    .lerp(upper.color, localProgress)
    .multiplyScalar(intensity);
}

/**
 * Project a composed Node into a single batched THREE.Points draw object.
 *
 * @param {object} THREE Three.js module namespace (injected for testability).
 * @param {object} composition Output from createParticleHarmonicNode().
 * @param {object} options Explicit renderer calibration.
 * @param {Array<{at:number,color:string}>} options.colorStops Local-Y gradient.
 * @param {number} options.pointSize World-space point size.
 * @param {number} options.opacity Material opacity in [0, 1].
 */
export function createParticleHarmonicNodePoints(
  THREE,
  composition,
  { colorStops, pointSize, opacity = 1 } = {}
) {
  assertThree(THREE);

  if (
    !composition ||
    composition.kind !== 'particle-harmonic-node' ||
    !Array.isArray(composition.particles) ||
    composition.particles.length === 0
  ) {
    throw new TypeError('A non-empty Particle Harmonic Node composition is required');
  }
  if (!Number.isFinite(pointSize) || pointSize <= 0) {
    throw new RangeError('pointSize must be a finite number greater than zero');
  }
  if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) {
    throw new RangeError('opacity must be between 0 and 1');
  }

  const stops = assertColorStops(THREE, colorStops);
  let minY = Infinity;
  let maxY = -Infinity;

  for (const particle of composition.particles) {
    if (
      !particle ||
      !Number.isFinite(particle.x) ||
      !Number.isFinite(particle.y) ||
      !Number.isFinite(particle.z) ||
      !Number.isFinite(particle.intensity) ||
      particle.intensity < 0 ||
      particle.intensity > 1
    ) {
      throw new TypeError('Every particle must have finite coordinates and intensity in [0, 1]');
    }
    minY = Math.min(minY, particle.y);
    maxY = Math.max(maxY, particle.y);
  }

  const positions = new Float32Array(composition.particles.length * 3);
  const colors = new Float32Array(composition.particles.length * 3);
  const ySpan = maxY - minY;

  composition.particles.forEach((particle, index) => {
    const offset = index * 3;
    const gradientPosition = ySpan === 0 ? 0.5 : (particle.y - minY) / ySpan;
    const color = interpolateColor(THREE, stops, gradientPosition, particle.intensity);

    positions[offset] = particle.x;
    positions[offset + 1] = particle.y;
    positions[offset + 2] = particle.z;
    colors[offset] = color.r;
    colors[offset + 1] = color.g;
    colors[offset + 2] = color.b;
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const material = new THREE.PointsMaterial({
    size: pointSize,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity === 1
  });

  const points = new THREE.Points(geometry, material);
  points.name = 'ParticleHarmonicNode';
  points.userData = {
    kind: composition.kind,
    geometryVersion: composition.geometryVersion,
    seed: composition.seed,
    particleCount: composition.particles.length,
    renderer: 'three-points',
    ownsGeometryAndMaterial: true
  };
  return points;
}

/** Dispose resources created by createParticleHarmonicNodePoints(). */
export function disposeParticleHarmonicNodePoints(points) {
  if (!points?.userData?.ownsGeometryAndMaterial) return false;

  points.geometry?.dispose?.();
  if (Array.isArray(points.material)) {
    points.material.forEach((material) => material?.dispose?.());
  } else {
    points.material?.dispose?.();
  }
  points.userData.ownsGeometryAndMaterial = false;
  return true;
}
