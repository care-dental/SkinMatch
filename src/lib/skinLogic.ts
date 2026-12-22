import type {
  ProductScanRecord,
  ProductVerdict,
  QuizQuestion,
  SkinType,
} from './types';

export const SKIN_TYPE_LIST: SkinType[] = [
  'Oily',
  'Dry',
  'Combination',
  'Sensitive',
  'Normal',
];

export const SKIN_TYPE_DETAILS: Record<
  SkinType,
  {
    tagline: string;
    focus: string;
    avoidTip: string;
  }
> = {
  Oily: {
    tagline: 'Balanced sebum control & lightweight hydration',
    focus: 'Look for niacinamide, salicylic acid, and oil-free gel hydrators.',
    avoidTip: 'Watch out for heavy mineral oils and pore-clogging waxes.',
  },
  Dry: {
    tagline: 'Rich barrier repair & lasting moisture lock',
    focus: 'Look for ceramides, glycerin, squalane, and hyaluronic acid.',
    avoidTip: 'Limit drying alcohols and overly harsh foaming sulfates.',
  },
  Combination: {
    tagline: 'Light T-zone clarity with nourishing cheek comfort',
    focus: 'Look for balanced humectants, panthenol, and gentle BHA.',
    avoidTip: 'Skip overly stripping cleansers and heavy occlusive creams.',
  },
  Sensitive: {
    tagline: 'Calm, fragrance-free formulas that protect the barrier',
    focus: 'Look for centella asiatica, colloidal oatmeal, and ceramides.',
    avoidTip: 'Steer clear of synthetic fragrance, essential oils, and strong acids.',
  },
  Normal: {
    tagline: 'Steady barrier support & daily preventive care',
    focus: 'Look for gentle antioxidants, peptides, and light moisturizers.',
    avoidTip: 'Avoid over-exfoliating when your skin already feels balanced.',
  },
};

export const SKIN_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'feel-after-wash',
    prompt: 'How does your face feel 30 minutes after washing with a gentle cleanser?',
    helper: 'Imagine applying nothing right after patting dry.',
    options: [
      {
        id: 'tight-flaky',
        label: 'Tight, dry, or flaky',
        description: 'Feels stretched and eager for moisturizer.',
        weights: { Dry: 3, Sensitive: 1 },
      },
      {
        id: 'shiny-all-over',
        label: 'Already slightly shiny',
        description: 'Light sheen shows across cheeks and forehead.',
        weights: { Oily: 3 },
      },
      {
        id: 'mixed-zones',
        label: 'Shiny T-zone, comfortable cheeks',
        description: 'Forehead or nose feels oilier than cheeks.',
        weights: { Combination: 3 },
      },
      {
        id: 'sting-red',
        label: 'Pink, itchy, or mildly stinging',
        description: 'Reacts quickly even to plain water or light wash.',
        weights: { Sensitive: 3, Dry: 1 },
      },
      {
        id: 'calm-balanced',
        label: 'Soft and comfortable',
        description: 'Neither tight nor greasy anywhere.',
        weights: { Normal: 3 },
      },
    ],
  },
  {
    id: 'midday-look',
    prompt: 'By mid-afternoon, what do you usually notice in the mirror?',
    helper: 'Think about a typical day indoors.',
    options: [
      {
        id: 'oily-everywhere',
        label: 'Noticeable shine all over',
        description: 'Forehead, nose, and cheeks catch the light.',
        weights: { Oily: 3 },
      },
      {
        id: 'tzone-shine',
        label: 'Shine mainly on nose & forehead',
        description: 'Cheeks still look matte or normal.',
        weights: { Combination: 3 },
      },
      {
        id: 'dull-dry-patches',
        label: 'Dullness or dry patches',
        description: 'Fine lines or texture stand out around cheeks.',
        weights: { Dry: 3 },
      },
      {
        id: 'flush-easily',
        label: 'Blotchiness or mild flushing',
        description: 'Redness flares from weather, heat, or stress.',
        weights: { Sensitive: 3 },
      },
      {
        id: 'fresh-even',
        label: 'Mostly even and comfortable',
        description: 'Little to no blotting or extra cream needed.',
        weights: { Normal: 3 },
      },
    ],
  },
  {
    id: 'product-reaction',
    prompt: 'How does your skin usually react to trying a new active skincare product?',
    helper: 'Such as a vitamin C serum, exfoliant, or scented cream.',
    options: [
      {
        id: 'stings-bumps',
        label: 'Stings, turns red, or feels irritated',
        description: 'Fragrance or acids frequently trigger redness.',
        weights: { Sensitive: 3 },
      },
      {
        id: 'congested-pores',
        label: 'Feels heavy or clogs pores easily',
        description: 'Rich creams leave a greasy film or breakouts.',
        weights: { Oily: 2, Combination: 1 },
      },
      {
        id: 'peels-dry',
        label: 'Feels extra dry or starts peeling',
        description: 'Needs richer cream right away to stay calm.',
        weights: { Dry: 2, Sensitive: 1 },
      },
      {
        id: 'oily-nose-dry-cheek',
        label: 'Balances one area but dries another',
        description: 'Hard to find one texture for the whole face.',
        weights: { Combination: 2 },
      },
      {
        id: 'tolerates-well',
        label: 'Handles most formulas smoothly',
        description: 'Rarely breaks out, flakes, or stings.',
        weights: { Normal: 2 },
      },
    ],
  },
];

const QUIZ_OBSERVATIONS: Record<SkinType, [string, string]> = {
  Oily: [
    'Your answers point to higher midday oil production and heavier sensitivity to rich creams.',
    'Lightweight gel hydrators and gentle salicylic or niacinamide formulas help keep pores clear.',
  ],
  Dry: [
    'Your skin tends to lose moisture quickly after cleansing and appreciates richer nourishment.',
    'Barrier-repair ingredients like ceramides, glycerin, and squalane help restore lasting softness.',
  ],
  Combination: [
    'Your T-zone behaves differently from your cheeks, calling for flexible, non-stripping care.',
    'Balanced hydrators keep oily zones fresh without leaving dry areas tight.',
  ],
  Sensitive: [
    'Your skin signals quick reactivity to harsh cleansers, fragrances, or active ingredients.',
    'Minimal, fragrance-free formulas with soothing centella or oat extracts keep redness calm.',
  ],
  Normal: [
    'Your skin appears comfortably balanced with steady hydration and good product tolerance.',
    'Focus on simple daily cleansing, light moisture, and antioxidant protection to maintain harmony.',
  ],
};

export function calculateQuizSkinType(answers: Record<string, string>): {
  skinType: SkinType;
  observations: [string, string];
  scores: Record<SkinType, number>;
} {
  const scores: Record<SkinType, number> = {
    Oily: 0,
    Dry: 0,
    Combination: 0,
    Sensitive: 0,
    Normal: 0,
  };

  for (const question of SKIN_QUIZ_QUESTIONS) {
    const selectedId = answers[question.id];
    const option = question.options.find((item) => item.id === selectedId);
    if (!option) continue;
    for (const [type, weight] of Object.entries(option.weights)) {
      if (type in scores && typeof weight === 'number') {
        scores[type as SkinType] += weight;
      }
    }
  }

  // Deterministic tie-break prioritizes Sensitive > Combination > Dry > Oily > Normal
  // so reactive skin gets gentler ingredient recommendations when tied.
  const priorityOrder: SkinType[] = ['Sensitive', 'Combination', 'Dry', 'Oily', 'Normal'];
  let winner: SkinType = 'Normal';
  let highest = -1;

  for (const type of priorityOrder) {
    if (scores[type] > highest) {
      highest = scores[type];
      winner = type;
    }
  }

  return {
    skinType: winner,
    observations: QUIZ_OBSERVATIONS[winner],
    scores,
  };
}

export function getVerdictFromScore(score: number): ProductVerdict {
  const clamped = clampScore(score);
  if (clamped >= 75) return 'Great Match';
  if (clamped >= 45) return 'Use With Caution';
  return 'Avoid';
}

export function clampScore(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.max(0, Math.min(100, Math.round(score)));
}

export interface VerdictStyle {
  hex: string;
  textClass: string;
  bgSoftClass: string;
  borderSoftClass: string;
  trackHex: string;
  shortLabel: string;
}

export function getVerdictStyle(verdict: ProductVerdict): VerdictStyle {
  switch (verdict) {
    case 'Great Match':
      return {
        hex: '#10B981',
        textClass: 'text-emerald-700',
        bgSoftClass: 'bg-emerald-50',
        borderSoftClass: 'border-emerald-200/80',
        trackHex: '#D1FAE5',
        shortLabel: 'Great Match',
      };
    case 'Use With Caution':
      return {
        hex: '#F59E0B',
        textClass: 'text-amber-700',
        bgSoftClass: 'bg-amber-50',
        borderSoftClass: 'border-amber-200/80',
        trackHex: '#FEF3C7',
        shortLabel: 'Caution',
      };
    case 'Avoid':
      return {
        hex: '#EF4444',
        textClass: 'text-red-700',
        bgSoftClass: 'bg-red-50',
        borderSoftClass: 'border-red-200/80',
        trackHex: '#FEE2E2',
        shortLabel: 'Avoid',
      };
  }
}

export function parseImageDataUrl(
  dataUrl: string
): { mimeType: string; base64Data: string } | null {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
    return null;
  }
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return null;
  const header = dataUrl.slice(5, commaIdx);
  const semiIdx = header.indexOf(';');
  const mimeType = (semiIdx === -1 ? header : header.slice(0, semiIdx)).trim().toLowerCase();
  const base64Data = dataUrl.slice(commaIdx + 1).trim();
  if (!mimeType.startsWith('image/') || !base64Data) {
    return null;
  }
  return {
    mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
    base64Data,
  };
}

export function formatScanDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function filterHistoryRecords(
  records: ProductScanRecord[],
  verdictFilter: 'all' | ProductVerdict,
  query: string
): ProductScanRecord[] {
  const normalizedQuery = query.trim().toLowerCase();
  return records.filter((item) => {
    if (verdictFilter !== 'all' && item.verdict !== verdictFilter) {
      return false;
    }
    if (!normalizedQuery) return true;
    const inName = item.productName.toLowerCase().includes(normalizedQuery);
    const inSkinType = item.skinTypeUsed.toLowerCase().includes(normalizedQuery);
    const inSummary = item.summary.toLowerCase().includes(normalizedQuery);
    return inName || inSkinType || inSummary;
  });
}

export function getRecentScans(records: ProductScanRecord[], limit = 3): ProductScanRecord[] {
  return [...records]
    .sort((a, b) => new Date(b.scannedAt).getTime() - new Date(a.scannedAt).getTime())
    .slice(0, Math.max(0, limit));
}

export function createScanId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `scan_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
