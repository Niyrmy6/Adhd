// Photo proofs live in their own localStorage keys so the main save stays small and
// fast to serialise. Images are already downscaled JPEGs (~30–60 KB each).
// If the browser's storage quota (~5 MB) is hit, the oldest photos are evicted first;
// their War Log entries stay, just without the picture.

const PREFIX = 'ironclad-proof-';
const INDEX = 'ironclad-proof-index';

const readIndex = () => {
  try { return JSON.parse(localStorage.getItem(INDEX)) || []; } catch { return []; }
};
const writeIndex = (ids) => {
  try { localStorage.setItem(INDEX, JSON.stringify(ids)); } catch { /* ignore */ }
};

export const proofStore = {
  get(id) {
    try { return localStorage.getItem(PREFIX + id); } catch { return null; }
  },

  /** Returns true if the image was stored. */
  put(id, dataUrl) {
    const ids = readIndex().filter((x) => x !== id);
    for (let attempt = 0; attempt < 60; attempt++) {
      try {
        localStorage.setItem(PREFIX + id, dataUrl);
        writeIndex([...ids, id]);
        return true;
      } catch {
        const oldest = ids.shift();
        if (!oldest) return false;
        try { localStorage.removeItem(PREFIX + oldest); } catch { /* ignore */ }
        writeIndex(ids);
      }
    }
    return false;
  },

  remove(id) {
    try { localStorage.removeItem(PREFIX + id); } catch { /* ignore */ }
    writeIndex(readIndex().filter((x) => x !== id));
  },

  has(id) { return readIndex().includes(id); },

  clear() {
    readIndex().forEach((id) => { try { localStorage.removeItem(PREFIX + id); } catch { /* ignore */ } });
    try { localStorage.removeItem(INDEX); } catch { /* ignore */ }
  },
};
