/**
 * AppBlockerService: one interface, three runtimes.
 *
 *   Browser (GitHub Pages, desktop, mobile web)  -> webAdapter         (simulation only)
 *   Capacitor wrapper (Android / iOS)            -> capacitorAdapter   (real OS blocking)
 *   React Native app hosting this UI in WebView  -> reactNativeAdapter (real OS blocking)
 *
 * WHY: a web page is sandboxed. It cannot see, launch or block other apps or tabs.
 * The React UI therefore only expresses *intent* ("shield these apps until the goal is
 * met") through this service. When the app is wrapped natively, the adapter forwards that
 * intent to OS APIs:
 *   - Android: UsageStatsManager (foreground app detection, needs PACKAGE_USAGE_STATS)
 *              + AccessibilityService (instant detection) + a lock Activity / overlay.
 *              See native/android/.
 *   - iOS 16+: FamilyControls (AuthorizationCenter) + ManagedSettings (ManagedSettingsStore
 *              .shield) + DeviceActivity (schedules). Needs Apple's Family Controls
 *              entitlement. See native/ios/.
 *
 * @typedef {{ id: string, name: string, category: string, target?: string }} ShieldApp
 *   `target` is what native code matches: an Android package name, or a web domain.
 *   On iOS, app identities are opaque tokens chosen in Apple's FamilyActivityPicker, so
 *   the native side stores its own selection and `target` is informational only.
 *
 * @typedef {'granted'|'denied'|'prompt'|'simulated'|'unavailable'} PermissionState
 *
 * @typedef {Object} AppBlockerAdapter
 * @property {'web'|'android'|'ios'|'react-native'} platform
 * @property {boolean} nativeBlocking       true only when the OS can really block apps
 * @property {() => Promise<PermissionState>} getPermissionStatus
 * @property {() => Promise<PermissionState>} requestPermissions
 * @property {() => Promise<ShieldApp[]>} listInstalledApps   (Android only; [] elsewhere)
 * @property {(cfg: { apps: ShieldApp[], reason: 'goal'|'focus', until: number }) => Promise<void>} applyShield
 * @property {() => Promise<void>} liftShield
 * @property {(minutes: number) => Promise<void>} grantPass
 * @property {(app: ShieldApp) => Promise<{ blocked: boolean }>} simulateLaunch
 *   Called when the user taps a locked app tile inside our UI.
 * @property {(event: 'blockedAttempt', cb: (e: { app?: ShieldApp, appName?: string, at: number }) => void) => () => void} addListener
 *   'blockedAttempt' fires whenever a shielded app is opened (natively) or tapped (web).
 */

import { createWebAdapter } from './webAdapter';
import { createCapacitorAdapter } from './capacitorAdapter';
import { createReactNativeAdapter } from './reactNativeAdapter';

function detectAdapter() {
  if (typeof window === 'undefined') return createWebAdapter();
  const cap = window.Capacitor;
  // The native plugin registers itself as `AppBlocker` (see native/*/AppBlockerPlugin.*).
  if (cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform() && cap.Plugins && cap.Plugins.AppBlocker) {
    return createCapacitorAdapter(cap.Plugins.AppBlocker, cap.getPlatform());
  }
  if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
    return createReactNativeAdapter(window.ReactNativeWebView);
  }
  return createWebAdapter();
}

/** @type {AppBlockerAdapter} */
export const AppBlockerService = detectAdapter();
export default AppBlockerService;
