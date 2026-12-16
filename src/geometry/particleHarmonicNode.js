/**
 * Renderer-independent exploratory sampler for the Particle Harmonic Node.
 *
 * This encodes the supplied 2D source equations only. It deliberately does not
 * clip the cardinal rays to the crescents, fill the lens interior, or invent
 * axis taper/density and 3D rules while those decisions remain unresolved.
 */

const TAU = Math.PI * 2;
const HALF_PI = Math.PI / 2;
const AXIS_INNER_RADIUS = 0.16;
const AXIS_OUTER_RADIUS = 1.08;
const CRESCENT_CENTER_X = 0.72;
const CRESCENT_RADIUS_X = 0.22;
const CRESCENT_RADIUS_Y = 1.12;

function assertInteger(name, value, minimum) {
  if (!Number.isInteger(value) || value < minimum) {
    throw new RangeError(`${name} must be an integer >= ${minimum}`);
  }
}

function createRandom(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x6d2b79f5;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Create deterministic samples for the three supplied element families.
 *
 * Counts and nucleus radius are explicit inputs because the source description
 * does not define a validated total particle budget, density falloff or
 * renderer-specific sampling resolution.
 */
export function createParticleHarmonicNode({
  seed,
  nucleusCount,
  nucleusRadius,
  axisSamplesPerRay,
  crescentSamplesPerArc
}) {
  if (!Number.isInteger(seed)) throw new TypeError('seed must be an integer');
  assertInteger('nucleusCount', nucleusCount, 1);
  assertInteger('axisSamplesPerRay', axisSamplesPerRay, 2);
  assertInteger('crescentSamplesPerArc', crescentSamplesPerArc, 2);

  if (!Number.isFinite(nucleusRadius) || nucleusRadius < 0.035 || nucleusRadius > 0.155) {
    throw new RangeError('nucleusRadius must be between 0.035 and 0.155');
  }

  const random = createRandom(seed);
  const particles = [];

  // Compact radial disk; sqrt(random) gives uniform area density.
  for (let index = 0; index < nucleusCount; index += 1) {
    const angle = random() * TAU;
    const radius = nucleusRadius * Math.sqrt(random());
    particles.push({
      id: `nucleus:${index}`,
      family: 'nucleus',
      role: 'anchor',
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      z: 0,
      intensity: 1,
      phase: 0
    });
  }

  // Four exact cardinal centerlines. No invented perpendicular spread/taper.
  for (let rayIndex = 0; rayIndex < 4; rayIndex += 1) {
    const angle = rayIndex * HALF_PI;
    for (let sample = 0; sample < axisSamplesPerRay; sample += 1) {
      const progress = sample / (axisSamplesPerRay - 1);
      const radius = AXIS_INNER_RADIUS + progress * (AXIS_OUTER_RADIUS - AXIS_INNER_RADIUS);
      particles.push({
        id: `axis:${rayIndex}:${sample}`,
        family: 'axis',
        role: 'cardinal-ray',
        rayIndex,
        progress,
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
        z: 0,
        intensity: 0.7,
        phase: 0
      });
    }
  }

  // Two mirrored open arcs. Sampling excludes both mathematical endpoints.
  for (const side of [-1, 1]) {
    for (let sample = 0; sample < crescentSamplesPerArc; sample += 1) {
      const theta = -HALF_PI + ((sample + 1) / (crescentSamplesPerArc + 1)) * Math.PI;
      particles.push({
        id: `crescent:${side}:${sample}`,
        family: 'crescent',
        role: 'open-envelope',
        side,
        theta,
        x: side * (CRESCENT_CENTER_X - CRESCENT_RADIUS_X * Math.cos(theta)),
        y: CRESCENT_RADIUS_Y * Math.sin(theta),
        z: 0,
        intensity: 0.35,
        phase: 0
      });
    }
  }

  return {
    kind: 'particle-harmonic-node',
    geometryVersion: 1,
    seed: seed >>> 0,
    plane: 'xy',
    particles,
    unresolved: [
      'axis perpendicular spread and taper',
      'interior particle density and crescent containment',
      'overall 1:1.15 proportion interpretation',
      '3D embodiment and viewing guarantees',
      'spectral color stops and renderer luminance calibration'
    ]
  };
}
