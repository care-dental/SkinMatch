import { clampScore, getVerdictFromScore } from './skinLogic';
import type {
  IngredientNote,
  MetricLevel,
  ProductScanResult,
  SkinAnalysisResult,
  SkinType,
  VisibleSkinMetrics,
} from './types';

export const GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const GEMINI_REST_BASE = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const VALID_SKIN_TYPES = new Set<SkinType>(['Oily', 'Dry', 'Combination', 'Sensitive', 'Normal']);
const VALID_METRIC_LEVELS = new Set<MetricLevel>(['Low', 'Moderate', 'High']);

export interface ImagePayload {
  base64Data: string;
  mimeType: string;
}

export interface ProductAnalysisRequest extends ImagePayload {
  skinType: SkinType;
  productHint?: string;
}

interface GeminiRestErrorBody {
  error?: {
    message?: string;
    status?: string;
    code?: number;
  };
}

interface GeminiRestSuccessBody {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
  error?: {
    message?: string;
  };
}

export function getGeminiApiKey(): string {
  const viteKey =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_GEMINI_API_KEY ?? '').trim()
      : '';
  if (viteKey && viteKey !== 'MY_GEMINI_API_KEY') {
    return viteKey;
  }

  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  const nodeKey = (proc?.env?.GEMINI_API_KEY ?? '').trim();
  if (nodeKey && nodeKey !== 'MY_GEMINI_API_KEY') {
    return nodeKey;
  }

  return '';
}

export function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return trimmed;
}

export function parseGeminiResponseEnvelope(
  rawText: string,
  status: number,
  ok: boolean
): unknown {
  const trimmed = rawText.trim();

  if (!ok) {
    let detail = '';
    if (trimmed) {
      try {
        const errBody = JSON.parse(trimmed) as GeminiRestErrorBody;
        detail = errBody.error?.message?.trim() || '';
      } catch {
        detail = trimmed.slice(0, 200);
      }
    }
    const suffix = detail ? `: ${detail}` : ' (empty error response).';
    throw new Error(`Gemini API request failed (HTTP ${status})${suffix}`);
  }

  if (!trimmed) {
    throw new Error(`Gemini API returned an empty response (HTTP ${status}).`);
  }

  let envelope: GeminiRestSuccessBody;
  try {
    envelope = JSON.parse(trimmed) as GeminiRestSuccessBody;
  } catch {
    throw new Error(
      `Gemini API returned invalid JSON (HTTP ${status}): ${trimmed.slice(0, 160)}`
    );
  }

  if (envelope.error?.message) {
    throw new Error(`Gemini API error (HTTP ${status}): ${envelope.error.message}`);
  }

  const outputText = (envelope.candidates?.[0]?.content?.parts ?? [])
    .map((part) => (typeof part.text === 'string' ? part.text : ''))
    .join('')
    .trim();

  if (!outputText) {
    throw new Error(`Gemini API returned no analysis content (HTTP ${status}).`);
  }

  try {
    return JSON.parse(stripJsonFences(outputText));
  } catch {
    throw new Error(
      `Could not parse analysis result JSON (HTTP ${status}): ${outputText.slice(0, 160)}`
    );
  }
}

async function callGeminiJson(prompt: string, image: ImagePayload): Promise<unknown> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error('API Key missing in environment variables.');
  }

  const endpoint = `${GEMINI_REST_BASE}?key=${encodeURIComponent(apiKey)}`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: image.mimeType,
                  data: image.base64Data,
                },
              },
              {
                text: prompt,
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      }),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error';
    throw new Error(`Could not reach Gemini API: ${message}`);
  }

  const rawText = await response.text();
  return parseGeminiResponseEnvelope(rawText, response.status, response.ok);
}

function normalizeMetricLevel(value: unknown): MetricLevel {
  if (typeof value === 'string' && VALID_METRIC_LEVELS.has(value as MetricLevel)) {
    return value as MetricLevel;
  }
  return 'Low';
}

export function normalizeSkinAnalysisPayload(raw: unknown): SkinAnalysisResult {
  const parsed = (raw && typeof raw === 'object' ? raw : {}) as {
    isClearFace?: boolean;
    skinType?: string;
    observations?: unknown;
    visibleMetrics?: {
      oiliness?: unknown;
      dryness?: unknown;
      redness?: unknown;
      pores?: unknown;
    };
  };

  if (parsed.isClearFace === false) {
    throw new Error(
      'We could not clearly see facial skin in that photo. Please try a well-lit front-facing selfie.'
    );
  }

  const skinType: SkinType =
    parsed.skinType && VALID_SKIN_TYPES.has(parsed.skinType as SkinType)
      ? (parsed.skinType as SkinType)
      : 'Normal';

  const observations = Array.isArray(parsed.observations)
    ? parsed.observations
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .slice(0, 2)
    : [];

  const visibleMetrics: VisibleSkinMetrics = {
    oiliness: normalizeMetricLevel(parsed.visibleMetrics?.oiliness),
    dryness: normalizeMetricLevel(parsed.visibleMetrics?.dryness),
    redness: normalizeMetricLevel(parsed.visibleMetrics?.redness),
    pores: normalizeMetricLevel(parsed.visibleMetrics?.pores),
  };

  return {
    skinType,
    observations:
      observations.length >= 2
        ? observations
        : [
            'Skin surface texture appears relatively even under the current lighting.',
            'Re-scan in soft natural daylight for the most accurate oil and redness assessment.',
          ],
    visibleMetrics,
    source: 'selfie',
  };
}

function normalizeIngredientList(value: unknown, fallbackReason: string): IngredientNote[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (item): item is { name?: unknown; reason?: unknown } =>
        Boolean(item) && typeof item === 'object' && typeof (item as { name?: unknown }).name === 'string'
    )
    .map((item) => ({
      name: String(item.name).trim(),
      reason:
        typeof item.reason === 'string' && item.reason.trim().length > 0
          ? item.reason.trim()
          : fallbackReason,
    }))
    .filter((item) => item.name.length > 0)
    .slice(0, 6);
}

export function normalizeProductAnalysisPayload(
  raw: unknown,
  skinType: SkinType,
  productHint = ''
): ProductScanResult {
  const parsed = (raw && typeof raw === 'object' ? raw : {}) as {
    isReadableLabel?: boolean;
    productName?: unknown;
    matchScore?: unknown;
    goodIngredients?: unknown;
    flaggedIngredients?: unknown;
    summary?: unknown;
  };

  if (parsed.isReadableLabel === false) {
    throw new Error(
      'We could not read an ingredient list in that photo. Please hold the label flat in bright light and retake.'
    );
  }

  const matchScore = clampScore(Number(parsed.matchScore ?? 50));
  const verdict = getVerdictFromScore(matchScore);

  const rawName =
    typeof parsed.productName === 'string' && parsed.productName.trim().length > 0
      ? parsed.productName.trim()
      : productHint.trim() || 'Skincare Product';

  const summary =
    typeof parsed.summary === 'string' && parsed.summary.trim().length > 0
      ? parsed.summary.trim()
      : `Scored ${matchScore}% for ${skinType} skin based on the detected ingredients. Patch test before regular use.`;

  return {
    productName: rawName.slice(0, 80),
    matchScore,
    verdict,
    goodIngredients: normalizeIngredientList(parsed.goodIngredients, 'Supports healthy skin'),
    flaggedIngredients: normalizeIngredientList(
      parsed.flaggedIngredients,
      'May irritate your skin type'
    ),
    summary,
  };
}

export async function analyzeSkinWithGemini(image: ImagePayload): Promise<SkinAnalysisResult> {
  const prompt = [
    'You are a careful skincare cosmetology analyst evaluating visible facial skin characteristics from a photo.',
    'Assess visible oiliness, dryness, redness, and pores objectively without making medical diagnoses.',
    'Classify skinType into exactly one of: "Oily", "Dry", "Combination", "Sensitive", "Normal".',
    'Provide exactly 2 short, practical, encouraging observations (1 sentence each, max 18 words each) focused on visible traits.',
    'Rate visible oiliness, dryness, redness, and pores each as "Low", "Moderate", or "High".',
    'If the image does not clearly show skin or a face, set isClearFace to false.',
    'Return ONLY a valid JSON object matching this exact schema:',
    '{"isClearFace": boolean, "skinType": "Oily"|"Dry"|"Combination"|"Sensitive"|"Normal", "observations": [string, string], "visibleMetrics": {"oiliness": "Low"|"Moderate"|"High", "dryness": "Low"|"Moderate"|"High", "redness": "Low"|"Moderate"|"High", "pores": "Low"|"Moderate"|"High"}}',
  ].join('\n');

  const parsed = await callGeminiJson(prompt, image);
  return normalizeSkinAnalysisPayload(parsed);
}

export async function analyzeProductWithGemini(
  request: ProductAnalysisRequest
): Promise<ProductScanResult> {
  const safeSkinType: SkinType = VALID_SKIN_TYPES.has(request.skinType)
    ? request.skinType
    : 'Normal';
  const cleanHint = (request.productHint ?? '').trim().slice(0, 100);

  const prompt = [
    `You are a dermatological cosmetic chemist reviewing a skincare product's ingredient list photo for someone with ${safeSkinType} skin.`,
    'Read the product name (if visible, or infer the category cleanly, or use the user hint if provided) and parse the visible INCI ingredients.',
    'Score compatibility strictly from 0 to 100 for this exact skin type.',
    'Verdict rubric: 75-100 = "Great Match", 45-74 = "Use With Caution", 0-44 = "Avoid".',
    'List up to 6 key beneficial ("goodIngredients") and up to 6 concerning/irritating/comedogenic ("flaggedIngredients") ingredients relevant to this skin type, each with a concise plain-English reason (under 10 words).',
    'Provide a clear, helpful 2-sentence summary explaining why it fits or does not fit their skin type.',
    'If the image does not show readable skincare ingredients or a product label, set isReadableLabel to false.',
    cleanHint ? `User noted product name: "${cleanHint}".` : '',
    'Return ONLY a valid JSON object matching this exact schema:',
    '{"isReadableLabel": boolean, "productName": string, "matchScore": integer, "verdict": "Great Match"|"Use With Caution"|"Avoid", "goodIngredients": [{"name": string, "reason": string}], "flaggedIngredients": [{"name": string, "reason": string}], "summary": string}',
  ]
    .filter(Boolean)
    .join('\n');

  const parsed = await callGeminiJson(prompt, request);
  return normalizeProductAnalysisPayload(parsed, safeSkinType, cleanHint);
}
