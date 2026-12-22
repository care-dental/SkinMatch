import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateQuizSkinType,
  clampScore,
  filterHistoryRecords,
  getRecentScans,
  getVerdictFromScore,
  parseImageDataUrl,
} from './skinLogic';
import type { ProductScanRecord } from './types';

test('calculateQuizSkinType classifies all 5 skin types accurately', () => {
  const oily = calculateQuizSkinType({
    'feel-after-wash': 'shiny-all-over',
    'midday-look': 'oily-everywhere',
    'product-reaction': 'congested-pores',
  });
  assert.equal(oily.skinType, 'Oily');
  assert.equal(oily.observations.length, 2);

  const dry = calculateQuizSkinType({
    'feel-after-wash': 'tight-flaky',
    'midday-look': 'dull-dry-patches',
    'product-reaction': 'peels-dry',
  });
  assert.equal(dry.skinType, 'Dry');

  const combination = calculateQuizSkinType({
    'feel-after-wash': 'mixed-zones',
    'midday-look': 'tzone-shine',
    'product-reaction': 'oily-nose-dry-cheek',
  });
  assert.equal(combination.skinType, 'Combination');

  const sensitive = calculateQuizSkinType({
    'feel-after-wash': 'sting-red',
    'midday-look': 'flush-easily',
    'product-reaction': 'stings-bumps',
  });
  assert.equal(sensitive.skinType, 'Sensitive');

  const normal = calculateQuizSkinType({
    'feel-after-wash': 'calm-balanced',
    'midday-look': 'fresh-even',
    'product-reaction': 'tolerates-well',
  });
  assert.equal(normal.skinType, 'Normal');
});

test('calculateQuizSkinType resolves ties gently toward Sensitive first', () => {
  const tied = calculateQuizSkinType({
    'feel-after-wash': 'sting-red',
    'midday-look': 'oily-everywhere',
  });
  assert.equal(tied.skinType, 'Sensitive');
});

test('getVerdictFromScore and clampScore follow score thresholds', () => {
  assert.equal(getVerdictFromScore(100), 'Great Match');
  assert.equal(getVerdictFromScore(75), 'Great Match');
  assert.equal(getVerdictFromScore(74), 'Use With Caution');
  assert.equal(getVerdictFromScore(45), 'Use With Caution');
  assert.equal(getVerdictFromScore(44), 'Avoid');
  assert.equal(getVerdictFromScore(0), 'Avoid');
  assert.equal(clampScore(135), 100);
  assert.equal(clampScore(-10), 0);
  assert.equal(clampScore(Number.NaN), 0);
});

test('parseImageDataUrl parses valid base64 data URLs and rejects invalid input', () => {
  const parsed = parseImageDataUrl('data:image/jpg;base64,YWJjMTIz');
  assert.deepEqual(parsed, { mimeType: 'image/jpeg', base64Data: 'YWJjMTIz' });

  const png = parseImageDataUrl('data:image/png;base64,ZGVmNDU2');
  assert.deepEqual(png, { mimeType: 'image/png', base64Data: 'ZGVmNDU2' });

  assert.equal(parseImageDataUrl('not-a-data-url'), null);
  assert.equal(parseImageDataUrl('data:text/plain;base64,abc'), null);
});

test('filterHistoryRecords and getRecentScans return expected subsets', () => {
  const sample: ProductScanRecord[] = [
    {
      id: '1',
      productName: 'Gentle Ceramide Cleanser',
      matchScore: 92,
      verdict: 'Great Match',
      goodIngredients: [],
      flaggedIngredients: [],
      summary: 'Barrier friendly cleanser.',
      skinTypeUsed: 'Sensitive',
      scannedAt: '2026-12-20T10:00:00Z',
    },
    {
      id: '2',
      productName: 'Strong Citrus Toner',
      matchScore: 34,
      verdict: 'Avoid',
      goodIngredients: [],
      flaggedIngredients: [],
      summary: 'Contains strong fragrance.',
      skinTypeUsed: 'Sensitive',
      scannedAt: '2026-12-21T12:00:00Z',
    },
    {
      id: '3',
      productName: 'Light Niacinamide Gel',
      matchScore: 68,
      verdict: 'Use With Caution',
      goodIngredients: [],
      flaggedIngredients: [],
      summary: 'Patch test advised.',
      skinTypeUsed: 'Combination',
      scannedAt: '2026-12-21T08:00:00Z',
    },
    {
      id: '4',
      productName: 'Squalane Barrier Cream',
      matchScore: 88,
      verdict: 'Great Match',
      goodIngredients: [],
      flaggedIngredients: [],
      summary: 'Deeply calming cream.',
      skinTypeUsed: 'Dry',
      scannedAt: '2026-12-21T15:00:00Z',
    },
  ];

  const recent = getRecentScans(sample, 3);
  assert.deepEqual(
    recent.map((r) => r.id),
    ['4', '2', '3']
  );

  const cautions = filterHistoryRecords(sample, 'Use With Caution', '');
  assert.deepEqual(
    cautions.map((r) => r.id),
    ['3']
  );

  const search = filterHistoryRecords(sample, 'all', 'ceramide');
  assert.deepEqual(
    search.map((r) => r.id),
    ['1']
  );
});
