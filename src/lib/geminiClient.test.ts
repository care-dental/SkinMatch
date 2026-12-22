import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GEMINI_MODEL,
  GEMINI_REST_BASE,
  getGeminiApiKey,
  normalizeProductAnalysisPayload,
  normalizeSkinAnalysisPayload,
  parseGeminiResponseEnvelope,
} from './geminiClient';
import {
  DEFAULT_JPEG_QUALITY,
  DEFAULT_MAX_DIMENSION,
  LIVE_CAPTURE_JPEG_QUALITY,
  LIVE_CAPTURE_MAX_DIMENSION,
  fitInsideBounds,
} from './imageUtils';

test('Gemini REST client targets gemini-3.5-flash-lite endpoint', () => {
  assert.equal(GEMINI_MODEL, 'gemini-3.5-flash-lite');
  assert.equal(
    GEMINI_REST_BASE,
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent'
  );
});

test('image compression defaults cap uploads at 768px and live frames at 640px with 0.75 JPEG quality', () => {
  assert.equal(DEFAULT_MAX_DIMENSION, 768);
  assert.equal(DEFAULT_JPEG_QUALITY, 0.75);
  assert.equal(LIVE_CAPTURE_MAX_DIMENSION, 640);
  assert.equal(LIVE_CAPTURE_JPEG_QUALITY, 0.75);
  assert.deepEqual(fitInsideBounds(4000, 3000, 768), { width: 768, height: 576 });
  assert.deepEqual(fitInsideBounds(3000, 4000, 768), { width: 576, height: 768 });
  assert.deepEqual(fitInsideBounds(500, 400, 768), { width: 500, height: 400 });
  assert.deepEqual(fitInsideBounds(1280, 960, 640), { width: 640, height: 480 });
  assert.deepEqual(fitInsideBounds(960, 1280, 640), { width: 480, height: 640 });
  assert.deepEqual(fitInsideBounds(640, 480, 640), { width: 640, height: 480 });
});

test('parseGeminiResponseEnvelope parses valid and fenced JSON responses', () => {
  const validEnvelope = JSON.stringify({
    candidates: [
      {
        content: {
          parts: [
            {
              text: '```json\n{"isClearFace":true,"skinType":"Oily","observations":["Visible shine across the T-zone.","Pores appear slightly enlarged near nose."],"visibleMetrics":{"oiliness":"High","dryness":"Low","redness":"Low","pores":"Moderate"}}\n```',
            },
          ],
        },
      },
    ],
  });

  const parsed = parseGeminiResponseEnvelope(validEnvelope, 200, true);
  const skin = normalizeSkinAnalysisPayload(parsed);
  assert.equal(skin.skinType, 'Oily');
  assert.equal(skin.observations.length, 2);
  assert.equal(skin.visibleMetrics?.oiliness, 'High');
  assert.equal(skin.source, 'selfie');
});

test('parseGeminiResponseEnvelope reports HTTP status and exact errors instead of failing silently', () => {
  assert.throws(
    () => parseGeminiResponseEnvelope('', 200, true),
    /empty response \(HTTP 200\)/i
  );

  assert.throws(
    () =>
      parseGeminiResponseEnvelope(
        JSON.stringify({ error: { message: 'Model not found' } }),
        404,
        false
      ),
    /HTTP 404.*Model not found/
  );

  assert.throws(
    () => parseGeminiResponseEnvelope('<html>502 Bad Gateway</html>', 502, false),
    /HTTP 502.*502 Bad Gateway/
  );

  assert.throws(
    () => parseGeminiResponseEnvelope('not json at all', 200, true),
    /invalid JSON \(HTTP 200\)/i
  );
});

test('normalizeProductAnalysisPayload validates readability and clamps scores', () => {
  assert.throws(
    () => normalizeProductAnalysisPayload({ isReadableLabel: false }, 'Normal'),
    /could not read an ingredient list/i
  );

  const normalized = normalizeProductAnalysisPayload(
    {
      isReadableLabel: true,
      productName: 'Barrier Serum',
      matchScore: 112,
      goodIngredients: [{ name: 'Glycerin', reason: 'Draws water into skin' }],
      flaggedIngredients: [{ name: 'Fragrance' }],
      summary: 'Hydrates well. Patch test if sensitive.',
    },
    'Dry'
  );

  assert.equal(normalized.matchScore, 100);
  assert.equal(normalized.verdict, 'Great Match');
  assert.equal(normalized.goodIngredients.length, 1);
  assert.equal(normalized.flaggedIngredients[0].reason, 'May irritate your skin type');
});

test('normalizeSkinAnalysisPayload rejects unclear face images', () => {
  assert.throws(
    () => normalizeSkinAnalysisPayload({ isClearFace: false }),
    /could not clearly see facial skin/i
  );
});

test('getGeminiApiKey ignores placeholder key values', () => {
  const original = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'MY_GEMINI_API_KEY';
  try {
    assert.equal(getGeminiApiKey(), '');
  } finally {
    if (original === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = original;
    }
  }
});
