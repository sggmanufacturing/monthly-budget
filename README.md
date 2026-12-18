# Monthly Budget

Android WebView interface for a shared household budget. The Android package supplies the private household configuration. This repository contains the interface, the Android loader, the public verification key and the signed release manifest.

## Publishing a change
Edit web/index.html and run node tools/release.mjs to check an existing signature. To release a change from the authorised checkout, run node tools/publish.mjs "Describe the change". The command signs the interface locally, commits the interface and release manifest together and pushes them to main. The signing file is outside this repository. A different authorised checkout can specify its path in BUDGET_RELEASE_KEY.

The app looks for a signed release on launch, on resume, and every five minutes while open. It waits for saved edits and closed forms before automatically refreshing. Settings also has a manual app update check. A cached copy is available offline. Restoring a previous interface requires signing it with a higher release number.

## Scope
The loader and native Android package are separate from the web interface. Changes to Android permissions, the loader, or the embedded public key require an Android update. Routine household data changes use the existing sync service and never pass through this repository. The household APK and private signing files must stay private.
