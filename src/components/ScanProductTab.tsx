import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  ImagePlus,
  Info,
  Loader2,
  RotateCcw,
  TriangleAlert,
} from 'lucide-react';
import { analyzeProductWithGemini } from '../lib/geminiClient';
import { compressImageToDataUrl, createThumbnailDataUrl } from '../lib/imageUtils';
import {
  SKIN_TYPE_LIST,
  createScanId,
  parseImageDataUrl,
} from '../lib/skinLogic';
import type { ProductScanRecord, SkinProfile, SkinType } from '../lib/types';
import { LiveCameraViewfinder } from './LiveCameraViewfinder';
import { ScoreRing } from './ScoreRing';
import { VerdictBadge } from './VerdictBadge';

const GUIDE_IMAGE = '/src/assets/images/ingredient_guide_card_1797920507111.jpg';

interface ScanProductTabProps {
  skinProfile: SkinProfile | null;
  onScanSaved: (record: ProductScanRecord) => void;
  onOpenSkinTab: () => void;
  onOpenHistoryTab: () => void;
}

function detectPreviewIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function ScanProductTab({
  skinProfile,
  onScanSaved,
  onOpenSkinTab,
  onOpenHistoryTab,
}: ScanProductTabProps) {
  const [fallbackSkinType, setFallbackSkinType] = useState<SkinType>('Normal');
  const activeSkinType: SkinType = skinProfile?.skinType ?? fallbackSkinType;
  const [isInIframe, setIsInIframe] = useState(false);

  const [labelPreview, setLabelPreview] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraFallbackMessage, setCameraFallbackMessage] = useState<string | null>(null);
  const [productHint, setProductHint] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cameraBlockedNotice, setCameraBlockedNotice] = useState(false);
  const [result, setResult] = useState<ProductScanRecord | null>(null);

  useEffect(() => {
    setIsInIframe(detectPreviewIframe());
  }, []);

  async function runProductAnalysis(imageDataUrl: string) {
    const parsed = parseImageDataUrl(imageDataUrl);
    if (!parsed) {
      setError('Invalid photo format. Please upload a JPEG, PNG, or WebP photo.');
      return;
    }

    setAnalyzing(true);
    setError(null);

    try {
      const analysis = await analyzeProductWithGemini({
        base64Data: parsed.base64Data,
        mimeType: parsed.mimeType,
        skinType: activeSkinType,
        productHint: productHint.trim(),
      });

      let thumbnailDataUrl: string | undefined;
      try {
        thumbnailDataUrl = await createThumbnailDataUrl(imageDataUrl);
      } catch {
        thumbnailDataUrl = undefined;
      }

      const record: ProductScanRecord = {
        id: createScanId(),
        ...analysis,
        skinTypeUsed: activeSkinType,
        scannedAt: new Date().toISOString(),
        thumbnailDataUrl,
      };

      setResult(record);
      onScanSaved(record);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze ingredient list.');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleFileSelected(file: File, fromCamera: boolean) {
    setError(null);
    setCameraOpen(false);
    setCameraBlockedNotice(false);
    setResult(null);

    try {
      const compressed = await compressImageToDataUrl(file, 768, 0.75);
      setLabelPreview(compressed);
      await runProductAnalysis(compressed);
    } catch (err) {
      if (fromCamera && isInIframe) {
        setCameraBlockedNotice(true);
      }
      setError(err instanceof Error ? err.message : 'Could not load that image.');
    }
  }

  function handleLiveCapture(dataUrl: string) {
    setCameraOpen(false);
    setCameraFallbackMessage(null);
    setCameraBlockedNotice(false);
    setError(null);
    setResult(null);
    setLabelPreview(dataUrl);
    void runProductAnalysis(dataUrl);
  }

  function handleLiveCameraFallback(reason: string) {
    setCameraOpen(false);
    setCameraFallbackMessage(reason);
  }

  function handleOpenLiveCamera() {
    setError(null);
    setResult(null);
    setLabelPreview(null);
    setCameraFallbackMessage(null);
    setCameraOpen(true);
  }

  function handleCameraLabelClick() {
    if (isInIframe) {
      setCameraBlockedNotice(true);
    }
  }

  function handleReset() {
    setCameraOpen(false);
    setLabelPreview(null);
    setProductHint('');
    setResult(null);
    setError(null);
  }

  return (
    <div className="animate-view-enter space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-slate-900">
            Scan Product Label
          </h1>
          <p className="mt-1 text-[14px] text-slate-600">
            Check an ingredient list photo against{' '}
            <span className="font-semibold text-slate-900">{activeSkinType}</span> skin.
          </p>
        </div>

        {skinProfile ? (
          <button
            type="button"
            onClick={onOpenSkinTab}
            className="min-h-[38px] self-start sm:self-auto text-[13px] font-semibold text-emerald-700 hover:text-emerald-800 transition-colors whitespace-nowrap"
          >
            Change skin type
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <label htmlFor="fallback-skin-type" className="text-[13px] text-slate-600 whitespace-nowrap">
              Checking for:
            </label>
            <select
              id="fallback-skin-type"
              value={fallbackSkinType}
              onChange={(e) => setFallbackSkinType(e.target.value as SkinType)}
              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-[13px] font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {SKIN_TYPE_LIST.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {!skinProfile && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-amber-50/80 border border-amber-200/80 px-4 py-3 text-[13px] text-amber-900">
          <span>
            You have not saved a skin type yet. Pick one above for a quick check or find yours first.
          </span>
          <button
            type="button"
            onClick={onOpenSkinTab}
            className="min-h-[36px] self-start sm:self-auto font-semibold text-amber-900 underline underline-offset-2 whitespace-nowrap"
          >
            Find My Skin Type
          </button>
        </div>
      )}

      {result ? (
        <section className="animate-view-enter rounded-3xl bg-white border border-slate-200/80 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 pb-6 border-b border-slate-100">
            <ScoreRing score={result.matchScore} verdict={result.verdict} size={108} strokeWidth={9} />
            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <VerdictBadge verdict={result.verdict} />
                <span className="inline-flex items-center gap-1 text-[12px] font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Saved to History
                </span>
              </div>
              <h2 className="text-[24px] font-bold tracking-tight text-slate-900 leading-snug">
                {result.productName}
              </h2>
              <p className="text-[14px] text-slate-700 leading-relaxed">{result.summary}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-emerald-50/50 border border-emerald-200/60 p-5">
              <h3 className="flex items-center gap-1.5 text-[14px] font-semibold text-emerald-800 mb-3">
                <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Good Ingredients ({result.goodIngredients.length})
              </h3>
              {result.goodIngredients.length === 0 ? (
                <p className="text-[13px] text-slate-500">
                  No standout beneficial matches detected on this label.
                </p>
              ) : (
                <ul className="space-y-3">
                  {result.goodIngredients.map((item, idx) => (
                    <li key={`${item.name}-${idx}`} className="text-[13px]">
                      <div className="font-semibold text-slate-900">{item.name}</div>
                      <div className="text-slate-600">{item.reason}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl bg-red-50/40 border border-red-200/60 p-5">
              <h3 className="flex items-center gap-1.5 text-[14px] font-semibold text-red-800 mb-3">
                <TriangleAlert className="h-4 w-4 text-red-500" aria-hidden="true" />
                Flagged Ingredients ({result.flaggedIngredients.length})
              </h3>
              {result.flaggedIngredients.length === 0 ? (
                <p className="text-[13px] text-slate-500">
                  No concerning ingredients flagged for {result.skinTypeUsed} skin.
                </p>
              ) : (
                <ul className="space-y-3">
                  {result.flaggedIngredients.map((item, idx) => (
                    <li key={`${item.name}-${idx}`} className="text-[13px]">
                      <div className="font-semibold text-slate-900">{item.name}</div>
                      <div className="text-slate-600">{item.reason}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 text-[14px] font-semibold text-white hover:bg-emerald-700 active:scale-[0.98] transition-all"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Scan Another Product
            </button>
            <button
              type="button"
              onClick={onOpenHistoryTab}
              className="min-h-[48px] inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 text-[14px] font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
            >
              View in History
            </button>
          </div>
        </section>
      ) : (
        <section className="rounded-3xl bg-white border border-slate-200/80 p-5 sm:p-8">
          <input
            id="product-camera-input"
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void handleFileSelected(file, true);
              }
              e.target.value = '';
            }}
          />
          <input
            id="product-gallery-input"
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void handleFileSelected(file, false);
              }
              e.target.value = '';
            }}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-center">
            <div className="lg:col-span-6">
              {cameraOpen ? (
                <LiveCameraViewfinder
                  facingMode="environment"
                  title="Live product ingredient camera preview"
                  onCapture={handleLiveCapture}
                  onClose={() => setCameraOpen(false)}
                  onFallback={handleLiveCameraFallback}
                />
              ) : labelPreview ? (
                <div className="relative overflow-hidden rounded-2xl bg-slate-100 h-44 sm:h-52 lg:h-auto lg:aspect-[4/3] border border-slate-200/80">
                  <img
                    src={labelPreview}
                    alt="Uploaded skincare product ingredient label preview"
                    className="h-full w-full object-contain bg-slate-50"
                  />
                  {analyzing && (
                    <div
                      className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2.5 text-white"
                      aria-live="polite"
                    >
                      <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
                      <span className="text-[14px] font-semibold">Checking ingredients...</span>
                    </div>
                  )}
                  {!analyzing && (
                    <button
                      type="button"
                      onClick={() => {
                        setLabelPreview(null);
                        setError(null);
                      }}
                      className="absolute right-3 top-3 min-h-[38px] rounded-full bg-white/92 backdrop-blur-sm px-3.5 text-[12px] font-semibold text-slate-800 shadow-sm hover:bg-white transition-colors"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>
              ) : (
                <div className="relative overflow-hidden rounded-2xl h-36 sm:h-48 lg:h-auto lg:aspect-[4/3] bg-slate-100 border border-slate-200/70">
                  <img
                    src={GUIDE_IMAGE}
                    alt="Skincare bottle and clear serum dropper arranged cleanly on pale stone"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-900/75 via-slate-900/35 to-transparent flex flex-col justify-end p-4 text-white">
                    <p className="text-[14px] font-semibold">Scan the ingredient list</p>
                    <p className="text-[12px] text-white/90">
                      Stays inside the app to keep memory usage low
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-6 space-y-3.5">
              <div>
                <label
                  htmlFor="product-name-hint"
                  className="block text-[13px] font-semibold text-slate-800 mb-1.5"
                >
                  Product Name <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="product-name-hint"
                  type="text"
                  value={productHint}
                  onChange={(e) => setProductHint(e.target.value)}
                  placeholder="e.g., Daily Gentle Cleanser"
                  maxLength={100}
                  disabled={analyzing}
                  className="w-full min-h-[46px] rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-[14px] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-60"
                />
              </div>

              {(cameraFallbackMessage || cameraBlockedNotice || isInIframe) && (
                <div
                  role="note"
                  className="flex items-start gap-2.5 rounded-2xl bg-amber-50/85 border border-amber-200/80 p-3.5 text-[13px] text-amber-900 leading-relaxed"
                >
                  <Info className="h-4.5 w-4.5 shrink-0 mt-0.5 text-amber-600" aria-hidden="true" />
                  <span>
                    {cameraFallbackMessage ? (
                      cameraFallbackMessage
                    ) : (
                      <>
                        If live camera access is blocked inside this preview frame, open SkinMatch AI in a full browser tab or tap{' '}
                        <strong className="font-semibold">Select from Gallery</strong> below.
                      </>
                    )}
                  </span>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl bg-red-50 border border-red-200/80 p-3.5 text-[13px] text-red-700"
                >
                  <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5 text-red-500" aria-hidden="true" />
                  <div className="space-y-2 flex-1">
                    <p>{error}</p>
                    {labelPreview && !analyzing && (
                      <button
                        type="button"
                        onClick={() => void runProductAnalysis(labelPreview)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-red-600 px-3 text-[12px] font-semibold text-white hover:bg-red-700 transition-colors"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Retry Analysis
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2.5">
                {!cameraOpen &&
                  (cameraFallbackMessage ? (
                    <label
                      htmlFor="product-camera-input"
                      onClick={handleCameraLabelClick}
                      className={`min-h-[50px] w-full inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 text-[14px] font-semibold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98] transition-all focus-within:ring-2 focus-within:ring-emerald-500 whitespace-nowrap ${
                        analyzing ? 'pointer-events-none opacity-60' : ''
                      }`}
                    >
                      <Camera className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                      Use Device Camera
                    </label>
                  ) : (
                    <button
                      type="button"
                      onClick={handleOpenLiveCamera}
                      disabled={analyzing}
                      className="min-h-[50px] w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 text-[14px] font-semibold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 whitespace-nowrap"
                    >
                      <Camera className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                      Open Live Camera
                    </button>
                  ))}

                <label
                  htmlFor="product-gallery-input"
                  className={`min-h-[50px] w-full inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-white border border-slate-200 px-5 text-[14px] font-semibold text-slate-800 hover:bg-slate-50 active:scale-[0.98] transition-all focus-within:ring-2 focus-within:ring-emerald-500 whitespace-nowrap ${
                    analyzing ? 'pointer-events-none opacity-60' : ''
                  }`}
                >
                  <ImagePlus className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                  Select from Gallery
                </label>

                {cameraFallbackMessage && !cameraOpen && (
                  <button
                    type="button"
                    onClick={handleOpenLiveCamera}
                    className="min-h-[36px] text-[12.5px] font-medium text-emerald-700 hover:text-emerald-800 transition-colors"
                  >
                    Try live camera again
                  </button>
                )}
              </div>

              <p className="text-[12px] text-slate-500 leading-relaxed">
                Every completed scan is automatically saved to your History tab in this browser.
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
