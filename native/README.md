# Native app blocking (Focus Shield)

A web page cannot block other apps. Browsers sandbox every tab. In the browser build, the
Focus Shield is a **simulation**: the lock screen, goals, parleys and app list all work,
and leaving the tab during focus is detected, but real apps stay usable.

Real blocking needs a native wrapper. The React code talks only to
`src/services/appBlocker/` (`AppBlockerService`), which picks an adapter at runtime:

| Runtime | Adapter | Blocks real apps? |
| --- | --- | --- |
| Browser | `webAdapter.js` | No (simulation) |
| Capacitor (Android/iOS) | `capacitorAdapter.js` → native `AppBlocker` plugin | Yes |
| React Native WebView | `reactNativeAdapter.js` → postMessage bridge | Yes |

The files here are **reference stubs**. They are not built or tested by this repo.

## Plugin contract

| Method | Android | iOS |
| --- | --- | --- |
| `getShieldPermissions()` | Usage access + accessibility enabled? | `AuthorizationCenter.authorizationStatus` |
| `requestShieldPermissions()` | Opens Settings screens | Screen Time authorization sheet |
| `listInstalledApps()` | Launcher apps via `PackageManager` | Always `[]` (use `pickApps`) |
| `pickApps()` | n/a | `FamilyActivityPicker` |
| `applyShield({ targets, until })` | Saves package names; `ShieldAccessibilityService` enforces | `ManagedSettingsStore.shield` |
| `liftShield()` | Clears the list | `clearAllSettings()` |
| `grantPass({ minutes })` | Temporary allow | Lift + `DeviceActivity` re-apply |
| event `blockedAttempt` | From the accessibility service | Via App Group from `ShieldActionDelegate` |

## Android (Capacitor)

1. `npm i @capacitor/core @capacitor/cli @capacitor/android && npx cap init && npx cap add android`
2. Copy `android/*.kt` into `android/app/src/main/java/com/ironclad/quest/` (match your package).
3. Register the plugin in `MainActivity`: `registerPlugin(AppBlockerPlugin::class.java)` before `super.onCreate`.
4. Manifest: add `PACKAGE_USAGE_STATS` (with `tools:ignore="ProtectedPermissions"`), the
   accessibility `<service>` shown in `ShieldAccessibilityService.kt`, a `<queries>` block for
   launcher intents, and an intent filter for `ironcladquest://lockdown`.
5. Google Play: using an AccessibilityService for this purpose needs a prominent in-app
   disclosure and a policy declaration.

## iOS (Capacitor, iOS 16+)

1. `npm i @capacitor/ios && npx cap add ios`
2. Add the **Family Controls** capability. Apple must grant the
   `com.apple.developer.family-controls` entitlement before you can distribute.
3. Copy `ios/AppBlockerPlugin.swift` into `ios/App/App/`.
4. Add an App Group (`group.com.ironclad.quest`) and these extensions:
   - **DeviceActivityMonitor**: re-applies the shield in `intervalDidEnd` for `ironclad.pass`.
   - **ShieldConfiguration**: Victorian colours and copy on the system shield screen.
   - **ShieldAction**: handles shield buttons and writes `blockedAttempt` to the App Group.
5. iOS never tells you which apps are installed. The user picks apps in `FamilyActivityPicker`;
   names in the React app list are labels only.
