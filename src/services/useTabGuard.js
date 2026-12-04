import { useEffect, useRef } from 'react';

const AWAY_TITLE = '⚔ Return to your quest, Commander!';
const MIN_AWAY_MS = 3000; // ignore quick glances

/**
 * Browser "focus-tab detector". While `active`, it notices when the user switches tabs or
 * apps (Page Visibility API) and reports how long they were away on return.
 * On a native wrapper, the AppBlockerService covers other apps; this covers the browser.
 */
export function useTabGuard(active, onReturn) {
  const leftAt = useRef(0);
  const title = useRef('');
  const cb = useRef(onReturn);
  cb.current = onReturn;

  useEffect(() => {
    if (!active) return undefined;
    const onVis = () => {
      if (document.visibilityState === 'hidden') {
        leftAt.current = Date.now();
        title.current = document.title;
        document.title = AWAY_TITLE;
      } else if (leftAt.current) {
        const ms = Date.now() - leftAt.current;
        leftAt.current = 0;
        document.title = title.current;
        if (ms >= MIN_AWAY_MS) cb.current(ms);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      if (leftAt.current) document.title = title.current;
      leftAt.current = 0;
    };
  }, [active]);
}
