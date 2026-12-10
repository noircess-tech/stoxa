# STOXA native application

The supported mobile application is the shared React frontend packaged by Capacitor 8. Do not use the legacy Expo prototype in mobile/ for new releases. The native project folders are generated from committed scripts/templates; no separate business modules are built.

## Prepare on your machine
Use Node 24, Android Studio with JDK 21 and Android SDK 36, or macOS with Xcode 26+ and CocoaPods. Set VITE_API_URL to the actual HTTPS API origin in frontend/.env.local or shell environment (no backend secrets in VITE_ variables). Use a dedicated test backend for device validation. From frontend/:
```sh
npm ci
npm run mobile:check
npm run mobile:prepare:android
npm run mobile:android
# On macOS:
npm run mobile:prepare:ios
npm run mobile:ios
```
The preparation script generates a Capacitor project, configures the platform, installs the bridge, creates branded assets and syncs the bundled web application. iOS uses CocoaPods because the current ML Kit plugin requires it. Set STOXA_MOBILE_VERSION and STOXA_MOBILE_BUILD before preparation if overriding package version and build 1. Generated projects are ignored; edit the templates/scripts to preserve reproducibility. Do not store signing certificates, passwords, keystores or provisioning profiles in the repository. CI debug builds use example.invalid and are compile-validation artifacts, not live app releases.

## Secure storage and permissions
Android uses Android Keystore AES-GCM with private preferences excluded from cloud backup/device transfer. iOS uses device-only Keychain entries and clears old Keychain records on a fresh install. Both enforce the expected token format and fail closed. Only the required plugins are synced (no push-notification plugin). Camera/photo-library descriptions are explicit. Android scanner availability is checked before launching Google Barcode Scanner; manual entry remains available. No external-storage permission or notification request is required. iOS privacy manifest declares file timestamp and app-local UserDefaults use; review all third-party manifests and App Store privacy disclosures before distribution.

## HTTPS links
The configured API origin supplies the Android App Link host and iOS Associated Domains entitlement. The JS router permits only approved workspace/onboarding paths on that same origin; the backend still enforces membership and session access. Set STOXA_APPLE_TEAM_ID and STOXA_ANDROID_SIGNING_SHA256 (comma-separated actual signing certificate fingerprints) and run:
```sh
node scripts/native-associations.mjs --generate
```
The files appear in frontend/native-associations/. Publish assetlinks.json and apple-app-site-association under /.well-known/ on the actual app origin with application/json and no redirects, only after signing and deployment approval. Do not publish placeholder identifiers. For Google Play, use the Play App Signing certificate fingerprint, not an upload certificate. Verify domain association on signed devices.

## Application updates
Store distribution only. Configure VITE_MOBILE_RELEASE_URL as a same-origin HTTPS release feed path after a real release exists. Its JSON contains optional android and ios entries each with version (numeric major.minor.patch) and storeUrl (official listing URL). Example Android listing format: https://play.google.com/store/apps/details?id=com.noircess.stoxa. Use the actual assigned iOS App Store ID. The native app compares App.getInfo().version with the feed and offers a store update, never downloads or executes remote code. No background update or notification service is used. Leave feed unset until the listings exist.

## Device validation
CI compiles a debug Android APK and unsigned iOS simulator app; actual hardware, camera, Keychain, and app-link verification still require test devices. Install the test build and run node scripts/native-smoke.mjs android --test-device (adb) or node scripts/native-smoke.mjs ios --test-device (booted Simulator). Then follow DEVICE-ACCEPTANCE.md. No production credentials/data or store publishing during validation.

## Native launch artwork
The generated Android and iOS launch assets use the existing app icon, STOXA wordmark, Powered by NOIRCESS and a midnight-purple backdrop. Android 12+ uses the operating system's fixed icon-and-branding layout; older Android and iOS use generated static artwork where supported. The installed PWA uses the browser's system-generated launch screen. Rebuild and reinstall native apps to update launch resources; the original STOXA symbol remains unchanged.

## Launcher icon
The menu and home-screen artwork is sourced from `frontend/public/images/branding/stoxa-launcher-icon.svg`. Its white symbol uses the original vector paths, with a new violet gradient and light accents. Android's adaptive foreground and background are generated independently at each density; iOS receives an opaque 1024px icon; the Vite build emits the PWA icons and a safe-area maskable version. The existing in-app logo and legacy Expo prototype assets are not replaced. Rebuild native packages to refresh launcher resources. An installed PWA may need a manifest refresh or reinstall depending on the browser.

The installed app also renders a branded first-paint HTML launch screen before React starts, without waiting on network session restoration. The OS or browser can still display its own mandatory icon-only system screen first; the PWA cannot replace Android's browser-managed launch view. Manifest icon URLs are versioned to help browsers refresh cached launcher artwork. Remove and reinstall the PWA if its launcher metadata remains stale.
