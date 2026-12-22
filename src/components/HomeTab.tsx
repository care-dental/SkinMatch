import { useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  RefreshCw,
  ScanFace,
  ScanLine,
  Sparkles,
} from 'lucide-react';
import {
  DAILY_SKIN_TIPS,
  NORMAL_SKIN_PICKS,
  UNIVERSAL_BESTSELLERS,
  getInitialDailyTipIndex,
} from '../lib/recommendations';
import {
  SKIN_TYPE_DETAILS,
  formatShortDate,
  getRecentScans,
  getVerdictStyle,
} from '../lib/skinLogic';
import type { ProductScanRecord, SkinProfile } from '../lib/types';
import { ProductShelfCard } from './ProductShelfCard';
import { ScoreRing } from './ScoreRing';
import { VerdictBadge } from './VerdictBadge';

const HERO_IMAGE = '/src/assets/images/home_skincare_hero_1797920505262.jpg';

interface HomeTabProps {
  skinProfile: SkinProfile | null;
  history: ProductScanRecord[];
  onFindSkinType: () => void;
  onAnalyzeSkin: () => void;
  onCheckProduct: () => void;
  onSelectProduct: (record: ProductScanRecord) => void;
  onViewAllHistory: () => void;
}

export function HomeTab({
  skinProfile,
  history,
  onFindSkinType,
  onAnalyzeSkin,
  onCheckProduct,
  onSelectProduct,
  onViewAllHistory,
}: HomeTabProps) {
  const [tipIndex, setTipIndex] = useState<number>(() => getInitialDailyTipIndex());
  const currentTip = DAILY_SKIN_TIPS[tipIndex % DAILY_SKIN_TIPS.length];
  const recentScans = getRecentScans(history, 3);
  const profileDetails = skinProfile ? SKIN_TYPE_DETAILS[skinProfile.skinType] : null;

  return (
    <div className="animate-view-enter space-y-6">
      {/* Skin Profile Hero Split */}
      <section className="overflow-hidden rounded-3xl bg-white border border-slate-200/80 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-8">
            {skinProfile && profileDetails ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] font-medium text-slate-500">
                    Your Saved Skin Type
                    <span aria-hidden="true"> · </span>
                    <span>{skinProfile.source === 'selfie' ? 'Selfie scan' : 'Quiz result'}</span>
                  </span>
                  <button
                    type="button"
                    onClick={onFindSkinType}
                    className="min-h-[36px] text-[13px] font-semibold text-emerald-700 hover:text-emerald-800 transition-colors whitespace-nowrap"
                  >
                    Update
                  </button>
                </div>

                <div>
                  <h1 className="text-[34px] sm:text-[42px] font-bold tracking-tight text-slate-900 leading-[1.08]">
                    {skinProfile.skinType} Skin
                  </h1>
                  <p className="mt-2 text-[15px] text-slate-600 leading-relaxed max-w-md">
                    {profileDetails.tagline}.
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-1.5 text-[13px] text-slate-600">
                  <p>
                    <span className="font-semibold text-slate-800">Best focus: </span>
                    {profileDetails.focus}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-800">Watch for: </span>
                    {profileDetails.avoidTip}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col justify-center h-full space-y-5">
                <div>
                  <h1 className="text-[30px] sm:text-[38px] font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
                    Know what truly works for your skin
                  </h1>
                  <p className="mt-3 text-[15px] text-slate-600 leading-relaxed max-w-md">
                    Identify your skin type in under a minute, then scan any ingredient label to check if it is a safe match.
                  </p>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={onFindSkinType}
                    className="w-full sm:w-auto min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-7 text-[15px] font-semibold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                  >
                    Find My Skin Type
                    <ArrowRight className="h-4.5 w-4.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 relative h-36 sm:h-48 lg:h-auto lg:min-h-[260px] bg-slate-100">
            <img
              src={HERO_IMAGE}
              alt="Minimalist frosted glass serum bottle and white moisturizer jar beside fresh sage leaves"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover lg:absolute lg:inset-0"
            />
          </div>
        </div>
      </section>

      {/* Daily Skincare Tip Banner */}
      <section
        aria-label="Daily Skin Tip"
        className="flex items-start sm:items-center gap-3.5 rounded-2xl bg-gradient-to-r from-emerald-50/90 via-white to-teal-50/70 border border-emerald-200/70 px-4 sm:px-5 py-4"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 border border-emerald-100 shadow-xs">
          <Sparkles className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 text-[12px] font-semibold text-emerald-700">
            <span>Daily Skin Tip</span>
            <span aria-hidden="true" className="text-emerald-300">·</span>
            <span className="font-medium text-emerald-600">{currentTip.category}</span>
          </div>
          <p className="mt-0.5 text-[13.5px] sm:text-[14px] text-slate-700 leading-snug">
            {currentTip.text}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTipIndex((idx) => (idx + 1) % DAILY_SKIN_TIPS.length)}
          aria-label="Show next daily skin tip"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-emerald-700 hover:bg-emerald-100/70 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
        </button>
      </section>

      {/* Quick Actions */}
      <section aria-label="Quick actions" className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={onAnalyzeSkin}
          className="group flex min-h-[76px] items-center gap-4 rounded-2xl bg-white border border-slate-200/80 px-5 py-4 text-left shadow-[0_1px_4px_rgba(15,23,42,0.03)] hover:border-emerald-300 hover:bg-emerald-50/20 active:scale-[0.99] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100 transition-colors">
            <ScanFace className="h-6 w-6" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold text-slate-900">
              Analyze My Skin
            </span>
            <span className="block text-[13px] text-slate-500 truncate">
              AI selfie scan or 3-question quiz
            </span>
          </span>
          <ChevronRight
            className="h-5 w-5 shrink-0 text-slate-400 group-hover:text-emerald-600 transition-colors"
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={onCheckProduct}
          className="group flex min-h-[76px] items-center gap-4 rounded-2xl bg-white border border-slate-200/80 px-5 py-4 text-left shadow-[0_1px_4px_rgba(15,23,42,0.03)] hover:border-slate-300 hover:bg-slate-50/60 active:scale-[0.99] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 group-hover:bg-slate-200/80 transition-colors">
            <ScanLine className="h-6 w-6" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold text-slate-900">
              Check a Product
            </span>
            <span className="block text-[13px] text-slate-500 truncate">
              Snap an ingredient list photo
            </span>
          </span>
          <ChevronRight
            className="h-5 w-5 shrink-0 text-slate-400 group-hover:text-slate-700 transition-colors"
            aria-hidden="true"
          />
        </button>
      </section>

      {/* Section 1: Universal Bestsellers */}
      <section aria-labelledby="universal-bestsellers-heading" className="space-y-3.5">
        <div className="px-0.5">
          <h2
            id="universal-bestsellers-heading"
            className="text-[18px] font-semibold tracking-tight text-slate-900"
          >
            Universal Bestsellers
          </h2>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Suits almost every skin type · Dermatologist-loved daily staples
          </p>
        </div>

        <div className="-mx-4 px-4 flex gap-3.5 overflow-x-auto pb-2 snap-x snap-mandatory md:mx-0 md:px-0 md:pb-0 md:overflow-visible md:grid md:grid-cols-2 lg:grid-cols-4">
          {UNIVERSAL_BESTSELLERS.map((product) => (
            <ProductShelfCard
              key={product.id}
              product={product}
              className="w-[272px] shrink-0 snap-start md:w-auto"
            />
          ))}
        </div>
      </section>

      {/* Section 2: Top Picks for Normal & Balanced Skin */}
      <section aria-labelledby="normal-picks-heading" className="space-y-3.5">
        <div className="px-0.5">
          <h2
            id="normal-picks-heading"
            className="text-[18px] font-semibold tracking-tight text-slate-900"
          >
            Top Picks for Normal &amp; Balanced Skin
          </h2>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Everyday essentials to keep healthy, balanced skin glowing
          </p>
        </div>

        <div className="-mx-4 px-4 flex gap-3.5 overflow-x-auto pb-2 snap-x snap-mandatory md:mx-0 md:px-0 md:pb-0 md:overflow-visible md:grid md:grid-cols-3">
          {NORMAL_SKIN_PICKS.map((product) => (
            <ProductShelfCard
              key={product.id}
              product={product}
              className="w-[272px] shrink-0 snap-start md:w-auto"
            />
          ))}
        </div>
      </section>

      {/* Last 3 Scanned Products */}
      <section aria-labelledby="recent-scans-heading" className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="recent-scans-heading" className="text-[17px] font-semibold text-slate-900">
            Recent Product Scans
          </h2>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onViewAllHistory}
              className="min-h-[36px] text-[13px] font-semibold text-emerald-700 hover:text-emerald-800 transition-colors whitespace-nowrap"
            >
              View all ({history.length})
            </button>
          )}
        </div>

        {recentScans.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200/80 px-6 py-8 text-center">
            <p className="text-[15px] font-semibold text-slate-900">No products scanned yet</p>
            <p className="mt-1 text-[13px] text-slate-500 max-w-sm mx-auto">
              Upload or snap a skincare ingredient label to see your match score and save it here automatically.
            </p>
            <button
              type="button"
              onClick={onCheckProduct}
              className="mt-4 min-h-[44px] inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 text-[13px] font-semibold text-white hover:bg-slate-800 transition-colors"
            >
              Scan Your First Product
            </button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl bg-white border border-slate-200/80 divide-y divide-slate-100">
            {recentScans.map((item) => {
              const style = getVerdictStyle(item.verdict);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectProduct(item)}
                  aria-label={`View details for ${item.productName}`}
                  className="flex w-full min-h-[76px] items-center gap-3.5 sm:gap-4 px-4 sm:px-5 py-3.5 text-left hover:bg-slate-50/80 active:bg-slate-100/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500"
                >
                  <ScoreRing score={item.matchScore} verdict={item.verdict} size={48} strokeWidth={5} />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-[15px] font-semibold text-slate-900 leading-snug line-clamp-2 sm:truncate">
                      {item.productName}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-slate-500">
                      <span className={`font-semibold ${style.textClass}`}>{item.verdict}</span>
                      <span>{item.skinTypeUsed} skin</span>
                      <span className="hidden sm:inline" aria-hidden="true">·</span>
                      <span className="hidden sm:inline">{formatShortDate(item.scannedAt)}</span>
                    </div>
                  </div>
                  <div className="hidden sm:block shrink-0">
                    <VerdictBadge verdict={item.verdict} compact />
                  </div>
                  <ChevronRight className="h-4.5 w-4.5 shrink-0 text-slate-400" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Affiliate Disclosure Footer */}
      <footer className="pt-2 pb-1 text-center">
        <p className="text-[11.5px] text-slate-400">
          As an Amazon Associate, we earn from qualifying purchases.
        </p>
      </footer>
    </div>
  );
}
