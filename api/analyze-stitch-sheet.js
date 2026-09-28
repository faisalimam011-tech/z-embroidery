const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
// base64 of a 2.5MB JPEG ≈ 3.3MB string; keep comfortably under Vercel's 4.5MB limit
const MAX_BASE64_LEN = 4_000_000;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end('Method Not Allowed');

  if (!OPENAI_API_KEY) {
    return res.status(503).json({ error: 'Image analysis is not configured. Add OPENAI_API_KEY to Vercel environment variables.' });
  }

  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; }
  catch { return res.status(400).json({ error: 'Invalid request body.' }); }

  const { imageBase64, mimeType, workers = [], contextWorker = '' } = body || {};

  if (!imageBase64 || typeof imageBase64 !== 'string') return res.status(400).json({ error: 'Image data required.' });
  if (!ALLOWED_MIMES.has(mimeType)) return res.status(400).json({ error: 'Unsupported image type. Use JPEG, PNG, or WebP.' });
  if (imageBase64.length > MAX_BASE64_LEN) return res.status(413).json({ error: 'Image too large after compression.' });

  const workerList = workers.length > 0
    ? `Known workers in this system: ${workers.map(w => `"${w}"`).join(', ')}.`
    : '';
  const ctx = contextWorker ? `Primary worker context: "${contextWorker}".` : '';
  const year = new Date().getFullYear();

  const prompt = `You are analyzing an embroidery factory stitch count sheet.
${workerList}
${ctx}
Extract all stitch count entries from this image and return ONLY valid JSON:
{"entries":[{"workerName":"string","date":"YYYY-MM-DD","stitches":number,"confidence":number}]}

Rules:
- Indian number formatting: 4,05,019 means 405019 (commas are thousand separators, not decimals)
- Match worker names to the known workers list above (fuzzy match is fine; use empty string if unrecognizable)
- Normalize all dates to ISO 8601 format YYYY-MM-DD; if year is missing, assume ${year}
- Skip table headers, column labels, totals, grand-totals, irrelevant text
- stitches must be a positive integer (0 if unreadable)
- confidence: 0.0 to 1.0 (set below 0.7 for any uncertain value; empty workerName → 0.3)
- Return empty entries array if no valid rows found`;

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
      const msg = errData?.error?.message || `OpenAI error ${oaResp.status}`;
      console.error('[analyze-stitch-sheet] OpenAI error:', msg);
      return res.status(502).json({ error: 'Image analysis failed. Please try again.' });
    }

    const oaData = await oaResp.json();
    const content = oaData.choices?.[0]?.message?.content || '{}';
    let parsed;
    try { parsed = JSON.parse(content); } catch { parsed = {}; }

    const raw = Array.isArray(parsed?.entries) ? parsed.entries : [];
    const entries = raw
      .filter(e => e && typeof e === 'object')
      .map(e => ({
        workerName: String(e.workerName || '').trim(),
        date: String(e.date || '').trim(),
        stitches: Math.max(0, Math.round(Number(e.stitches) || 0)),
        confidence: parseFloat(Math.max(0, Math.min(1, Number(e.confidence) || 0)).toFixed(2)),
      }));

    return res.status(200).json({ entries });
  } catch (err) {
    console.error('[analyze-stitch-sheet] Error:', err);
    return res.status(500).json({ error: 'Image analysis failed. Please try again.' });
  }
}
