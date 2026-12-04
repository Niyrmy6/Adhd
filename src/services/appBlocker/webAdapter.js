// Browser simulation of the AppBlocker contract (see ./index.js).
// Nothing outside this tab can be blocked from a web page, so this adapter:
//   - keeps the shield config in memory so the UI and simulateLaunch() agree,
//   - fires 'blockedAttempt' when a locked app tile is tapped in our own UI,
//   - reports permission as 'simulated' once the user "grants" it.
// Leaving the tab during focus is handled separately by useTabGuard (Page Visibility API).

import { createEmitter } from './emitter';

const PERM_KEY = 'ironclad-blocker-permission';

export function createWebAdapter() {
  const events = createEmitter();
  let shield = null;
  let passUntil = 0;

  return {
    platform: 'web',
    nativeBlocking: false,

    async getPermissionStatus() {
      try { return localStorage.getItem(PERM_KEY) || 'prompt'; } catch { return 'prompt'; }
    },
    async requestPermissions() {
      try { localStorage.setItem(PERM_KEY, 'simulated'); } catch { /* ignore */ }
      return 'simulated';
    },
    async listInstalledApps() {
      return []; // browsers cannot enumerate installed apps
    },
    async applyShield(cfg) { shield = cfg; },
    async liftShield() { shield = null; },
    async grantPass(minutes) { passUntil = Date.now() + minutes * 60000; },
    async simulateLaunch(app) {
      const blocked = !!shield && passUntil < Date.now() && shield.apps.some((a) => a.id === app.id);
      if (blocked) events.emit('blockedAttempt', { app, at: Date.now() });
      return { blocked };
    },
    addListener: events.on,
  };
}
