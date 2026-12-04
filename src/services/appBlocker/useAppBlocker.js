import { useCallback, useEffect, useRef, useState } from 'react';
import AppBlockerService from './index';

/**
 * Keeps the platform blocker in sync with the React shield state.
 * @param {{ locked: boolean, apps: any[], reason: 'goal'|'focus', until: number, passUntil: number,
 *           onBlockedAttempt: (e: any) => void }} opts
 */
export function useAppBlocker({ locked, apps, reason, until, passUntil, onBlockedAttempt }) {
  const svc = AppBlockerService;
  const [permission, setPermission] = useState('prompt');
  const cbRef = useRef(onBlockedAttempt);
  cbRef.current = onBlockedAttempt;

  useEffect(() => {
    svc.getPermissionStatus().then(setPermission).catch(() => setPermission('unavailable'));
    return svc.addListener('blockedAttempt', (e) => cbRef.current && cbRef.current(e));
  }, [svc]);

  const appsKey = apps.map((a) => `${a.id}:${a.target}`).join('|');
  useEffect(() => {
    const run = locked ? svc.applyShield({ apps, reason, until }) : svc.liftShield();
    run.catch((e) => console.warn('[AppBlocker] sync failed', e));
  }, [locked, appsKey, reason, until]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (passUntil > Date.now()) {
      svc.grantPass(Math.ceil((passUntil - Date.now()) / 60000)).catch(() => {});
    }
  }, [passUntil, svc]);

  const requestPermissions = useCallback(async () => {
    try {
      const p = await svc.requestPermissions();
      setPermission(p);
      return p;
    } catch {
      setPermission('denied');
      return 'denied';
    }
  }, [svc]);

  return {
    platform: svc.platform,
    nativeBlocking: svc.nativeBlocking,
    permission,
    requestPermissions,
    simulateLaunch: (app) => svc.simulateLaunch(app),
    listInstalledApps: () => svc.listInstalledApps(),
  };
}
