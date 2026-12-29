// Vercel serverless function: POST /api/ai/generate { prompt } -> { success, data: { text } }
// Same contract as backend/routes/aiRoutes.js (Express, local dev).
// GEMINI_API_KEY is read from the server environment only (set it in the
// Vercel dashboard) and never reaches the browser.
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed.', data: {} });
  }
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  const prompt = body?.prompt;
  if (typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ success: false, message: 'A non-empty "prompt" string is required.', data: {} });
  }
  if (prompt.length > 100000) {
    return res.status(413).json({ success: false, message: 'Prompt is too large.', data: {} });
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      success: false,
      message: 'AI service is not configured on the server. Set GEMINI_API_KEY in the Vercel environment variables.',
      data: {},
    });
  }
  try {
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      },
    );
    if (!upstream.ok) {
      console.error('[AI] Gemini request failed with status', upstream.status);
      if (upstream.status === 401 || upstream.status === 403) {
        return res.status(502).json({ success: false, message: 'The server AI key was rejected by Gemini.', data: {} });
      }
      if (upstream.status === 404) {
        return res.status(502).json({ success: false, message: `Configured model "${GEMINI_MODEL}" was not found.`, data: {} });
      }
      if (upstream.status === 429) {
        return res.status(429).json({ success: false, message: 'AI rate limit reached. Please try again shortly.', data: {} });
      }
      return res.status(502).json({ success: false, message: 'AI request failed. Please try again.', data: {} });
    }
    const payload = await upstream.json().catch(() => null);
    const parts = payload?.candidates?.[0]?.content?.parts ?? [];
    const text = parts.map((p) => p?.text ?? '').join('');
    if (!text) {
      return res.status(502).json({ success: false, message: 'Empty response from the AI model.', data: {} });
    }
    return res.status(200).json({ success: true, message: 'OK', data: { text } });
  } catch (err) {
    console.error('[AI] Gemini request failed:', err?.message || err);
    return res.status(502).json({ success: false, message: 'AI request failed. Please try again.', data: {} });
  }
}
