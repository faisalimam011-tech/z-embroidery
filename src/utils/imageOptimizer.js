/**
 * Shared image optimization utility — all uploads go through here.
 * Produces WebP (falls back to JPEG on very old browsers).
 * Never upscales an image that is already smaller than the target.
 */

const MIME_WEBP = 'image/webp';
const MIME_JPEG = 'image/jpeg';

// Best output MIME type — detect once at module load time.
const OUTPUT_MIME = (() => {
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    if (c.toDataURL(MIME_WEBP).startsWith('data:image/webp')) return MIME_WEBP;
  } catch {}
  return MIME_JPEG;
})();

function canvasToBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      blob => (blob ? resolve(blob) : reject(new Error('Canvas toBlob failed'))),
      OUTPUT_MIME,
      quality,
    );
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onerror = () => reject(new Error('Failed to load image.'));
    img.onload = () => resolve(img);
    img.src = src;
  });
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.onload = e => resolve(e.target.result);
    reader.readAsDataURL(file);
  });
}

function drawToCanvas(img, maxPx) {
  let { naturalWidth: w, naturalHeight: h } = img;
  if (w > maxPx || h > maxPx) {
    const ratio = Math.min(maxPx / w, maxPx / h);
    w = Math.round(w * ratio);
    h = Math.round(h * ratio);
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return canvas;
}

/**
 * Optimizes a File for upload as a design/work image.
 * Returns { fullBlob, thumbBlob, mime } where mime is the actual output type.
 * Full:  max 1600px long edge, quality ~0.78
 * Thumb: max 400px long edge, quality ~0.70
 */
export async function optimizeForUpload(file) {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file.');
  }
  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(dataUrl);

  const fullCanvas = drawToCanvas(img, 1600);
  const thumbCanvas = drawToCanvas(img, 400);

  const [fullBlob, thumbBlob] = await Promise.all([
    canvasToBlob(fullCanvas, 0.78),
    canvasToBlob(thumbCanvas, 0.70),
  ]);

  return { fullBlob, thumbBlob, mime: OUTPUT_MIME };
}

/**
 * Optimizes a client profile photo.
 * Returns { blob, mime } — square 500px crop is done by ImageCropModal before this.
 */
export async function optimizeClientPhoto(file) {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file.');
  }
  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(dataUrl);
  const canvas = drawToCanvas(img, 500);
  const blob = await canvasToBlob(canvas, 0.80);
  return { blob, mime: OUTPUT_MIME };
}

/**
 * Converts a base64 data URL to a Blob — used by the migration tool.
 */
export function dataUrlToBlob(dataUrl) {
  const [header, b64] = dataUrl.split(',');
  const mime = header.match(/:(.*?);/)?.[1] || MIME_JPEG;
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

/**
 * Optimizes an existing data URL (already-compressed base64) for re-upload.
 * Used by the migration tool to re-compress and produce a thumb.
 */
export async function reOptimizeDataUrl(dataUrl) {
  const img = await loadImage(dataUrl);
  const fullCanvas = drawToCanvas(img, 1600);
  const thumbCanvas = drawToCanvas(img, 400);
  const [fullBlob, thumbBlob] = await Promise.all([
    canvasToBlob(fullCanvas, 0.78),
    canvasToBlob(thumbCanvas, 0.70),
  ]);
  return { fullBlob, thumbBlob, mime: OUTPUT_MIME };
}
