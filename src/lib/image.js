// Downscale photos to small JPEGs before storing them.
const MAX = 560;
const QUALITY = 0.7;

function drawScaled(source, sw, sh) {
  const scale = Math.min(1, MAX / Math.max(sw, sh));
  const w = Math.round(sw * scale);
  const h = Math.round(sh * scale);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d').drawImage(source, 0, 0, w, h);
  return c.toDataURL('image/jpeg', QUALITY);
}

export function videoFrameToDataUrl(video) {
  if (!video.videoWidth) throw new Error('Camera is not ready yet.');
  return drawScaled(video, video.videoWidth, video.videoHeight);
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please choose an image file.'));
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try { resolve(drawScaled(img, img.naturalWidth, img.naturalHeight)); } catch (e) { reject(e); }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That image could not be read.')); };
    img.src = url;
  });
}
