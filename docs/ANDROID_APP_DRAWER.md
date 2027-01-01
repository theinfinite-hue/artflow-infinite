# ArtFlow Infinite — Android app drawer

The Android app drawer is an explicit launcher surface backed by the native `AppInventory` Capacitor plugin.

## Inventory scope

- Queries only activities that advertise `ACTION_MAIN` + `CATEGORY_LAUNCHER`.
- Uses the Android manifest's narrow `<queries>` intent declaration.
- Does not request `QUERY_ALL_PACKAGES`.
- Returns an app label and the launchable package/activity component; the WebView does not inspect other app data.
- The app's own package is excluded from the returned list.

## User flow

- The **APPS** action is shown only on Android.
- Opening it loads the launchable app list and presents a searchable, accessible grid.
- Selecting a tile asks the native plugin to launch that exact component through Android.
- If an app is removed, disabled, or no longer launchable, Android resolution fails safely and the drawer remains available.
- The drawer can be dismissed with its close action or the Escape key.

## Boundaries

This is an app inventory and launch surface, not a full home-screen replacement by itself. App pinning, persistent app order, pages, favorites, widgets, and richer launcher gestures remain separate work. Android retains control of package visibility and protected system UI.
