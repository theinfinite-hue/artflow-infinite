# ArtFlow Infinite — Android app drawer

The Android app drawer is an explicit launcher surface backed by the native `AppInventory` Capacitor plugin.

## Inventory scope

- Queries only activities that advertise `ACTION_MAIN` + `CATEGORY_LAUNCHER`.
- Uses the Android manifest's narrow `<queries>` intent declaration.
- Does not request `QUERY_ALL_PACKAGES`.
- Returns an app label, the launchable package/activity component, and a small PNG rendering of Android's own launcher icon when available.
- The WebView renders that native icon in the tile and falls back to a generated initial when Android cannot provide one.
- The icon is rendered in memory at a fixed 96 × 96 pixel size and sent only to the local app drawer; it is not uploaded or persisted.
- The app's own package is excluded from the returned list.

## User flow

- The **APPS** action is shown only on Android.
- Opening it loads the launchable app list and presents a searchable, accessible grid.
- The **ALL APPS** and **FAVORITES** filters switch between the full inventory and the user's pinned choices.
- Each app tile has a separate star control to add or remove that app from Favorites without triggering launch.
- Favorites are stored locally by package name; recent launches are stored locally and promoted to the top of the All Apps list. Both lists survive app restarts without a network account.
- Stale favorites for apps that are no longer installed are ignored when filtering; the system inventory remains the source of truth.
- Selecting the app tile asks the native plugin to launch that exact component through Android.
- If an app is removed, disabled, or no longer launchable, Android resolution fails safely and the drawer remains available.
- The drawer can be dismissed with its close action or the Escape key.

## Boundaries

This is an app inventory and launch surface, not a full home-screen replacement by itself. Custom drag-and-drop ordering, pages, widgets, and richer launcher gestures remain separate work. Android retains control of package visibility and protected system UI.
