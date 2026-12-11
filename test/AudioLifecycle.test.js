import assert from 'node:assert/strict';
import test from 'node:test';
import { AudioEngine } from '../src/audio/AudioEngine.js';
import { AudioLifecycle } from '../src/audio/AudioLifecycle.js';

class FakeTarget {
  listeners = new Map();

  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) || new Set();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type, listener) {
    this.listeners.get(type)?.delete(listener);
  }

  async dispatch(type) {
    await Promise.all(Array.from(this.listeners.get(type) || [], (listener) => listener()));
  }
}

test('suspends while hidden and resumes active audio when visible again', async () => {
  const documentRef = new FakeTarget();
  const windowRef = new FakeTarget();
  documentRef.hidden = false;
  const calls = [];
  let active = true;
  const audio = {
    async suspend() { calls.push('suspend'); },
    async resume() { calls.push('resume'); }
  };
  const lifecycle = new AudioLifecycle({
    audio,
    isActive: () => active,
    onBackground: () => calls.push('pause-scheduler'),
    onForeground: () => calls.push('rebase-scheduler'),
    documentRef,
    windowRef
  });
  lifecycle.start();

  documentRef.hidden = true;
  await documentRef.dispatch('visibilitychange');
  assert.deepEqual(calls, ['suspend', 'pause-scheduler']);

  documentRef.hidden = false;
  await documentRef.dispatch('visibilitychange');
  assert.deepEqual(calls, ['suspend', 'pause-scheduler', 'resume', 'rebase-scheduler']);

  active = false;
  await documentRef.dispatch('visibilitychange');
  assert.equal(calls.length, 4);
  lifecycle.stop();
});

test('pagehide and pageshow suspend and restore active playback', async () => {
  const documentRef = new FakeTarget();
  const windowRef = new FakeTarget();
  const calls = [];
  const lifecycle = new AudioLifecycle({
    audio: {
      async suspend() { calls.push('suspend'); },
      async resume() { calls.push('resume'); }
    },
    isActive: () => true,
    onBackground: () => calls.push('pause'),
    onForeground: () => calls.push('resume-scheduler'),
    documentRef,
    windowRef
  });
  lifecycle.start();

  await windowRef.dispatch('pagehide');
  await windowRef.dispatch('pageshow');
  assert.deepEqual(calls, ['suspend', 'pause', 'resume', 'resume-scheduler']);
});

test('AudioEngine resumes suspended contexts and suspends running contexts', async () => {
  const engine = new AudioEngine();
  const calls = [];
  engine.ctx = {
    state: 'suspended',
    async resume() {
      calls.push('resume');
      this.state = 'running';
    },
    async suspend() {
      calls.push('suspend');
      this.state = 'suspended';
    }
  };

  await engine.resume();
  assert.equal(engine.ctx.state, 'running');
  await engine.suspend();
  assert.equal(engine.ctx.state, 'suspended');
  assert.deepEqual(calls, ['resume', 'suspend']);
});
