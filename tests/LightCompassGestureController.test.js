import test from 'node:test';
import assert from 'node:assert/strict';
import { LightCompassGestureController } from '../src/visual/LightCompassGestureController.js';

function performPinch(dx, dy) {
  const events = [];
  const controller = new LightCompassGestureController({
    minTravel: 18,
    minPinchRatio: 0.06,
    onDirection: (event) => events.push(event)
  });
  assert.equal(controller.pointerDown({
    pointerId: 1, pointerType: 'touch', clientX: 100, clientY: 100
  }), false);
  assert.equal(controller.pointerDown({
    pointerId: 2, pointerType: 'touch', clientX: 200, clientY: 100
  }), true);
  controller.pointerMove({ pointerId: 1, clientX: 100 + dx, clientY: 100 + dy });
  controller.pointerMove({ pointerId: 2, clientX: 180 + dx, clientY: 100 + dy });
  return { controller, events };
}

test('north, south, east, and west pinch travel map to the four compass anchors', () => {
  assert.equal(performPinch(0, -30).events[0].direction, 'N');
  assert.equal(performPinch(0, 30).events[0].direction, 'S');
  assert.equal(performPinch(30, 0).events[0].direction, 'E');
  assert.equal(performPinch(-30, 0).events[0].direction, 'W');
});

test('a two-touch gesture needs both pinch change and directional travel', () => {
  const events = [];
  const controller = new LightCompassGestureController({
    onDirection: (event) => events.push(event)
  });
  controller.pointerDown({ pointerId: 1, pointerType: 'touch', clientX: 100, clientY: 100 });
  controller.pointerDown({ pointerId: 2, pointerType: 'touch', clientX: 200, clientY: 100 });

  // Translate both fingers together: there is travel, but no pinch.
  controller.pointerMove({ pointerId: 1, clientX: 140, clientY: 100 });
  controller.pointerMove({ pointerId: 2, clientX: 240, clientY: 100 });
  assert.equal(events.length, 0);

  const pinchOnlyEvents = [];
  const pinchOnly = new LightCompassGestureController({
    onDirection: (event) => pinchOnlyEvents.push(event)
  });
  pinchOnly.pointerDown({ pointerId: 3, pointerType: 'touch', clientX: 100, clientY: 100 });
  pinchOnly.pointerDown({ pointerId: 4, pointerType: 'touch', clientX: 200, clientY: 100 });
  pinchOnly.pointerMove({ pointerId: 3, clientX: 110, clientY: 100 });
  pinchOnly.pointerMove({ pointerId: 4, clientX: 190, clientY: 100 });
  // Pinch without centroid travel must not be assigned an arbitrary direction.
  assert.equal(pinchOnlyEvents.length, 0);
});

test('each gesture emits once and resets after pointer release or cancellation', () => {
  const { controller, events } = performPinch(0, -30);
  assert.equal(events.length, 1);
  controller.pointerMove({ pointerId: 1, clientX: 90, clientY: 60 });
  assert.equal(events.length, 1);
  assert.equal(controller.pointerUp({ pointerId: 1 }), true);
  assert.equal(controller.activePointerCount, 1);
  assert.equal(controller.pointerUp({ pointerId: 2 }), false);
  assert.equal(controller.activePointerCount, 0);

  controller.pointerDown({ pointerId: 3, pointerType: 'touch', clientX: 100, clientY: 100 });
  controller.pointerDown({ pointerId: 4, pointerType: 'touch', clientX: 200, clientY: 100 });
  controller.pointerCancel();
  assert.equal(controller.activePointerCount, 0);
  assert.equal(controller.isGesturing, false);
});

test('mouse and malformed pointer input do not become compass gestures', () => {
  const controller = new LightCompassGestureController();
  assert.equal(controller.pointerDown({
    pointerId: 1, pointerType: 'mouse', clientX: 10, clientY: 10
  }), false);
  assert.equal(controller.pointerDown({
    pointerId: 2, pointerType: 'touch', clientX: NaN, clientY: 10
  }), false);
  assert.equal(controller.activePointerCount, 0);
});
