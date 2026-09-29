/**
 * Supabase Storage helpers — design images and client photos.
 *
 * Bucket: z-embroidery-designs (must be created in Supabase Dashboard → Storage)
 * Path layout:
 *   full/{workId}/slot{n}.webp   — full-size design image
 *   thumb/{workId}/slot{n}.webp  — card/grid thumbnail
 *   clients/{name}.webp          — client profile photo
 */

export const DESIGNS_BUCKET = 'z-embroidery-designs';
const CACHE_YEAR = String(60 * 60 * 24 * 365); // 1 year in seconds

function ext(mime) {
  return mime === 'image/webp' ? 'webp' : 'jpg';
}

function sanitizeName(name) {
  return name.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
}

/**
 * Returns true if the URL is a Supabase Storage URL for our bucket.
 */
export function isStorageUrl(url) {
  return typeof url === 'string' && url.includes('/z-embroidery-designs/');
}

/**
 * Derives the thumbnail URL from a full-size Storage URL.
 * Non-Storage URLs (base64, external) are returned unchanged — they'll be
 * loaded as-is until migrated.
 */
export function getThumbUrl(fullUrl) {
  if (!fullUrl) return fullUrl;
  if (!isStorageUrl(fullUrl)) return fullUrl;
  return fullUrl.replace('/full/', '/thumb/');
}

/**
 * Gets the full public URL for a storage path.
 */
function publicUrl(supabase, path) {
  const { data } = supabase.storage.from(DESIGNS_BUCKET).getPublicUrl(path);
  return data?.publicUrl || '';
}

/**
 * Uploads full + thumbnail blobs for a design image slot.
 * Returns { fullUrl, thumbUrl } — both public Supabase Storage URLs.
 *
 * @param {object} supabase  — Supabase client
 * @param {string} workId    — work order ID
 * @param {number} slotIndex — 0, 1, or 2
 * @param {Blob}   fullBlob
 * @param {Blob}   thumbBlob
 * @param {string} mime
 */
export async function uploadDesignImage(supabase, workId, slotIndex, fullBlob, thumbBlob, mime, { upsert = true } = {}) {
  const extension = ext(mime);
  const fullPath = `full/${workId}/slot${slotIndex}.${extension}`;
  const thumbPath = `thumb/${workId}/slot${slotIndex}.${extension}`;

  const uploadOpts = {
    contentType: mime,
    cacheControl: CACHE_YEAR,
    upsert,
  };

  const [fullResult, thumbResult] = await Promise.all([
    supabase.storage.from(DESIGNS_BUCKET).upload(fullPath, fullBlob, uploadOpts),
    supabase.storage.from(DESIGNS_BUCKET).upload(thumbPath, thumbBlob, uploadOpts),
  ]);

  if (fullResult.error) throw new Error(`Upload failed: ${fullResult.error.message}`);
  if (thumbResult.error) throw new Error(`Thumbnail upload failed: ${thumbResult.error.message}`);

  return {
    fullUrl: publicUrl(supabase, fullPath),
    thumbUrl: publicUrl(supabase, thumbPath),
  };
}

/**
 * Migration-only upload: uses upsert:false so it never requires UPDATE policy.
 * If the object already exists from a previous partial attempt, returns the
 * existing public URL rather than failing.
 */
export async function migrateDesignImage(supabase, workId, slotIndex, fullBlob, thumbBlob, mime) {
  const extension = ext(mime);
  const fullPath = `full/${workId}/slot${slotIndex}.${extension}`;
  const thumbPath = `thumb/${workId}/slot${slotIndex}.${extension}`;

  const uploadOpts = { contentType: mime, cacheControl: CACHE_YEAR, upsert: false };

  async function tryUpload(path, blob) {
    const result = await supabase.storage.from(DESIGNS_BUCKET).upload(path, blob, uploadOpts);
    if (!result.error) return { path, existed: false };
    // 23505 = unique violation (object already exists at path)
    const alreadyExists =
      result.error.statusCode === '23505' ||
      (result.error.message || '').toLowerCase().includes('already exist') ||
      (result.error.message || '').toLowerCase().includes('duplicate') ||
      result.error.error === 'Duplicate';
    if (alreadyExists) return { path, existed: true };
    throw Object.assign(
      new Error(`Storage upload failed: ${result.error.message}`),
      { storageError: true, code: result.error.statusCode, detail: result.error.message }
    );
  }

  const [fullRes, thumbRes] = await Promise.all([
    tryUpload(fullPath, fullBlob),
    tryUpload(thumbPath, thumbBlob),
  ]);

  return {
    fullUrl: publicUrl(supabase, fullPath),
    thumbUrl: publicUrl(supabase, thumbPath),
    fullExisted: fullRes.existed,
    thumbExisted: thumbRes.existed,
  };
}

/**
 * Uploads a client profile photo.
 * Returns the public URL string.
 *
 * @param {object} supabase
 * @param {string} clientName
 * @param {Blob}   blob
 * @param {string} mime
 */
export async function uploadClientPhoto(supabase, clientName, blob, mime) {
  const path = `clients/${sanitizeName(clientName)}.${ext(mime)}`;
  const result = await supabase.storage.from(DESIGNS_BUCKET).upload(path, blob, {
    contentType: mime,
    cacheControl: CACHE_YEAR,
    upsert: true,
  });
  if (result.error) throw new Error(`Client photo upload failed: ${result.error.message}`);
  return publicUrl(supabase, path);
}

/**
 * Deletes all Storage files for a work order (full + thumb for each slot).
 * Silently ignores errors — used during cleanup, never blocking.
 */
export async function deleteDesignImages(supabase, workId) {
  const paths = [];
  for (let i = 0; i < 3; i++) {
    paths.push(`full/${workId}/slot${i}.webp`, `thumb/${workId}/slot${i}.webp`);
    paths.push(`full/${workId}/slot${i}.jpg`, `thumb/${workId}/slot${i}.jpg`);
  }
  try {
    await supabase.storage.from(DESIGNS_BUCKET).remove(paths);
  } catch {}
}

/**
 * Lists all objects in the designs bucket (for the audit).
 * Returns an array of { name, size, updatedAt } or empty array on error.
 */
export async function auditStorageBucket(supabase) {
  try {
    const folders = ['full', 'thumb', 'clients'];
    const results = [];
    for (const folder of folders) {
      const { data, error } = await supabase.storage.from(DESIGNS_BUCKET).list(folder, {
        limit: 1000,
        offset: 0,
        sortBy: { column: 'name', order: 'asc' },
      });
      if (!error && data) {
        for (const item of data) {
          if (item.metadata) {
            results.push({
              name: `${folder}/${item.name}`,
              size: item.metadata.size || 0,
              updatedAt: item.updated_at,
            });
          }
        }
      }
    }
    return results;
  } catch {
    return [];
  }
}
