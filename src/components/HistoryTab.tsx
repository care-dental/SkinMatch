import { useMemo, useState } from 'react';
import { ChevronRight, Search, Trash2, X } from 'lucide-react';
import { filterHistoryRecords, formatScanDate } from '../lib/skinLogic';
import type { ProductScanRecord, ProductVerdict } from '../lib/types';
import { ScoreRing } from './ScoreRing';
import { VerdictBadge } from './VerdictBadge';

interface HistoryTabProps {
  history: ProductScanRecord[];
  onSelectProduct: (record: ProductScanRecord) => void;
  onDeleteProduct: (id: string) => void;
  onStartScan: () => void;
}

const FILTER_OPTIONS: Array<{ value: 'all' | ProductVerdict; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'Great Match', label: 'Great Match' },
  { value: 'Use With Caution', label: 'Caution' },
  { value: 'Avoid', label: 'Avoid' },
];

export function HistoryTab({
  history,
  onSelectProduct,
  onDeleteProduct,
  onStartScan,
}: HistoryTabProps) {
  const [filter, setFilter] = useState<'all' | ProductVerdict>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(
    () => filterHistoryRecords(history, filter, query),
    [history, filter, query]
  );

  return (
    <div className="animate-view-enter space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-slate-900">
            Scan History
          </h1>
          <p className="mt-1 text-[14px] text-slate-600">
            {history.length === 0
              ? 'Products you scan will appear here automatically.'
              : `${history.length} saved ${history.length === 1 ? 'product scan' : 'product scans'} on this device.`}
          </p>
        </div>
      </div>

      {history.length > 0 && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search scanned products..."
              aria-label="Search scanned products"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-10 pr-9 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            className="grid grid-cols-4 sm:flex items-center gap-1 rounded-xl bg-slate-200/65 p-1"
            role="group"
            aria-label="Filter scan history by verdict"
          >
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setFilter(opt.value)}
                aria-pressed={filter === opt.value}
                className={`min-h-[38px] rounded-lg px-2 sm:px-3 text-[12px] font-semibold transition-all whitespace-nowrap shrink-0 text-center ${
                  filter === opt.value
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label === 'Great Match' ? (
                  <>
                    <span className="sm:hidden">Match</span>
                    <span className="hidden sm:inline">Great Match</span>
                  </>
                ) : (
                  opt.label
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {history.length === 0 ? (
        <div className="rounded-3xl bg-white border border-slate-200/80 px-6 py-12 text-center">
          <p className="text-[16px] font-semibold text-slate-900">Your history is empty</p>
          <p className="mt-1.5 text-[14px] text-slate-500 max-w-sm mx-auto">
            Snap a photo of any skincare ingredient list to check compatibility and build your personal product log.
          </p>
          <button
            type="button"
            onClick={onStartScan}
            className="mt-5 min-h-[46px] inline-flex items-center justify-center rounded-2xl bg-emerald-600 px-6 text-[14px] font-semibold text-white hover:bg-emerald-700 transition-colors"
          >
            Scan a Product
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200/80 px-6 py-10 text-center">
          <p className="text-[15px] font-semibold text-slate-900">No matching scans</p>
          <p className="mt-1 text-[13px] text-slate-500">
            Try clearing your search or switching the verdict filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setQuery('');
            }}
            className="mt-4 min-h-[42px] px-4 rounded-xl border border-slate-200 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl bg-white border border-slate-200/80 divide-y divide-slate-100">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-1 pr-2 sm:pr-3 hover:bg-slate-50/75 transition-colors"
            >
              <button
                type="button"
                onClick={() => onSelectProduct(item)}
                aria-label={`View details for ${item.productName}`}
                className="flex min-w-0 flex-1 min-h-[84px] items-center gap-3.5 sm:gap-4 px-4 sm:px-5 py-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500"
              >
                <ScoreRing score={item.matchScore} verdict={item.verdict} size={48} strokeWidth={5} />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-[15px] font-semibold text-slate-900 leading-snug line-clamp-2 sm:truncate">
                    {item.productName}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-slate-500">
                    <VerdictBadge verdict={item.verdict} compact />
                    <span>{item.skinTypeUsed} skin</span>
                    <span className="hidden sm:inline" aria-hidden="true">·</span>
                    <span className="hidden sm:inline">{formatScanDate(item.scannedAt)}</span>
                  </div>
                </div>
                <ChevronRight className="hidden sm:block h-4.5 w-4.5 shrink-0 text-slate-400" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteProduct(item.id)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                aria-label={`Delete ${item.productName}`}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
