export type SkinType = 'Oily' | 'Dry' | 'Combination' | 'Sensitive' | 'Normal';

export type TabId = 'home' | 'scan-skin' | 'scan-product' | 'history';

export type MetricLevel = 'Low' | 'Moderate' | 'High';

export type ProductVerdict = 'Great Match' | 'Use With Caution' | 'Avoid';

export interface VisibleSkinMetrics {
  oiliness: MetricLevel;
  dryness: MetricLevel;
  redness: MetricLevel;
  pores: MetricLevel;
}

export interface SkinAnalysisResult {
  skinType: SkinType;
  observations: [string, string] | string[];
  visibleMetrics?: VisibleSkinMetrics;
  source: 'selfie' | 'quiz';
}

export interface SkinProfile {
  skinType: SkinType;
  observations: string[];
  source: 'selfie' | 'quiz';
  updatedAt: string;
}

export interface IngredientNote {
  name: string;
  reason: string;
}

export interface ProductScanResult {
  productName: string;
  matchScore: number;
  verdict: ProductVerdict;
  goodIngredients: IngredientNote[];
  flaggedIngredients: IngredientNote[];
  summary: string;
}

export interface ProductScanRecord extends ProductScanResult {
  id: string;
  skinTypeUsed: SkinType;
  scannedAt: string;
  thumbnailDataUrl?: string;
}

export interface QuizOption {
  id: string;
  label: string;
  description: string;
  weights: Partial<Record<SkinType, number>>;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  helper: string;
  options: QuizOption[];
}
