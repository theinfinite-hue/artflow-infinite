import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const manifest = readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
const activity = readFileSync(
  'android/app/src/main/java/com/theinfinitehue/artflowinfinite/MainActivity.java', 'utf8'
);
const plugin = readFileSync(
  'android/app/src/main/java/com/theinfinitehue/artflowinfinite/HomeRolePlugin.java', 'utf8'
);
const html = readFileSync('index.html', 'utf8');
const main = readFileSync('src/main.js', 'utf8');

test('ArtFlow remains a normal app and is also discoverable as an optional Android Home app', () => {
  assert.match(manifest, /android\.intent\.category\.LAUNCHER/);
  assert.match(manifest, /android\.intent\.category\.HOME/);
  assert.match(manifest, /android\.intent\.category\.DEFAULT/);
  assert.match(manifest, /android:launchMode="singleTask"/);
});

test('Home role is requested only through an explicit user action', () => {
  assert.match(activity, /registerPlugin\(HomeRolePlugin\.class\)/);
  assert.match(plugin, /RoleManager\.ROLE_HOME/);
  assert.match(plugin, /createRequestRoleIntent\(RoleManager\.ROLE_HOME\)/);
  assert.match(plugin, /Settings\.ACTION_HOME_SETTINGS/);
  assert.match(html, /id="home-launcher"/);
  assert.match(main, /button\.onclick = async \(\) =>/);
  assert.match(main, /Capacitor\.getPlatform\(\) !== 'android'/);
});
