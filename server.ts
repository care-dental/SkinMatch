import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const VALID_SKIN_TYPES = new Set(['Oily', 'Dry', 'Combination', 'Sensitive', 'Normal']);
const MAX_BASE64_LENGTH = 10_000_000; // ~7.5MB binary

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function validateImagePayload(body: unknown):
  | { ok: true; base64Data: string; mimeType: string }
  | { ok: false; status: number; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, status: 400, error: 'Invalid request body.' };
  }
  const record = body as Record<string, unknown>;
  let base64Data = typeof record.base64Data === 'string' ? record.base64Data.trim() : '';
  let mimeType = typeof record.mimeType === 'string' ? record.mimeType.trim().toLowerCase() : 'image/jpeg';

  if (base64Data.startsWith('data:')) {
    const commaIdx = base64Data.indexOf(',');
    if (commaIdx === -1) {
      return { ok: false, status: 400, error: 'Malformed image data URL.' };
    }
    const header = base64Data.slice(5, commaIdx);
    const semiIdx = header.indexOf(';');
    if (semiIdx !== -1) {
      mimeType = header.slice(0, semiIdx).toLowerCase();
    }
    base64Data = base64Data.slice(commaIdx + 1);
  }

  if (mimeType === 'image/jpg') {
    mimeType = 'image/jpeg';
  }
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return { ok: false, status: 400, error: 'Please upload a JPEG, PNG, or WebP image.' };
  }
  if (!base64Data || base64Data.length < 32) {
    return { ok: false, status: 400, error: 'Please provide a valid image photo.' };
  }
  if (base64Data.length > MAX_BASE64_LENGTH) {
    return { ok: false, status: 413, error: 'Image is too large. Please try a smaller photo.' };
  }

  return { ok: true, base64Data, mimeType };
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message: 'The Gemini API key could not be authenticated. Please verify it in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'AI analysis quota reached right now. Please wait a moment and try again.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 502,
      message: 'The AI analysis service model was unavailable. Please try again shortly.',
    };
  }
  return {
    status: 502,
    message: 'Could not complete the AI analysis. Please try again with a clearer photo.',
  };
}

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return trimmed;
}

const app = express();
app.use(express.json({ limit: '15mb' }));

app.post('/api/analyze-skin', async (req, res) => {
  const validated = validateImagePayload(req.body);
  if (!validated.ok) {
    res.status(validated.status).json({ error: validated.error });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured. Please check Settings > Secrets.',
    });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'You are a careful skincare cosmetology analyst evaluating visible facial skin characteristics from a photo. ' +
        'Assess visible oiliness, dryness, redness, and pores objectively without making medical diagnoses. ' +
        'Classify into exactly one of: Oily, Dry, Combination, Sensitive, Normal. ' +
        'Provide exactly 2 short, practical, encouraging observations (1 sentence each, max 18 words each) focused on visible traits. ' +
        'Also rate visible oiliness, dryness, redness, and pore visibility each as Low, Moderate, or High. ' +
        'If the image does not clearly show skin or a face, set isClearFace to false and explain briefly in observations.',
      input: [
        {
          type: 'image',
          mime_type: validated.mimeType,
          data: validated.base64Data,
        },
        {
          type: 'text',
          text: 'Analyze this selfie for visible oiliness, dryness, redness, and pores, then classify the skin type.',
        },
      ],
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            isClearFace: {
              type: 'boolean',
              description: 'Whether a human face or cheek/forehead skin area is clearly visible.',
            },
            skinType: {
              type: 'string',
              enum: ['Oily', 'Dry', 'Combination', 'Sensitive', 'Normal'],
            },
            observations: {
              type: 'array',
              items: { type: 'string' },
              description: 'Exactly 2 short observations about visible skin traits.',
            },
            visibleMetrics: {
              type: 'object',
              properties: {
                oiliness: { type: 'string', enum: ['Low', 'Moderate', 'High'] },
                dryness: { type: 'string', enum: ['Low', 'Moderate', 'High'] },
                redness: { type: 'string', enum: ['Low', 'Moderate', 'High'] },
                pores: { type: 'string', enum: ['Low', 'Moderate', 'High'] },
              },
              required: ['oiliness', 'dryness', 'redness', 'pores'],
            },
          },
          required: ['isClearFace', 'skinType', 'observations', 'visibleMetrics'],
        },
      },
    });

    const rawText = interaction.output_text;
    if (!rawText) {
      res.status(502).json({ error: 'Empty response from AI analysis. Please try another photo.' });
      return;
    }

    const parsed = JSON.parse(stripJsonFences(rawText)) as {
      isClearFace?: boolean;
      skinType?: string;
      observations?: unknown;
      visibleMetrics?: {
        oiliness?: string;
        dryness?: string;
        redness?: string;
        pores?: string;
      };
    };

    if (parsed.isClearFace === false) {
      res.status(422).json({
        error: 'We could not clearly see facial skin in that photo. Please try a well-lit front-facing selfie.',
      });
      return;
    }

    const skinType =
      parsed.skinType && VALID_SKIN_TYPES.has(parsed.skinType) ? parsed.skinType : 'Normal';
    const observations = Array.isArray(parsed.observations)
      ? parsed.observations
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .slice(0, 2)
      : [];

    res.json({
      skinType,
      observations:
        observations.length >= 2
          ? observations
          : [
              'Skin surface texture appears relatively even under the current lighting.',
              'Re-scan in soft natural daylight for the most accurate oil and redness assessment.',
            ],
      visibleMetrics: {
        oiliness: parsed.visibleMetrics?.oiliness || 'Low',
        dryness: parsed.visibleMetrics?.dryness || 'Low',
        redness: parsed.visibleMetrics?.redness || 'Low',
        pores: parsed.visibleMetrics?.pores || 'Low',
      },
    });
  } catch (err) {
    console.error('Error in /api/analyze-skin:', err);
    const mapped = extractGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/analyze-product', async (req, res) => {
  const validated = validateImagePayload(req.body);
  if (!validated.ok) {
    res.status(validated.status).json({ error: validated.error });
    return;
  }

  const bodyRecord = (req.body || {}) as Record<string, unknown>;
  const rawSkinType = typeof bodyRecord.skinType === 'string' ? bodyRecord.skinType.trim() : '';
  const skinType = VALID_SKIN_TYPES.has(rawSkinType) ? rawSkinType : 'Normal';
  const productHint =
    typeof bodyRecord.productHint === 'string' ? bodyRecord.productHint.trim().slice(0, 100) : '';

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured. Please check Settings > Secrets.',
    });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        `You are a dermatological cosmetic chemist reviewing a skincare product's ingredient list photo for someone with ${skinType} skin. ` +
        'Read the product name (if visible, or infer the category cleanly, or use the user hint if provided) and parse the visible INCI ingredients. ' +
        'Score compatibility strictly from 0 to 100 for this exact skin type. ' +
        'Verdict rubric: 75-100 = "Great Match", 45-74 = "Use With Caution", 0-44 = "Avoid". ' +
        'List up to 6 key beneficial ("goodIngredients") and up to 6 concerning/irritating/comedogenic ("flaggedIngredients") ingredients actually relevant to this skin type, each with a concise plain-English reason (under 10 words). ' +
        'Provide a clear, helpful 2-sentence summary explaining why it fits or does not fit their skin type. ' +
        'If the image does not show readable skincare ingredients or a product label, set isReadableLabel to false.',
      input: [
        {
          type: 'image',
          mime_type: validated.mimeType,
          data: validated.base64Data,
        },
        {
          type: 'text',
          text:
            `Evaluate this skincare product ingredient list for ${skinType} skin.` +
            (productHint ? ` User noted product name: "${productHint}".` : ''),
        },
      ],
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            isReadableLabel: {
              type: 'boolean',
              description: 'Whether a skincare ingredient list or product label is readable in the image.',
            },
            productName: {
              type: 'string',
              description: 'Name of the product or clear descriptive label if brand is cropped.',
            },
            matchScore: {
              type: 'integer',
              description: 'Compatibility score from 0 to 100.',
            },
            verdict: {
              type: 'string',
              enum: ['Great Match', 'Use With Caution', 'Avoid'],
            },
            goodIngredients: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  reason: { type: 'string' },
                },
                required: ['name', 'reason'],
              },
            },
            flaggedIngredients: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  reason: { type: 'string' },
                },
                required: ['name', 'reason'],
              },
            },
            summary: {
              type: 'string',
              description: 'A simple, clear 2-sentence summary.',
            },
          },
          required: [
            'isReadableLabel',
            'productName',
            'matchScore',
            'verdict',
            'goodIngredients',
            'flaggedIngredients',
            'summary',
          ],
        },
      },
    });

    const rawText = interaction.output_text;
    if (!rawText) {
      res.status(502).json({ error: 'Empty response from AI analysis. Please try another photo.' });
      return;
    }

    const parsed = JSON.parse(stripJsonFences(rawText)) as {
      isReadableLabel?: boolean;
      productName?: string;
      matchScore?: number;
      verdict?: string;
      goodIngredients?: Array<{ name?: string; reason?: string }>;
      flaggedIngredients?: Array<{ name?: string; reason?: string }>;
      summary?: string;
    };

    if (parsed.isReadableLabel === false) {
      res.status(422).json({
        error: 'We could not read an ingredient list in that photo. Please hold the label flat in bright light and retake.',
      });
      return;
    }

    const rawScore = Number(parsed.matchScore);
    const matchScore = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : 50;
    const verdict =
      matchScore >= 75 ? 'Great Match' : matchScore >= 45 ? 'Use With Caution' : 'Avoid';

    res.json({
      productName: (parsed.productName || productHint || 'Skincare Product').trim().slice(0, 80),
      matchScore,
      verdict,
      goodIngredients: Array.isArray(parsed.goodIngredients)
        ? parsed.goodIngredients
            .filter((item) => item && typeof item.name === 'string' && item.name.trim())
            .slice(0, 6)
            .map((item) => ({
              name: String(item.name).trim(),
              reason: String(item.reason || 'Supports healthy skin').trim(),
            }))
        : [],
      flaggedIngredients: Array.isArray(parsed.flaggedIngredients)
        ? parsed.flaggedIngredients
            .filter((item) => item && typeof item.name === 'string' && item.name.trim())
            .slice(0, 6)
            .map((item) => ({
              name: String(item.name).trim(),
              reason: String(item.reason || 'May irritate your skin type').trim(),
            }))
        : [],
      summary:
        typeof parsed.summary === 'string' && parsed.summary.trim().length > 0
          ? parsed.summary.trim()
          : `Scored ${matchScore}% for ${skinType} skin based on the detected ingredients. Patch test before regular use.`,
    });
  } catch (err) {
    console.error('Error in /api/analyze-product:', err);
    const mapped = extractGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SkinMatch AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SkinMatch AI server:', err);
  process.exit(1);
});
