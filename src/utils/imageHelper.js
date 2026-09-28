/**
 * Image compression and note-packing utilities for Embroidery Work designs.
 * Supports camera capture, gallery selection, client-side canvas compression,
 * and lossless persistence across Supabase without requiring table alterations.
 */

/**
 * Compresses an image File or Blob into a high-efficiency JPEG data URL.
 * Resizes large camera photos (often 5MB-10MB) down to max 800x800,
 * resulting in ~30KB-70KB payload suitable for instant cloud sync.
 *
 * @param {File|Blob} file 
 * @param {Object} options
 * @param {number} options.maxWidth
 * @param {number} options.maxHeight
 * @param {number} options.quality (0.0 to 1.0)
 * @returns {Promise<string>} Data URL string
 */
export function compressImage(file, { maxWidth = 800, maxHeight = 800, quality = 0.72 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file) {
      return reject(new Error('No file provided for compression.'));
    }

    if (!file.type.startsWith('image/')) {
      return reject(new Error('Selected file is not an image.'));
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to load image element.'));
      img.onload = () => {
        try {
          let { width, height } = img;

          // Scale down if either dimension exceeds the max limit
          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          // Fill background white in case of transparent PNGs converting to JPEG
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(compressedDataUrl);
        } catch (err) {
          reject(err);
        }
      };
      img.src = e.target.result;
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Extracts clean user notes and ALL image URLs from the stored notes string or direct DB column.
 * Supports:
 *   Single image (legacy):  [IMG:url]
 *   Multiple images (new):  [IMG:url1][IMG2:url2][IMG3:url3]
 */
export function unpackNotesWithImage(rawNotes = '', directImageUrl = '') {
  const notesStr = String(rawNotes || '');

  // Extract first image tag: [IMG:url] (no digit suffix)
  const firstMatch = notesStr.match(/\[IMG:([^\]]+)\]/);
  const firstUrl = firstMatch ? firstMatch[1].trim() : '';

  // Extract additional image tags: [IMG2:url], [IMG3:url], etc.
  const additionalMap = {};
  const addlRegex = /\[IMG(\d+):([^\]]+)\]/g;
  let m;
  while ((m = addlRegex.exec(notesStr)) !== null) {
    additionalMap[parseInt(m[1], 10)] = m[2].trim();
  }
  const sortedAdditional = Object.keys(additionalMap)
    .map(Number)
    .sort((a, b) => a - b)
    .map(idx => additionalMap[idx]);

  const allUrls = [];
  if (firstUrl) allUrls.push(firstUrl);
  allUrls.push(...sortedAdditional);

  // Remove ALL image tags from notes (including [IMG2:...], [IMG3:...])
  const cleanedNotes = notesStr.replace(/\[IMG\d*:[^\]]+\]/g, '').trim();

  const finalImageUrl = directImageUrl
    ? String(directImageUrl).trim()
    : (allUrls[0] || '');

  const imageUrls = allUrls.length > 0 ? allUrls : (finalImageUrl ? [finalImageUrl] : []);

  return {
    notes: cleanedNotes,
    imageUrl: finalImageUrl,
    imageUrls
  };
}

/**
 * Packs clean user notes and an array of image URLs into a single notes string.
 * First image uses [IMG:url], subsequent images use [IMG2:url], [IMG3:url], etc.
 * Falls back to the single imageUrl parameter when imageUrls array is absent.
 */
export function packNotesWithImage(cleanNotes = '', imageUrl = '', imageUrls = null) {
  // Strip any existing image tags (old and new style)
  const baseNotes = String(cleanNotes || '').replace(/\[IMG\d*:[^\]]+\]/g, '').trim();

  // Prefer the explicit array; fall back to the single URL
  let urls = [];
  if (Array.isArray(imageUrls) && imageUrls.filter(Boolean).length > 0) {
    urls = imageUrls.map(u => String(u || '').trim()).filter(Boolean);
  } else {
    const trimmedUrl = String(imageUrl || '').trim();
    if (trimmedUrl) urls = [trimmedUrl];
  }

  if (urls.length === 0) return baseNotes;

  // Build: [IMG:url1][IMG2:url2][IMG3:url3]
  const imgTags = urls
    .map((url, i) => (i === 0 ? `[IMG:${url}]` : `[IMG${i + 1}:${url}]`))
    .join('');

  return baseNotes ? `${baseNotes} ${imgTags}` : imgTags;
}
