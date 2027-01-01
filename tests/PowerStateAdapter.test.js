import test from 'node:test';
import assert from 'node:assert/strict';
import { PowerStateAdapter } from '../src/visual/PowerStateAdapter.js';

test('native Android bridge reports initial state and forwards charger changes', async () => {
  let listener;
  let removed = false;
  const plugin = {
    async addListener(name, callback) {
      assert.equal(name, 'powerStateChanged');
      listener = callback;
      return { async remove() { removed = true; } };
    },
    async getStatus() { return { charging: true, plugged: 1 }; }
  };
  const adapter = new PowerStateAdapter({
    nativePlugin: plugin,
    nativePlatform: true,
    navigatorRef: {}
  });
  const events = [];
  const result = await adapter.start((state) => events.push(state));

  assert.deepEqual(result, { supported: true, source: 'android', charging: true });
  assert.deepEqual(events[0], { charging: true, plugged: 1, source: 'android' });
  listener({ charging: false, plugged: 0 });
  assert.deepEqual(events[1], { charging: false, plugged: 0, source: 'android' });

  await adapter.stop();
  assert.equal(removed, true);
});

test('browser Battery Status API is used when native bridge is unavailable', async () => {
  const listeners = new Map();
  const battery = {
    charging: false,
    addEventListener(name, callback) { listeners.set(name, callback); },
    removeEventListener(name) { listeners.delete(name); }
  };
  const adapter = new PowerStateAdapter({
    nativePlatform: false,
    navigatorRef: { async getBattery() { return battery; } }
  });
  const events = [];
  const result = await adapter.start((state) => events.push(state));

  assert.deepEqual(result, { supported: true, source: 'web-battery', charging: false });
  battery.charging = true;
  listeners.get('chargingchange')();
  assert.equal(events.at(-1).charging, true);
  assert.equal(events.at(-1).source, 'web-battery');

  await adapter.stop();
  assert.equal(listeners.has('chargingchange'), false);
});

test('unsupported platforms expose manual-start fallback without pretending to detect power', async () => {
  const adapter = new PowerStateAdapter({
    nativePlatform: false,
    navigatorRef: {}
  });
  const events = [];
  const result = await adapter.start((state) => events.push(state));

  assert.deepEqual(result, { supported: false, source: 'manual', charging: false });
  assert.deepEqual(events, []);
  assert.equal(adapter.mode, 'unsupported');
});
