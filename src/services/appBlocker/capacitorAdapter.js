// Capacitor bridge to the native `AppBlocker` plugin.
//
// Wiring it up when wrapping this app with Capacitor:
//   1. npm i @capacitor/core @capacitor/cli && npx cap init && npx cap add android && npx cap add ios
//   2. Copy native/android/*.kt into android/app/src/main/java/<your package>/ and register
//      the plugin + accessibility service (see native/README.md).
//   3. Copy native/ios/AppBlockerPlugin.swift into ios/App/App/ and add the Family Controls
//      capability + extensions (see native/README.md).
// At runtime Capacitor exposes the plugin as window.Capacitor.Plugins.AppBlocker, which
// index.js passes in here. No @capacitor/* import is needed, so the web build stays light.
//
// Native method names avoid Capacitor's built-in checkPermissions/requestPermissions
// so they don't clash with the Plugin base class.

import { createEmitter } from './emitter';

export function createCapacitorAdapter(plugin, platform) {
  const events = createEmitter();
  let shield = null;
  let passUntil = 0;
  let nativeListener = null;

  // Native -> JS: Android's AccessibilityService (or iOS ShieldActionDelegate via an App
  // Group) reports when a shielded app was opened.
  const ensureNativeListener = async () => {
    if (nativeListener || typeof plugin.addListener !== 'function') return;
    nativeListener = await plugin.addListener('blockedAttempt', (e) => {
      events.emit('blockedAttempt', { appName: e && e.appName, at: Date.now() });
    });
  };

  return {
    platform: platform === 'ios' ? 'ios' : 'android',
    nativeBlocking: true,

    async getPermissionStatus() {
      // Android: { usageAccess, accessibility, overlay }  iOS: { familyControls }
      const r = await plugin.getShieldPermissions();
      return r && r.status ? r.status : 'prompt';
    },
    async requestPermissions() {
      // Android opens the Usage Access / Accessibility settings screens.
      // iOS shows Apple's Screen Time authorization sheet.
      const r = await plugin.requestShieldPermissions();
      return r && r.status ? r.status : 'prompt';
    },
    async listInstalledApps() {
      if (platform !== 'android') return []; // iOS: use FamilyActivityPicker natively instead
      const r = await plugin.listInstalledApps();
      return (r && r.apps) || [];
    },
    async applyShield(cfg) {
      shield = cfg;
      await ensureNativeListener();
      await plugin.applyShield({
        targets: cfg.apps.map((a) => a.target).filter(Boolean),
        names: cfg.apps.map((a) => a.name),
        reason: cfg.reason,
        until: cfg.until,
      });
    },
    async liftShield() {
      shield = null;
      await plugin.liftShield();
    },
    async grantPass(minutes) {
      passUntil = Date.now() + minutes * 60000;
      await plugin.grantPass({ minutes });
    },
    async simulateLaunch(app) {
      const blocked = !!shield && passUntil < Date.now();
      if (blocked) events.emit('blockedAttempt', { app, at: Date.now() });
      return { blocked };
    },
    addListener: events.on,
  };
}
