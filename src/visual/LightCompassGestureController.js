const CARDINALS = Object.freeze(['N', 'S', 'E', 'W']);

function centerAndDistance(points) {
  const values = [...points.values()];
  const dx = values[1].x - values[0].x;
  const dy = values[1].y - values[0].y;
  return {
    x: (values[0].x + values[1].x) / 2,
    y: (values[0].y + values[1].y) / 2,
    distance: Math.hypot(dx, dy)
  };
}

/**
 * Converts a two-touch pinch with directional centroid travel into one
 * cardinal shaping event. Pure input logic: no DOM or renderer ownership.
 */
export class LightCompassGestureController {
  constructor({
    minTravel = 18,
    minPinchRatio = 0.06,
    onDirection = () => {}
  } = {}) {
    if (!Number.isFinite(minTravel) || minTravel <= 0) {
      throw new RangeError('minTravel must be a finite positive number');
    }
    if (!Number.isFinite(minPinchRatio) || minPinchRatio <= 0 || minPinchRatio > 1) {
      throw new RangeError('minPinchRatio must be in (0, 1]');
    }
    if (typeof onDirection !== 'function') throw new TypeError('onDirection must be a function');
    this.minTravel = minTravel;
    this.minPinchRatio = minPinchRatio;
    this.onDirection = onDirection;
    this.pointers = new Map();
    this.gesture = null;
  }

  pointerDown({ pointerId, clientX, clientY, pointerType }) {
    if (pointerType !== 'touch' || !Number.isFinite(pointerId)
      || !Number.isFinite(clientX) || !Number.isFinite(clientY)) return false;
    if (this.pointers.has(pointerId) || this.pointers.size >= 2) return false;
    this.pointers.set(pointerId, { x: clientX, y: clientY });
    if (this.pointers.size === 2) {
      const start = centerAndDistance(this.pointers);
      this.gesture = {
        startX: start.x,
        startY: start.y,
        startDistance: Math.max(1, start.distance),
        movedPointers: new Set(),
        directionFired: false
      };
      return true;
    }
    return false;
  }

  pointerMove({ pointerId, clientX, clientY }) {
    if (!this.pointers.has(pointerId) || !Number.isFinite(clientX)
      || !Number.isFinite(clientY)) return false;
    this.pointers.set(pointerId, { x: clientX, y: clientY });
    if (!this.gesture || this.pointers.size !== 2) return false;
    this.gesture.movedPointers.add(pointerId);
    // Wait until both fingers have moved so the first finger's intermediate
    // position cannot be mistaken for a deliberate pinch plus translation.
    if (this.gesture.movedPointers.size < 2) return true;

    if (!this.gesture.directionFired) {
      const current = centerAndDistance(this.pointers);
      const dx = current.x - this.gesture.startX;
      const dy = current.y - this.gesture.startY;
      const travel = Math.hypot(dx, dy);
      const pinchRatio = Math.abs(current.distance - this.gesture.startDistance)
        / this.gesture.startDistance;
      if (travel >= this.minTravel && pinchRatio >= this.minPinchRatio) {
        const direction = Math.abs(dx) >= Math.abs(dy)
          ? (dx >= 0 ? 'E' : 'W')
          : (dy < 0 ? 'N' : 'S');
        const strength = Math.max(0.15, Math.min(1,
          (travel / this.minTravel + pinchRatio / this.minPinchRatio) / 4));
        this.gesture.directionFired = true;
        this.onDirection({
          direction,
          strength,
          travel,
          pinchRatio,
          centroid: { x: current.x, y: current.y }
        });
      }
    }
    return true;
  }

  pointerUp({ pointerId }) {
    const wasGesture = this.gesture !== null;
    this.pointers.delete(pointerId);
    if (this.pointers.size < 2) this.gesture = null;
    return wasGesture;
  }

  pointerCancel({ pointerId } = {}) {
    if (pointerId !== undefined) this.pointers.delete(pointerId);
    this.pointers.clear();
    this.gesture = null;
  }

  get activePointerCount() {
    return this.pointers.size;
  }

  get isGesturing() {
    return this.gesture !== null;
  }
}

export { CARDINALS };
