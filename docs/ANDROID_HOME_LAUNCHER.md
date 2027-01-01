# ArtFlow Infinite — Android Home role

ArtFlow's Android activity is now discoverable both as a normal `LAUNCHER` app and as an optional `HOME` activity. The existing `singleTask` launch mode is retained so repeated Home intents reuse the activity.

The app chrome exposes **Set as Home** only on Android. The user must tap it:

- Android 10+ receives a `RoleManager.ROLE_HOME` request and presents the system confirmation.
- Older Android versions open Android's Home-app settings screen for manual selection.
- The UI checks the current Home role and updates when the app returns to the foreground.
- No role is requested automatically at startup, and no special permission is added.

This slice registers ArtFlow as a selectable Home activity and establishes the native role-request bridge. The searchable installed-app drawer is implemented separately in [ANDROID_APP_DRAWER.md](./ANDROID_APP_DRAWER.md). Persistent app pages, pinned/favorite placements, widget integration, and fuller default-home layout remain separate launcher feature work. The app's existing L.I.G.H.T. initiation and living-form workspace remain the current home surface.

Android continues to own the notification shade and other protected system UI.
