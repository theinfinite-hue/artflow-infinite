/**
 * Deterministic mapping from sampled text pixels to a fixed particle allocation.
 * The caller owns sampling and rendering; this module is browser-renderer neutral.
 */
export function createTextTargets({
  samples,
  count,
  viewportWidth,
  viewportHeight,
  worldWidth,
  worldHeight,
  centerX = 0,
  centerY = 0,
  z = 0
}) {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError('Particle target count must be a non-negative integer');
  }
  if (!Array.isArray(samples) || samples.length === 0) {
    throw new TypeError('At least one sampled text point is required');
  }
  if (![viewportWidth, viewportHeight, worldWidth, worldHeight, centerX, centerY, z]
    .every(Number.isFinite) || viewportWidth <= 0 || viewportHeight <= 0 ||
    worldWidth <= 0 || worldHeight <= 0) {
    throw new RangeError('Viewport and world dimensions must be positive finite values');
  }

  const targets = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const sample = samples[Math.floor(i * samples.length / Math.max(1, count)) % samples.length];
    if (!sample || !Number.isFinite(sample.x) || !Number.isFinite(sample.y)) {
      throw new TypeError('Text samples must contain finite x and y coordinates');
    }
    const normalizedX = sample.x / viewportWidth;
    const normalizedY = sample.y / viewportHeight;
    targets[i * 3] = centerX + (normalizedX - 0.5) * worldWidth;
    targets[i * 3 + 1] = centerY + (0.5 - normalizedY) * worldHeight;
    targets[i * 3 + 2] = z;
  }
  return targets;
}
