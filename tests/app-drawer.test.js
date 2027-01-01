import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const manifest = readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
const activity = readFileSync(
  'android/app/src/main/java/com/theinfinitehue/artflowinfinite/MainActivity.java', 'utf8'
);
const plugin = readFileSync(
  'android/app/src/main/java/com/theinfinitehue/artflowinfinite/AppInventoryPlugin.java', 'utf8'
);
const html = readFileSync('index.html', 'utf8');
const main = readFileSync('src/main.js', 'utf8');
const css = readFileSync('src/style.css', 'utf8');

test('ArtFlow app inventory is limited to launcher-visible packages', () => {
  assert.match(manifest, /<queries>[\s\S]*android\.intent\.category\.LAUNCHER[\s\S]*<\/queries>/);
  assert.doesNotMatch(manifest, /QUERY_ALL_PACKAGES/);
  assert.match(plugin, /queryIntentActivities\(query, 0\)/);
  assert.match(plugin, /Intent\.CATEGORY_LAUNCHER/);
  assert.ok(plugin.includes('encodeIcon(info.loadIcon(manager))'));
  assert.ok(plugin.includes('Base64.encodeToString'));
});

test('native app inventory plugin is registered and launches a selected component', () => {
  assert.match(activity, /registerPlugin\(AppInventoryPlugin\.class\)/);
  assert.match(plugin, /void listApps\(PluginCall call\)/);
  assert.match(plugin, /void launchApp\(PluginCall call\)/);
  assert.ok(main.includes('app.iconBase64'));
  assert.ok(main.includes('data:image/png;base64,'));
  assert.ok(main.includes('app-drawer-native-icon'));
  assert.match(plugin, /setComponent\(new ComponentName\(packageName, activityName\)\)/);
});

test('Android app drawer has search, accessible launch tiles, and a close action', () => {
  assert.match(html, /id="app-drawer-button"/);
  assert.match(html, /class="app-drawer-panel" role="dialog"/);
  assert.match(html, /id="app-search"/);
  assert.match(html, /id="app-drawer-grid"/);
  assert.match(html, /id="app-filter-all"/);
  assert.match(html, /id="app-filter-favorites"/);
  assert.match(html, /id="app-favorite-count"/);
  assert.match(html, /id="app-drawer-close"/);
  assert.match(main, /AppInventory\.listApps\(\)/);
  assert.match(main, /AppInventory\.launchApp\(/);
  assert.ok(main.includes("launch.setAttribute('aria-label', 'Launch '"));
  assert.ok(main.includes('artflow.launcher.favorites.v1'));
  assert.ok(main.includes('artflow.launcher.recents.v1'));
  assert.ok(main.includes('writeList(FAVORITES_KEY'));
  assert.ok(main.includes('writeList(RECENTS_KEY'));
  assert.ok(main.includes('app-drawer-favorite'));
  assert.ok(main.includes("setFilter('favorites')"));
  assert.ok(main.includes('artflow.launcher.favorite-order.v1'));
  assert.ok(main.includes('moveFavorite(app.packageName, -1)'));
  assert.ok(main.includes('moveFavorite(app.packageName, 1)'));
  assert.ok(main.includes('app-favorite-order-button'));
  assert.match(css, /\.app-favorite-order-button:disabled/);
});
