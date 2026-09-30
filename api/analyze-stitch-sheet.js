const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
// base64 of a 2.5MB JPEG ≈ 3.3MB string; keep comfortably under Vercel's 4.5MB limit
const MAX_BASE64_LEN = 4_000_000;

const QUOTA_CODES = new Set(['insufficient_quota', 'credit_balance_exhausted', 'billing_hard_limit_reached']);

function safeOpenAICode(status, errData) {
  const code = errData?.error?.code || '';
  if (status === 401) return { code: 'OPENAI_AUTH', msg: 'AI service authentication failed. Please check the OPENAI_API_KEY in Vercel environment variables.' };
  if (status === 429) {
    if (QUOTA_CODES.has(code)) return { code: 'OPENAI_QUOTA', msg: 'OpenAI account has no credits remaining. Add credits at platform.openai.com/settings/organization/billing/' };
    return { code: 'OPENAI_RATE_LIMIT', msg: 'AI service is rate-limited. Please wait a moment and try again.' };
  }
  if (status === 400) return { code: 'OPENAI_BAD_REQUEST', msg: `AI rejected the request (400): ${errData?.error?.message || 'invalid request'}.` };
  if (status === 404) return { code: 'OPENAI_MODEL', msg: 'AI model not found. The model may have been deprecated.' };
  if (status === 413) return { code: 'REQUEST_TOO_LARGE', msg: 'Image is too large for the AI service. Try a smaller image.' };
  if (status === 500) return { code: 'OPENAI_SERVER', msg: 'OpenAI server error. Please try again later.' };
  return { code: 'OPENAI_ERROR', msg: `AI service error (HTTP ${status}). Please try again.` };
}

export default async function handler(req, res) {
  // Read env var inside handler so warm function instances always see the current value
  const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

  // Safe diagnostic: GET /api/analyze-stitch-sheet → never logs key value
  if (req.method === 'GET') {
    const configured = !!OPENAI_API_KEY;
    console.log(`[analyze-stitch-sheet] OPENAI_API_KEY configured: ${configured}`);
    return res.status(200).json({ configured, env: Object.keys(process.env).filter(k => k.includes('OPENAI')) });
  }

  if (req.method !== 'POST') return res.status(405).end('Method Not Allowed');

  if (!OPENAI_API_KEY) {
    console.error('[analyze-stitch-sheet] OPENAI_API_KEY is not set in this environment.');
    return res.status(503).json({
      success: false,
      code: 'SERVER_CONFIG',
      error: 'AI analysis is not configured. Add OPENAI_API_KEY to Vercel environment variables.',
    });
  }

  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; }
  catch { return res.status(400).json({ success: false, code: 'BAD_REQUEST', error: 'Invalid request body.' }); }

  const { imageBase64, mimeType, workers = [], contextWorker = '' } = body || {};

  if (!imageBase64 || typeof imageBase64 !== 'string')
    return res.status(400).json({ success: false, code: 'INVALID_IMAGE', error: 'Image data required.' });
  if (!ALLOWED_MIMES.has(mimeType))
    return res.status(400).json({ success: false, code: 'INVALID_IMAGE', error: 'Unsupported image type. Use JPEG, PNG, or WebP.' });
  if (imageBase64.length > MAX_BASE64_LEN)
    return res.status(413).json({ success: false, code: 'REQUEST_TOO_LARGE', error: `Image too large after compression (${Math.round(imageBase64.length / 1024)}KB base64). Compress further.` });

  const workerList = workers.length > 0
    ? `Known workers in this system: ${workers.map(w => `"${w}"`).join(', ')}.`
    : '';
  const ctx = contextWorker ? `Primary worker context: "${contextWorker}".` : '';
  const year = new Date().getFullYear();

  const prompt = `You are analyzing a handwritten embroidery factory stitch count sheet (typically paper with rows of date, stitch count, and worker name).
${workerList}
${ctx}

Extract ALL valid stitch count entries and return ONLY valid JSON in this exact format:
{"entries":[{"workerName":"string","date":"YYYY-MM-DD","stitches":number,"confidence":number}]}

CRITICAL RULES:
1. Indian number formatting — commas are thousand separators, NOT decimals:
   4,05,019 → 405019 | 4,10,000 → 410000 | 3,02,589 → 302589 | 82,19,102 → 8219102
   Spaces or no separators are also valid: "4 05 125" or "405125" → 405125
2. Worker names: fuzzy-match against the known workers list (e.g. "Dilshd" → "Dilshad", "Dilshad." → "Dilshad"); use empty string only if completely unrecognizable
3. Dates: normalize to YYYY-MM-DD; if year is 2-digit or missing, assume ${year}; Indian formats like DD/MM/YY, DD-MM-YY, DD.MM.YY are common
4. Analyze TABLE STRUCTURE carefully — use column position to distinguish dates from stitch counts from serial numbers; do NOT treat dates or row numbers as stitches
5. Skip: table headers, column labels, row totals, grand-totals, crossed-out/cancelled entries, and non-data text
6. stitches: must be a positive integer; use 0 only if completely unreadable
7. confidence: 0.0–1.0; set below 0.7 for any uncertain digit, ambiguous date, or fuzzy name match; set 0.3 for unrecognized worker names
8. Return empty entries array if no valid stitch data found`;

  const requestPayloadSize = imageBase64.length;
  console.log(`[analyze-stitch-sheet] Request: mimeType=${mimeType} base64Len=${requestPayloadSize} workers=${workers.length}`);

  try {
    const oaResp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: `data:${mimeType};base64,${imageBase64}`, detail: 'high' } },
          ],
        }],
        max_tokens: 1500,
        response_format: { type: 'json_object' },
      }),
    });

    if (!oaResp.ok) {
      const errData = await oaResp.json().catch(() => ({}));
      const oeCode = errData?.error?.code || '';
      const oeMsg = String(errData?.error?.message || '').slice(0, 300);
      // Log full error server-side only — key is never logged
      console.error('[analyze-stitch-sheet] OpenAI HTTP error:', oaResp.status, `code=${oeCode}`, oeMsg);
      const { code, msg } = safeOpenAICode(oaResp.status, errData);
      return res.status(502).json({
        success: false,
        code,
        error: msg,
        openaiStatus: oaResp.status,
        openaiCode: oeCode || null,
        openaiMessage: oeMsg || null,
      });
    }

    const oaData = await oaResp.json();
    const content = oaData.choices?.[0]?.message?.content || '{}';
    console.log(`[analyze-stitch-sheet] OpenAI response length: ${content.length}`);

    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch (parseErr) {
      console.error('[analyze-stitch-sheet] JSON parse failed. Content snippet:', content.slice(0, 200));
      return res.status(502).json({ success: false, code: 'AI_RESPONSE_INVALID', error: 'AI returned an unreadable response. Please try again.' });
    }

    const raw = Array.isArray(parsed?.entries) ? parsed.entries : [];
    const entries = raw
      .filter(e => e && typeof e === 'object')
      .map(e => ({
        workerName: String(e.workerName || '').trim(),
        date: String(e.date || '').trim(),
        stitches: Math.max(0, Math.round(Number(e.stitches) || 0)),
        confidence: parseFloat(Math.max(0, Math.min(1, Number(e.confidence) || 0)).toFixed(2)),
      }));

    console.log(`[analyze-stitch-sheet] Extracted ${entries.length} entries.`);
    return res.status(200).json({ success: true, entries });
  } catch (err) {
    console.error('[analyze-stitch-sheet] Unexpected error:', err?.message || err);
    const isTimeout = err?.message?.includes('timeout') || err?.name === 'AbortError';
    if (isTimeout) {
      return res.status(504).json({ success: false, code: 'AI_TIMEOUT', error: 'AI analysis timed out. Try a smaller or clearer image.' });
    }
    return res.status(500).json({ success: false, code: 'SERVER_ERROR', error: 'Unexpected server error. Please try again.' });
  }
}
