// React Native bridge: use this when a React Native app hosts this UI in
// react-native-webview and implements blocking in native modules.
//
// Protocol (JSON strings):
//   Web -> RN   { channel: 'appBlocker', id, method, args }
//   RN  -> Web  { channel: 'appBlocker', id, result }   or   { channel: 'appBlocker', id, error }
//   RN  -> Web  { channel: 'appBlocker', event: 'blockedAttempt', data: { appName } }
//
// RN side sketch:
//   <WebView
//     onMessage={async (e) => {
//       const msg = JSON.parse(e.nativeEvent.data);
//       if (msg.channel !== 'appBlocker') return;
//       const result = await NativeModules.AppBlocker[msg.method](...msg.args); // your native module
//       webRef.current.postMessage(JSON.stringify({ channel: 'appBlocker', id: msg.id, result }));
//     }}
//   />
// The native module uses the same Android/iOS APIs described in native/README.md.

import { createEmitter } from './emitter';

const TIMEOUT_MS = 15000;

export function createReactNativeAdapter(bridge) {
  const events = createEmitter();
  const pending = new Map();
  let seq = 0;
  let shield = null;
  let passUntil = 0;

  const onMessage = (ev) => {
    let msg = ev.data;
    if (typeof msg === 'string') {
      try { msg = JSON.parse(msg); } catch { return; }
    }
    if (!msg || msg.channel !== 'appBlocker') return;
    if (msg.event) {
      events.emit(msg.event, { ...(msg.data || {}), at: Date.now() });
      return;
    }
    const p = pending.get(msg.id);
    if (!p) return;
    pending.delete(msg.id);
    clearTimeout(p.timer);
    if (msg.error) p.reject(new Error(msg.error));
    else p.resolve(msg.result);
  };
  // Android WebView dispatches on document, iOS on window.
  window.addEventListener('message', onMessage);
  document.addEventListener('message', onMessage);

  const call = (method, ...args) =>
    new Promise((resolve, reject) => {
      const id = `ab${++seq}`;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`AppBlocker.${method} timed out`));
      }, TIMEOUT_MS);
      pending.set(id, { resolve, reject, timer });
      bridge.postMessage(JSON.stringify({ channel: 'appBlocker', id, method, args }));
    });

  return {
    platform: 'react-native',
    nativeBlocking: true,
    async getPermissionStatus() { return (await call('getShieldPermissions')) || 'prompt'; },
    async requestPermissions() { return (await call('requestShieldPermissions')) || 'prompt'; },
    async listInstalledApps() { return (await call('listInstalledApps')) || []; },
    async applyShield(cfg) {
      shield = cfg;
      await call('applyShield', { targets: cfg.apps.map((a) => a.target).filter(Boolean), reason: cfg.reason, until: cfg.until });
    },
    async liftShield() { shield = null; await call('liftShield'); },
    async grantPass(minutes) { passUntil = Date.now() + minutes * 60000; await call('grantPass', { minutes }); },
    async simulateLaunch(app) {
      const blocked = !!shield && passUntil < Date.now();
      if (blocked) events.emit('blockedAttempt', { app, at: Date.now() });
      return { blocked };
    },
    addListener: events.on,
  };
}
