# Native session vault integration

These source templates implement the StoxaSessionVault bridge. They are not automatically compiled until native projects are generated and the plugin is registered.

Android: copy the Java file into android/app/src/main/java/com/noircess/stoxa/ and register StoxaSessionVaultPlugin.class in MainActivity before super.onCreate. Exclude stoxa_vault shared preferences from cloud backup and device transfer. 

iOS: add the Swift file to the App target in Xcode and register the plugin instance on the Capacitor bridge in a custom CAPBridgeViewController using capacitorDidLoad. Configure that controller as the app's bridge controller.

Set VITE_API_URL to the actual HTTPS API origin before building. Configure MOBILE_ALLOWED_ORIGINS on the backend to match the generated Capacitor origins. Never put tokens in localStorage or logs.

Test fresh installation, locked device, login, verification, restoration, renewal, revocation, logout, app reinstall and storage failure before release. Native profile image display and concurrent session rotation still require integration tests.
