import test from 'node:test';
import assert from 'node:assert/strict';
import { ParticleInterface } from '../src/visual/ParticleInterface.js';

function fakeElement({ left = 10, top = 20, width = 100, height = 40, text = 'Open' } = {}) {
  const attributes = new Map();
  const classes = new Set();
  const listeners = new Map();
  return {
    textContent: text,
    tagName: 'DIV',
    onclick: null,
    disabled: false,
    tabIndex: -1,
    dataset: {},
    click() { this.onclick?.({ type: 'click' }); },
    classList: {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name)
    },
    hasAttribute: (name) => attributes.has(name),
    setAttribute: (name, value) => attributes.set(name, value),
    getAttribute: (name) => attributes.get(name),
    addEventListener: (type, handler) => {
      const handlers = listeners.get(type) ?? [];
      handlers.push(handler);
      listeners.set(type, handlers);
    },
    removeEventListener: (type, handler) => {
      listeners.set(type, (listeners.get(type) ?? []).filter((item) => item !== handler));
    },
    dispatch: (type, event = {}) => (listeners.get(type) ?? []).forEach((handler) => handler(event)),
    getClientRects: () => [1],
    getBoundingClientRect: () => ({
      x: left, y: top, left, top, width, height,
      right: left + width, bottom: top + height
    })
  };
}

test('registers stable semantic controls and exposes accessible bounds', () => {
  const ui = new ParticleInterface();
  const element = fakeElement({ text: 'Open compass' });
  const descriptor = ui.registerControl({
    id: 'navigation.compass', label: 'Open compass', element
  });
  assert.equal(descriptor.role, 'button');
  assert.equal(descriptor.label, 'Open compass');
  assert.equal(element.getAttribute('aria-label'), 'Open compass');
  assert.equal(element.dataset.particleInterfaceId, 'navigation.compass');
  assert.equal(ui.hitTest(20, 30).id, 'navigation.compass');
  assert.equal(ui.hitTest(200, 200), null);
});

test('routes DOM and spatial activation through the same semantic action', () => {
  const ui = new ParticleInterface();
  const element = fakeElement();
  let activations = 0;
  element.onclick = () => { activations += 1; };
  ui.registerControl({ id: 'action.open', label: 'Open', element });
  element.onclick({ type: 'click' });
  assert.equal(activations, 1);
  assert.equal(ui.activateAt(20, 30), 'action.open');
  assert.equal(activations, 2);
});

test('disabled controls cannot be activated or hit-tested', () => {
  const ui = new ParticleInterface();
  const element = fakeElement();
  let activations = 0;
  ui.registerControl({
    id: 'action.disabled', label: 'Disabled', element,
    onActivate: () => { activations += 1; }
  });
  ui.setDisabled('action.disabled', true);
  assert.equal(ui.activate('action.disabled'), false);
  assert.equal(ui.hitTest(20, 30), null);
  assert.equal(activations, 0);
});

test('status text is displayable but never activated as a button', () => {
  const ui = new ParticleInterface();
  const element = fakeElement({ text: '3 shapes' });
  const status = ui.registerControl({
    id: 'status.shape-count', label: '3 shapes',
    displayText: '3 shapes', role: 'status', element
  });
  assert.equal(status.role, 'status');
  assert.equal(ui.activate(status.id), false);
  assert.equal(ui.accessibleSnapshot().length, 1);
});

test('unregister restores the original click handler and removes particle identity', () => {
  const ui = new ParticleInterface();
  const element = fakeElement();
  const original = () => {};
  element.onclick = original;
  ui.registerControl({ id: 'action.remove', label: 'Remove', element });
  assert.equal(ui.unregisterControl('action.remove'), true);
  assert.equal(element.onclick, original);
  assert.equal(element.dataset.particleInterfaceId, undefined);
  assert.equal(ui.unregisterControl('action.remove'), false);
});


test('keyboard focus is exposed as semantic state for particle-boundary rendering', () => {
  const ui = new ParticleInterface();
  const element = fakeElement();
  ui.registerControl({ id: 'navigation.home', label: 'Home', element });
  element.dispatch('focus');
  assert.equal(ui.focusedId, 'navigation.home');
  assert.equal(ui.accessibleSnapshot()[0].focused, true);
  element.dispatch('blur');
  assert.equal(ui.focusedId, null);
  assert.equal(ui.accessibleSnapshot()[0].focused, false);
});


test('non-native clickable controls receive keyboard activation semantics', () => {
  const ui = new ParticleInterface();
  const element = fakeElement();
  let activations = 0;
  ui.registerControl({
    id: 'sequencer.track.kick', label: 'Kick track', element,
    onActivate: () => { activations += 1; }
  });
  assert.equal(element.getAttribute('role'), 'button');
  assert.equal(element.tabIndex, 0);
  element.dispatch('keydown', { key: 'Enter', preventDefault() {} });
  element.dispatch('keydown', { key: ' ', preventDefault() {} });
  assert.equal(activations, 2);
});

test('semantic registration can batch updates without notifying render subscribers per node', () => {
  const ui = new ParticleInterface();
  let notifications = 0;
  ui.subscribe(() => { notifications += 1; });
  ui.registerControl({ id: 'text.one', label: 'One', role: 'text', silent: true });
  ui.registerControl({ id: 'text.two', label: 'Two', role: 'text', silent: true });
  assert.equal(notifications, 0);
  ui.notify();
  assert.equal(notifications, 1);
});


test('spatial hit testing ignores text and non-interactive region surfaces', () => {
  const ui = new ParticleInterface();
  const textElement = fakeElement();
  const regionElement = fakeElement();
  const buttonElement = fakeElement();
  ui.registerControl({ id: 'text.title', label: 'Title', role: 'text', element: textElement });
  ui.registerControl({ id: 'region.panel', label: 'Panel', role: 'region', element: regionElement });
  ui.registerControl({
    id: 'action.play', label: 'Play', element: buttonElement,
    onActivate: () => {}
  });
  assert.equal(regionElement.getAttribute('role'), 'region');
  assert.equal(regionElement.getAttribute('aria-label'), 'Panel');
  assert.equal(ui.hitTest(20, 30).id, 'action.play');
});


test('surface regions preserve native landmarks and are excluded from action hit testing', () => {
  const ui = new ParticleInterface();
  const regionElement = fakeElement();
  const actionElement = fakeElement();
  ui.registerControl({ id: 'surface.toolbox', label: 'Toolbox', role: 'surface', element: regionElement });
  ui.registerControl({
    id: 'action.select', label: 'Select', element: actionElement,
    onActivate: () => {}
  });
  assert.equal(regionElement.getAttribute('role'), undefined);
  assert.equal(ui.hitTest(20, 30).id, 'action.select');
});
