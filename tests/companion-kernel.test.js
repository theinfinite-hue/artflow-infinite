import test from 'node:test';
import assert from 'node:assert/strict';
import { CapabilityRegistry, CompanionKernel, CompanionMemoryStore } from '../src/companion/CompanionKernel.js';
import { EventWatcher } from '../src/visual/PrivateLanguage.js';
function createStorage() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)) };
}
test('project memory persists separately from organism private-language keys', () => {
  const storage = createStorage();
  const memory = new CompanionMemoryStore({ storage });
  memory.createProject({ id: 'project-one', title: 'First project' });
  memory.record({ projectId: 'project-one', type: 'decision', content: 'Keep the companion primary.' });
  const restored = new CompanionMemoryStore({ storage });
  assert.equal(restored.listProjects().length, 1);
  assert.equal(restored.listRecords('project-one')[0].type, 'decision');
  assert.equal(storage.getItem('artflow-lang-org-one'), null);
});
test('memory refuses unsupported records and unknown projects', () => {
  const memory = new CompanionMemoryStore({ storage: createStorage() });
  assert.throws(() => memory.record({ type: 'raw_sensor_stream', content: 'data' }), /Unsupported/);
  assert.throws(() => memory.record({ projectId: 'missing', type: 'project_note', content: 'note' }), /does not exist/);
});
test('capability registry exposes metadata without handlers', async () => {
  const registry = new CapabilityRegistry();
  registry.register({ id: 'local.search', title: 'Search local library', risk: 'local',
    handler: async ({ input }) => ({ matches: input.query }) });
  assert.equal('handler' in registry.list()[0], false);
  assert.deepEqual(await registry.execute('local.search', { query: 'geometry' }), {
    status: 'success', capabilityId: 'local.search', result: { matches: 'geometry' }
  });
});
test('external capabilities require explicit approval before invoking handlers', async () => {
  const registry = new CapabilityRegistry();
  let invoked = false;
  registry.register({ id: 'remote.publish', title: 'Publish externally', risk: 'external',
    handler: async () => { invoked = true; return 'published'; } });
  assert.equal((await registry.execute('remote.publish', {})).status, 'approval_required');
  assert.equal(invoked, false);
  const result = await registry.execute('remote.publish', {}, { approval: { approved: true, capabilityId: 'remote.publish' } });
  assert.equal(result.status, 'success');
  assert.equal(invoked, true);
});
test('kernel stays useful without pretending a planner is connected', async () => {
  const form = { id: 'org-one', type: 'icosahedron', age: 4, energy: 0.8, mood: 0.2, autonomy: 0.35 };
  const kernel = new CompanionKernel({ getOrganisms: () => [form] });
  assert.equal(kernel.snapshot().organisms[0].id, 'org-one');
  assert.equal(kernel.getStatus().reasoning, 'not_configured');
  assert.equal((await kernel.planIntent('Help develop a project')).status, 'planner_not_configured');
});
test('kernel emits embodied observations without automatically storing them', () => {
  const memory = new CompanionMemoryStore({ storage: createStorage() });
  const kernel = new CompanionKernel({ memory });
  let received = null;
  kernel.subscribe(event => { received = event; });
  kernel.observe({ type: 'ambientDark', intensity: 0.6 });
  assert.equal(received.type, 'ambientDark');
  assert.equal(memory.listRecords().length, 0);
});

test('EventWatcher forwards embodied events to the companion without changing private-language delivery', () => {
  const delivered = [];
  const observed = [];
  const form = { language: { communicate: (type, intensity) => delivered.push({ type, intensity }) } };
  const watcher = new EventWatcher(() => [form], event => observed.push(event));
  watcher.broadcast('userTouch', 0.55);
  assert.deepEqual(delivered, [{ type: 'userTouch', intensity: 0.55 }]);
  assert.deepEqual(observed.map(({ type, source }) => ({ type, source })), [
    { type: 'userTouch', source: 'environment' }
  ]);
});
