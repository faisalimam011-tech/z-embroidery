/**
 * Browser-side perceptual image hashing (pHash) — 100% free, no external API.
 *
 * Algorithm:
 *   1. Draw image into a 32×32 grayscale canvas
 *   2. Compute 2-D DCT-II on the 32×32 luminance matrix
 *   3. Take the top-left 8×8 block (64 low-frequency coefficients)
 *   4. Compute mean of those 64 values
 *   5. Build 64-bit fingerprint: bit[i] = coeff[i] >= mean ? 1 : 0
 *   6. Encode as 16-character lowercase hex string
 *
 * Hamming distance between two hashes → similarity:
 *   similarity% = (64 − distance) / 64 × 100
 *   ≤  5 bits different → ≥ 92% — possible duplicate
 *    6–10 bits different → 84–91% — very similar
 *   11–15 bits different → 77–83% — similar
 *   > 15 bits different  → different designs
 */

const HASH_SIZE = 32;  // image is resized to HASH_SIZE × HASH_SIZE before DCT
const DCT_SIZE  = 8;   // only the top-left DCT_SIZE × DCT_SIZE block is used
const TOTAL_BITS = DCT_SIZE * DCT_SIZE; // 64

// Precompute cosine table for 2D-DCT: COS[u][x] = cos((2x+1)*u*π / 2*N)
const COS = (() => {
  const N = HASH_SIZE;
  const table = [];
  for (let u = 0; u < N; u++) {
    table[u] = new Float64Array(N);
    for (let x = 0; x < N; x++) {
      table[u][x] = Math.cos(((2 * x + 1) * u * Math.PI) / (2 * N));
    }
  }
  return table;
})();

function orthNorm(k, N) {
  return k === 0 ? 1 / Math.sqrt(N) : Math.sqrt(2 / N);
}

/**
 * 2-D DCT-II: separable row + column passes.
 * Input:  Float64Array of length N² (row-major)
 * Output: Float64Array of length N² DCT coefficients
 */
function dct2d(pixels, N) {
  const row = new Float64Array(N * N);
  const out = new Float64Array(N * N);

  // Row-wise DCT
  for (let y = 0; y < N; y++) {
    for (let u = 0; u < N; u++) {
      let s = 0;
      for (let x = 0; x < N; x++) s += pixels[y * N + x] * COS[u][x];
      row[y * N + u] = orthNorm(u, N) * s;
    }
  }

  // Column-wise DCT
  for (let v = 0; v < N; v++) {
    for (let u = 0; u < N; u++) {
      let s = 0;
      for (let y = 0; y < N; y++) s += row[y * N + u] * COS[v][y];
      out[v * N + u] = orthNorm(v, N) * s;
    }
  }

  return out;
}

/**
 * Loads an image URL into a 32×32 grayscale canvas and returns the
 * luminance pixel array (Float64Array of length HASH_SIZE²).
 * crossOrigin is set so Supabase Storage CDN images work without tainting.
 */
function loadGrayscalePixels(imageUrl) {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => reject(new Error('pHash: image load failed'));
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = HASH_SIZE;
      canvas.height = HASH_SIZE;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, HASH_SIZE, HASH_SIZE);
      ctx.drawImage(img, 0, 0, HASH_SIZE, HASH_SIZE);
      const { data } = ctx.getImageData(0, 0, HASH_SIZE, HASH_SIZE);
      // BT.601 luminance: 0.299R + 0.587G + 0.114B
      const pixels = new Float64Array(HASH_SIZE * HASH_SIZE);
      for (let i = 0; i < pixels.length; i++) {
        const j = i * 4;
        pixels[i] = 0.299 * data[j] + 0.587 * data[j + 1] + 0.114 * data[j + 2];
      }
      resolve(pixels);
    };
    img.src = imageUrl;
  });
}

/**
 * Computes pHash from an image URL (Supabase Storage, data URL, or blob URL).
 * Returns a 16-character lowercase hex string (64-bit fingerprint).
 * Throws on error — callers should wrap in try/catch.
 */
export async function computeHash(imageUrl) {
  const pixels = await loadGrayscalePixels(imageUrl);
  const dct = dct2d(pixels, HASH_SIZE);

  // Extract top-left DCT_SIZE × DCT_SIZE block
  const block = new Float64Array(TOTAL_BITS);
  for (let v = 0; v < DCT_SIZE; v++) {
    for (let u = 0; u < DCT_SIZE; u++) {
      block[v * DCT_SIZE + u] = dct[v * HASH_SIZE + u];
    }
  }

  // Mean
  let sum = 0;
  for (let i = 0; i < TOTAL_BITS; i++) sum += block[i];
  const mean = sum / TOTAL_BITS;

  // Build hex: 4 bits per hex char, 16 chars total
  let hex = '';
  for (let i = 0; i < TOTAL_BITS; i += 4) {
    let nibble = 0;
    for (let b = 0; b < 4; b++) {
      if (i + b < TOTAL_BITS && block[i + b] >= mean) nibble |= (1 << (3 - b));
    }
    hex += nibble.toString(16);
  }
  return hex; // e.g. "a3f1b2c4d5e6f7a8" (16 chars)
}

/**
 * Hamming distance between two 16-char hex hash strings.
 * Returns 64 if either hash is invalid (safe fallback).
 */
export function hammingDistance(a, b) {
  if (!a || !b || a.length !== 16 || b.length !== 16) return 64;
  let dist = 0;
  for (let i = 0; i < 16; i++) {
    let xor = (parseInt(a[i], 16) ^ parseInt(b[i], 16));
    while (xor) { dist += xor & 1; xor >>= 1; }
  }
  return dist;
}

/**
 * Similarity as a percentage 0–100.
 * 100 = identical, 0 = completely different.
 */
export function hashSimilarity(a, b) {
  return Math.round((TOTAL_BITS - hammingDistance(a, b)) / TOTAL_BITS * 100);
}

// Thresholds
export const THRESHOLD_DUPLICATE    = 92; // ≤ 5 bits different
export const THRESHOLD_VERY_SIMILAR = 84; // 6–10 bits different
export const THRESHOLD_SHOW_MODAL   = 84; // minimum to interrupt user

/**
 * Returns a UX-facing level string, or null if below threshold.
 */
export function getSimilarityLevel(similarity) {
  if (similarity >= THRESHOLD_DUPLICATE)    return 'duplicate';
  if (similarity >= THRESHOLD_VERY_SIMILAR) return 'very-similar';
  return null;
}
