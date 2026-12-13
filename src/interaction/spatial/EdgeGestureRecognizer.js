/**
 * Platform-neutral edge gesture recognition.
 * "Depth" is inward displacement on the display, not physical hover height.
 */

const EDGES = ['left', 'right', 'top', 'bottom'];

export function classifyEdgeGesture({ startX, startY, endX, endY, width, height, edgeSize = 32, minDistance = 18, durationMs = 0, pointerCount = 1 }) {
  if (![width, height, startX, startY, endX, endY].every(Number.isFinite)) return { kind: 'invalid' };
  const distances = {
    left: startX,
    right: width - startX,
    top: startY,
    bottom: height - startY
  };
  const edge = EDGES.reduce((nearest, candidate) =>
    distances[candidate] < distances[nearest] ? candidate : nearest, EDGES[0]);
  if (distances[edge] > edgeSize) return { kind: 'not-edge' };

  const dx = endX - startX;
  const dy = endY - startY;
  const inward = edge === 'left' ? dx : edge === 'right' ? -dx : edge === 'top' ? dy : -dy;
  const along = edge === 'left' || edge === 'right' ? dy : dx;
  const distance = Math.hypot(dx, dy);
  if (distance < minDistance) return { kind: 'edge-tap', edge, along, depth: Math.max(0, inward), durationMs, pointerCount };

  const direction = inward >= 0 ? 'inward' : 'outward';
  const band = inward < 64 ? 'near' : inward < 160 ? 'mid' : 'deep';
  return { kind: 'edge-swipe', edge, direction, band, along, depth: Math.max(0, inward), distance, durationMs, pointerCount };
}

export function normalizeEdgePosition(edge, along, width, height) {
  const span = edge === 'left' || edge === 'right' ? height : width;
  return Math.max(0, Math.min(1, along / Math.max(1, span)));
}
