/**
 * App-level duplicate design detection helpers.
 * Uses pHash (perceptual hashing) — 100% free, no external API.
 */
import { computeHash, hashSimilarity, THRESHOLD_SHOW_MODAL } from './pHash.js';
import { getThumbUrl } from './supabaseStorage.js';
import { getSupabaseClient } from './supabaseClient.js';

const MONTH_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function fmtDate(iso) {
  if (!iso) return '';
  const [, m, d] = iso.split('-');
  return `${d} ${MONTH_SHORT[Number(m) - 1]}`;
}

/**
 * Computes pHash for a single image URL.
 * Returns hex string, or null on failure (never throws).
 */
export async function safeComputeHash(imageUrl) {
  if (!imageUrl) return null;
  try {
    return await computeHash(imageUrl);
  } catch {
    return null;
  }
}

/**
 * Finds the top matches for a given hash across all work orders in workData.
 *
 * Each work order may have up to 3 image hashes in `imageHashes` (array aligned
 * with `imageUrls`). We compare the new hash against every stored hash and keep
 * the top-3 matches above THRESHOLD_SHOW_MODAL.
 *
 * @param {string}   newHash     — 16-char hex pHash of the image being uploaded
 * @param {object[]} workData    — array of work-order objects from the app state
 * @param {string}   excludeId  — work order ID to skip (the one being edited)
 * @returns {object[]} up to 3 matches, each: { work, slotIndex, similarity, thumbUrl }
 */
export function findSimilarDesigns(newHash, workData, excludeId = null) {
  if (!newHash || !Array.isArray(workData)) return [];

  const candidates = [];

  for (const w of workData) {
    if (w.id === excludeId) continue;
    const hashes = Array.isArray(w.imageHashes) ? w.imageHashes : [];
    const urls   = Array.isArray(w.imageUrls)   ? w.imageUrls   : (w.imageUrl ? [w.imageUrl] : []);

    hashes.forEach((storedHash, slotIndex) => {
      if (!storedHash) return;
      const similarity = hashSimilarity(newHash, storedHash);
      if (similarity >= THRESHOLD_SHOW_MODAL) {
        const rawUrl = urls[slotIndex] || urls[0] || '';
        candidates.push({
          work: w,
          slotIndex,
          similarity,
          thumbUrl: getThumbUrl(rawUrl) || rawUrl,
          imageUrl: rawUrl,
        });
      }
    });
  }

  // Sort best first, return top 3
  candidates.sort((a, b) => b.similarity - a.similarity);
  // Deduplicate: keep only the best hit per work order
  const seen = new Set();
  return candidates.filter(c => {
    if (seen.has(c.work.id)) return false;
    seen.add(c.work.id);
    return true;
  }).slice(0, 3);
}

/**
 * Formats a match into display-ready metadata text.
 */
export function matchMeta(work) {
  const parts = [];
  if (work.clientName) parts.push(work.clientName);
  if (work.date) parts.push(fmtDate(work.date));
  if (work.addaNumber) parts.push(`Adaa #${work.addaNumber}`);
  if (work.designNumber) parts.push(`Design ${work.designNumber}`);
  return parts;
}

/**
 * Saves image hashes for a work order directly via Supabase
 * (partial update — bypasses the repository's version-conflict check).
 * Fails silently if the DB column does not yet exist.
 * Call this AFTER the main work order save, never blocking it.
 *
 * @param {string}        workId  — work order ID
 * @param {(string|null)[]} hashes — array of hex hashes, aligned with imageUrls
 */
export async function saveImageHashes(workId, hashes) {
  const supabase = getSupabaseClient();
  if (!supabase || !workId) return;
  try {
    await supabase
      .from('work_orders')
      .update({ image_hashes: hashes })
      .eq('id', workId);
  } catch {
    // Silently ignored — column may not exist yet (pre-migration)
  }
}

/**
 * Backfill helper: processes work orders that have images but no stored hashes.
 *
 * @param {object[]}  workData   — full work order array from app state
 * @param {Function}  onProgress — called with (done, total) after each image
 * @returns {{ processed: number, skipped: number, failed: string[] }}
 */
export async function backfillHashes(workData, onProgress) {
  const toProcess = workData.filter(w => {
    const urls = Array.isArray(w.imageUrls) ? w.imageUrls : (w.imageUrl ? [w.imageUrl] : []);
    const hashes = Array.isArray(w.imageHashes) ? w.imageHashes : [];
    const hasImages = urls.some(Boolean);
    const needsHash = urls.some((url, i) => url && !hashes[i]);
    return hasImages && needsHash;
  });

  let processed = 0;
  let failed = [];
  const total = toProcess.length;

  for (const w of toProcess) {
    const urls   = Array.isArray(w.imageUrls) ? w.imageUrls : (w.imageUrl ? [w.imageUrl] : []);
    const hashes = Array.isArray(w.imageHashes) ? [...w.imageHashes] : Array(urls.length).fill(null);

    let anyNew = false;
    for (let i = 0; i < urls.length; i++) {
      if (!urls[i] || hashes[i]) continue; // skip empty slots and already-hashed
      const hash = await safeComputeHash(getThumbUrl(urls[i]) || urls[i]);
      if (hash) {
        hashes[i] = hash;
        anyNew = true;
      } else {
        failed.push(`${w.clientName} ${w.date} slot${i}`);
      }
    }

    if (anyNew) await saveImageHashes(w.id, hashes);
    processed++;
    onProgress?.(processed, total);
  }

  return { processed, skipped: workData.length - toProcess.length, failed };
}

/**
 * Finds similar designs for active search — lower threshold and more results than
 * findSimilarDesigns (which is tuned for duplicate upload warnings).
 *
 * @param {string}   newHash    — 16-char hex pHash of the reference image
 * @param {object[]} workData   — array of work-order objects from the app state
 * @param {string}   excludeId  — work order ID to skip (if reference is an existing design)
 * @param {object}   opts
 * @param {number}   opts.limit     — max results (default 20)
 * @param {number}   opts.threshold — min similarity % (default 70)
 * @returns {object[]} matches: { work, slotIndex, similarity, thumbUrl, imageUrl }
 */
export function searchSimilarDesigns(newHash, workData, excludeId = null, {
  limit = 20,
  threshold = 70,
} = {}) {
  if (!newHash || !Array.isArray(workData)) return [];

  const candidates = [];

  for (const w of workData) {
    if (w.id === excludeId) continue;
    const hashes = Array.isArray(w.imageHashes) ? w.imageHashes : [];
    const urls   = Array.isArray(w.imageUrls)   ? w.imageUrls   : (w.imageUrl ? [w.imageUrl] : []);

    let bestForWork = null;
    hashes.forEach((storedHash, slotIndex) => {
      if (!storedHash) return;
      const similarity = hashSimilarity(newHash, storedHash);
      if (similarity >= threshold) {
        if (!bestForWork || similarity > bestForWork.similarity) {
          const rawUrl = urls[slotIndex] || urls[0] || '';
          bestForWork = { work: w, slotIndex, similarity, thumbUrl: getThumbUrl(rawUrl) || rawUrl, imageUrl: rawUrl };
        }
      }
    });
    if (bestForWork) candidates.push(bestForWork);
  }

  candidates.sort((a, b) => b.similarity - a.similarity);
  return candidates.slice(0, limit);
}

/**
 * Count work orders with images that are missing hashes (for the backfill banner).
 */
export function countMissingHashes(workData) {
  if (!Array.isArray(workData)) return 0;
  return workData.filter(w => {
    const urls = Array.isArray(w.imageUrls) ? w.imageUrls : (w.imageUrl ? [w.imageUrl] : []);
    const hashes = Array.isArray(w.imageHashes) ? w.imageHashes : [];
    return urls.some((url, i) => url && !hashes[i]);
  }).length;
}
