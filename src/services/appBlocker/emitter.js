export function createEmitter() {
  const map = new Map();
  return {
    on(event, cb) {
      if (!map.has(event)) map.set(event, new Set());
      map.get(event).add(cb);
      return () => map.get(event).delete(cb);
    },
    emit(event, data) {
      (map.get(event) || []).forEach((cb) => {
        try { cb(data); } catch (e) { console.error('[AppBlocker] listener failed', e); }
      });
    },
  };
}
