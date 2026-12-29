import express from 'express';
import { GoogleGenAI } from '@google/genai';

const router = express.Router();

// The Gemini API key lives only on the server. It is read from the
// GEMINI_API_KEY environment variable and never sent to the browser.
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

let client = null;
function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!client) client = new GoogleGenAI({ apiKey });
  return client;
}

// POST /api/ai/generate  { prompt: string } -> { success: true, data: { text } }
router.post('/generate', async (req, res) => {
  const prompt = req.body?.prompt;
  if (typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ success: false, message: 'A non-empty "prompt" string is required.', data: {} });
  }
  if (prompt.length > 100000) {
    return res.status(413).json({ success: false, message: 'Prompt is too large.', data: {} });
  }

  const ai = getClient();
  if (!ai) {
    return res.status(503).json({
      success: false,
      message: 'AI service is not configured on the server. Set GEMINI_API_KEY in the backend environment.',
      data: {},
    });
  }

  try {
    const result = await ai.models.generateContent({ model: GEMINI_MODEL, contents: prompt });
    const text = typeof result?.text === 'string' ? result.text : '';
    if (!text) {
      return res.status(502).json({ success: false, message: 'Empty response from the AI model.', data: {} });
    }
    return res.status(200).json({ success: true, message: 'OK', data: { text } });
  } catch (err) {
    const status = err?.status;
    console.error('[AI] Gemini request failed:', err?.message || err);
    if (status === 401 || status === 403) {
      return res.status(502).json({ success: false, message: 'The server AI key was rejected by Gemini.', data: {} });
    }
    if (status === 404) {
      return res.status(502).json({ success: false, message: `Configured model "${GEMINI_MODEL}" was not found.`, data: {} });
    }
    if (status === 429) {
      return res.status(429).json({ success: false, message: 'AI rate limit reached. Please try again shortly.', data: {} });
    }
    return res.status(502).json({ success: false, message: 'AI request failed. Please try again.', data: {} });
  }
});

export default router;
