import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  ImagePlus,
  Info,
  ListChecks,
  Loader2,
  RotateCcw,
  ScanFace,
} from 'lucide-react';
import { analyzeSkinWithGemini } from '../lib/geminiClient';
import { compressImageToDataUrl } from '../lib/imageUtils';
import {
  SKIN_QUIZ_QUESTIONS,
  SKIN_TYPE_DETAILS,
  calculateQuizSkinType,
  parseImageDataUrl,
} from '../lib/skinLogic';
import type { MetricLevel, SkinAnalysisResult, SkinProfile } from '../lib/types';
import { LiveCameraViewfinder } from './LiveCameraViewfinder';

interface ScanSkinTabProps {
  currentProfile: SkinProfile | null;
  onSaveSkinProfile: (profile: SkinProfile) => void;
  onGoCheckProduct: () => void;
}

type Mode = 'selfie' | 'quiz';

const METRIC_LABELS: Array<{ key: 'oiliness' | 'dryness' | 'redness' | 'pores'; label: string }> = [
  { key: 'oiliness', label: 'Oiliness' },
  { key: 'dryness', label: 'Dryness' },
  { key: 'redness', label: 'Redness' },
  { key: 'pores', label: 'Pores' },
];

function metricWidthClass(level: MetricLevel): string {
  if (level === 'High') return 'w-full bg-amber-500';
  if (level === 'Moderate') return 'w-2/3 bg-slate-500';
  return 'w-1/3 bg-emerald-500';
}

function detectPreviewIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function ScanSkinTab({
  currentProfile,
  onSaveSkinProfile,
  onGoCheckProduct,
}: ScanSkinTabProps) {
  const [mode, setMode] = useState<Mode>('selfie');
  const [isInIframe, setIsInIframe] = useState(false);

  // Selfie scan state
  const [selfiePreview, setSelfiePreview] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraFallbackMessage, setCameraFallbackMessage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cameraBlockedNotice, setCameraBlockedNotice] = useState(false);

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});

  // Shared result state
  const [result, setResult] = useState<SkinAnalysisResult | null>(null);
  const [savedJustNow, setSavedJustNow] = useState(false);

  useEffect(() => {
    setIsInIframe(detectPreviewIframe());
  }, []);

  async function runSelfieAnalysis(imageDataUrl: string) {
    const parsed = parseImageDataUrl(imageDataUrl);
    if (!parsed) {
      setError('Invalid photo format. Please choose a JPEG, PNG, or WebP photo.');
      return;
    }

    setAnalyzing(true);
    setError(null);
    setSavedJustNow(false);

    try {
      const analysis = await analyzeSkinWithGemini(parsed);
      setResult(analysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze selfie. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleFileSelected(file: File, fromCamera: boolean) {
    setError(null);
    setCameraOpen(false);
    setCameraBlockedNotice(false);
    setResult(null);
    setSavedJustNow(false);

    try {
      const compressed = await compressImageToDataUrl(file, 768, 0.75);
      setSelfiePreview(compressed);
      await runSelfieAnalysis(compressed);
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
    setSavedJustNow(false);
    setSelfiePreview(dataUrl);
    void runSelfieAnalysis(dataUrl);
  }

  function handleLiveCameraFallback(reason: string) {
    setCameraOpen(false);
    setCameraFallbackMessage(reason);
  }

  function handleOpenLiveCamera() {
    setError(null);
    setResult(null);
    setSavedJustNow(false);
    setSelfiePreview(null);
    setCameraFallbackMessage(null);
    setCameraOpen(true);
  }

  function handleCameraLabelClick() {
    if (isInIframe) {
      setCameraBlockedNotice(true);
    }
  }

  function handleSelectQuizOption(questionId: string, optionId: string) {
    const nextAnswers = { ...quizAnswers, [questionId]: optionId };
    setQuizAnswers(nextAnswers);
    setSavedJustNow(false);

    if (quizIndex < SKIN_QUIZ_QUESTIONS.length - 1) {
      setQuizIndex((idx) => idx + 1);
    } else {
      const calculated = calculateQuizSkinType(nextAnswers);
      setResult({
        skinType: calculated.skinType,
        observations: calculated.observations,
        source: 'quiz',
      });
    }
  }

  function handleResetQuiz() {
    setQuizAnswers({});
    setQuizIndex(0);
    setResult(null);
    setSavedJustNow(false);
    setError(null);
  }

  function handleSwitchMode(nextMode: Mode) {
    setMode(nextMode);
    setCameraOpen(false);
    setResult(null);
    setError(null);
    setSavedJustNow(false);
  }

  function handleSaveResult() {
    if (!result) return;
    onSaveSkinProfile({
      skinType: result.skinType,
      observations: result.observations.slice(0, 2),
      source: result.source,
      updatedAt: new Date().toISOString(),
    });
    setSavedJustNow(true);
  }

  const currentQuestion = SKIN_QUIZ_QUESTIONS[quizIndex];

  return (
    <div className="animate-view-enter space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-slate-900">
            Find Your Skin Type
          </h1>
          <p className="mt-1 text-[14px] text-slate-600">
            {currentProfile
              ? `Currently saved as ${currentProfile.skinType}. Scan again anytime to update.`
              : 'Use an AI selfie scan or answer 3 quick questions about how your skin feels.'}
          </p>
        </div>

        {/* Mode Segmented Switch */}
        <div
          className="inline-grid grid-cols-2 rounded-xl bg-slate-200/70 p-1 shrink-0 w-full sm:w-auto"
          role="tablist"
          aria-label="Skin analysis method"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'selfie'}
            onClick={() => handleSwitchMode('selfie')}
            className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg px-4 text-[13px] font-semibold transition-all whitespace-nowrap ${
              mode === 'selfie'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ScanFace className="h-4 w-4" aria-hidden="true" />
            AI Selfie Scan
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'quiz'}
            onClick={() => handleSwitchMode('quiz')}
            className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg px-4 text-[13px] font-semibold transition-all whitespace-nowrap ${
              mode === 'quiz'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ListChecks className="h-4 w-4" aria-hidden="true" />
            3-Question Quiz
          </button>
        </div>
      </div>

      {/* Result Screen */}
      {result ? (
        <section className="animate-view-enter overflow-hidden rounded-3xl bg-white border border-slate-200/80 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="flex items-center gap-4">
              {result.source === 'selfie' && selfiePreview && (
                <img
                  src={selfiePreview}
                  alt="Analyzed face photo"
                  className="h-16 w-16 shrink-0 rounded-2xl object-cover border border-slate-200/80"
                />
              )}
              <div>
                <p className="text-[13px] font-medium text-emerald-700">
                  {result.source === 'selfie' ? 'AI Selfie Analysis Complete' : 'Quiz Result Ready'}
                </p>
                <h2 className="mt-0.5 text-[30px] sm:text-[34px] font-bold tracking-tight text-slate-900 leading-tight">
                  {result.skinType} Skin
                </h2>
                <p className="mt-0.5 text-[14px] text-slate-600">
                  {SKIN_TYPE_DETAILS[result.skinType].tagline}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setSavedJustNow(false);
                if (mode === 'quiz') handleResetQuiz();
                else setSelfiePreview(null);
              }}
              className="min-h-[44px] self-start inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Retake
            </button>
          </div>

          {/* 2 Short Observations */}
          <div className="space-y-3">
            <h3 className="text-[14px] font-semibold text-slate-900">Key Observations</h3>
            <ul className="space-y-2.5">
              {result.observations.slice(0, 2).map((obs, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 rounded-2xl bg-slate-50 px-4 py-3.5 text-[14px] text-slate-700 leading-relaxed"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-bold text-emerald-700 font-mono">
                    {idx + 1}
                  </span>
                  <span>{obs}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Visible Metrics for Selfie Scan */}
          {result.visibleMetrics && (
            <div className="space-y-3">
              <h3 className="text-[14px] font-semibold text-slate-900">Visible Characteristics</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {METRIC_LABELS.map(({ key, label }) => {
                  const level = result.visibleMetrics![key];
                  return (
                    <div
                      key={key}
                      className="rounded-2xl border border-slate-200/70 bg-white p-3.5 space-y-2"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[12px] font-medium text-slate-500">{label}</span>
                        <span className="text-[13px] font-semibold text-slate-900">{level}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className={`h-full rounded-full ${metricWidthClass(level)}`} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
            {savedJustNow ? (
              <>
                <div className="min-h-[50px] flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-50 border border-emerald-200 px-5 text-[14px] font-semibold text-emerald-800">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                  Saved as {result.skinType} Skin
                </div>
                <button
                  type="button"
                  onClick={onGoCheckProduct}
                  className="min-h-[50px] inline-flex items-center justify-center rounded-2xl bg-slate-900 px-6 text-[14px] font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  Check a Product
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleSaveResult}
                className="min-h-[52px] w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-7 text-[15px] font-semibold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98] transition-all"
              >
                <Check className="h-4.5 w-4.5" aria-hidden="true" />
                Save as My Skin Type
              </button>
            )}
          </div>
        </section>
      ) : mode === 'selfie' ? (
        /* Option A: AI Selfie Scan with native HTML file inputs */
        <section className="rounded-3xl bg-white border border-slate-200/80 p-5 sm:p-8">
          <input
            id="skin-camera-input"
            type="file"
            accept="image/*"
            capture="user"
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
            id="skin-gallery-input"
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

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-center">
            <div className="lg:col-span-6">
              {cameraOpen ? (
                <LiveCameraViewfinder
                  facingMode="user"
                  title="Live selfie camera preview"
                  onCapture={handleLiveCapture}
                  onClose={() => setCameraOpen(false)}
                  onFallback={handleLiveCameraFallback}
                />
              ) : selfiePreview ? (
                <div className="relative overflow-hidden rounded-2xl bg-slate-100 h-44 sm:h-56 lg:h-auto lg:aspect-[4/3] border border-slate-200/80">
                  <img
                    src={selfiePreview}
                    alt="Selected face photo preview for skin analysis"
                    className="h-full w-full object-cover"
                  />
                  {analyzing && (
                    <div
                      className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2.5 text-white"
                      aria-live="polite"
                    >
                      <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
                      <span className="text-[14px] font-semibold">Analyzing your skin...</span>
                    </div>
                  )}
                  {!analyzing && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelfiePreview(null);
                        setError(null);
                      }}
                      className="absolute right-3 top-3 min-h-[38px] rounded-full bg-white/92 backdrop-blur-sm px-3.5 text-[12px] font-semibold text-slate-800 shadow-sm hover:bg-white transition-colors"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 h-40 sm:h-52 lg:h-auto lg:aspect-[4/3] px-5 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white border border-slate-200/80 text-emerald-600 shadow-xs mb-2.5">
                    <ScanFace className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <p className="text-[14px] font-semibold text-slate-900">
                    Open live camera or pick a selfie
                  </p>
                  <p className="mt-0.5 text-[12px] text-slate-500 max-w-xs">
                    Stays inside the app to keep memory usage low.
                  </p>
                </div>
              )}
            </div>

            <div className="lg:col-span-6 space-y-4">
              <div className="space-y-1">
                <h2 className="text-[18px] sm:text-[20px] font-semibold text-slate-900">
                  Option A · AI Selfie Scan
                </h2>
                <p className="text-[13px] sm:text-[14px] text-slate-600 leading-relaxed">
                  Checks visible oiliness, dryness, redness, and pores for your skin type and two short observations.
                </p>
              </div>

              {(cameraFallbackMessage || cameraBlockedNotice || isInIframe) && (
                <div
                  role="note"
                  className="flex items-start gap-2.5 rounded-2xl bg-amber-50/85 border border-amber-200/80 p-3 text-[12px] text-amber-900 leading-relaxed"
                >
                  <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" aria-hidden="true" />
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
                    {selfiePreview && !analyzing && (
                      <button
                        type="button"
                        onClick={() => void runSelfieAnalysis(selfiePreview)}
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
                      htmlFor="skin-camera-input"
                      onClick={handleCameraLabelClick}
                      className={`min-h-[48px] w-full inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 text-[14px] font-semibold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98] transition-all focus-within:ring-2 focus-within:ring-emerald-500 whitespace-nowrap ${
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
                      className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 text-[14px] font-semibold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 whitespace-nowrap"
                    >
                      <Camera className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                      Open Live Camera
                    </button>
                  ))}

                <label
                  htmlFor="skin-gallery-input"
                  className={`min-h-[48px] w-full inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-white border border-slate-200 px-5 text-[14px] font-semibold text-slate-800 hover:bg-slate-50 active:scale-[0.98] transition-all focus-within:ring-2 focus-within:ring-emerald-500 whitespace-nowrap ${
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

                <ul className="hidden lg:block space-y-1 pt-1 text-[13px] text-slate-500">
                  <li>Face a window or bright, even room light</li>
                  <li>Avoid heavy filters or colored lamps</li>
                </ul>

                <button
                  type="button"
                  onClick={() => handleSwitchMode('quiz')}
                  className="min-h-[40px] text-[13px] font-medium text-slate-600 hover:text-slate-900 transition-colors"
                >
                  Prefer not to take a selfie? Take the 3-question quiz
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : (
        /* Option B: 3-Question Quiz */
        <section className="rounded-3xl bg-white border border-slate-200/80 p-5 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {quizIndex > 0 && (
                <button
                  type="button"
                  onClick={() => setQuizIndex((idx) => Math.max(0, idx - 1))}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
                  aria-label="Previous question"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
              <div>
                <p className="text-[12px] font-semibold text-emerald-700 font-mono tabular-nums">
                  Question {quizIndex + 1} of {SKIN_QUIZ_QUESTIONS.length}
                </p>
                <p className="text-[12px] text-slate-500">Option B · 3-Question Quiz</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5" aria-hidden="true">
              {SKIN_QUIZ_QUESTIONS.map((q, idx) => (
                <span
                  key={q.id}
                  className={`h-1.5 rounded-full transition-all ${
                    idx <= quizIndex ? 'w-7 bg-emerald-500' : 'w-4 bg-slate-200'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-[20px] sm:text-[23px] font-semibold tracking-tight text-slate-900 leading-snug">
              {currentQuestion.prompt}
            </h2>
            <p className="text-[14px] text-slate-500">{currentQuestion.helper}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQuestion.options.map((option) => {
              const selected = quizAnswers[currentQuestion.id] === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleSelectQuizOption(currentQuestion.id, option.id)}
                  className={`flex min-h-[68px] flex-col justify-center rounded-2xl border px-4 py-3.5 text-left transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    selected
                      ? 'border-emerald-500 bg-emerald-50/70'
                      : 'border-slate-200/80 bg-white hover:border-emerald-300 hover:bg-slate-50/60'
                  }`}
                >
                  <span className="text-[14px] font-semibold text-slate-900">{option.label}</span>
                  <span className="mt-0.5 text-[13px] text-slate-500">{option.description}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
