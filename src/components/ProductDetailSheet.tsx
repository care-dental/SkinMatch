import { useEffect, useState } from 'react';
import { Check, Trash2, TriangleAlert, X } from 'lucide-react';
import { formatScanDate } from '../lib/skinLogic';
import type { ProductScanRecord } from '../lib/types';
import { ScoreRing } from './ScoreRing';
import { VerdictBadge } from './VerdictBadge';

interface ProductDetailSheetProps {
  record: ProductScanRecord | null;
  onClose: () => void;
  onDelete: (id: string) => void;
}

export function ProductDetailSheet({
  record,
  onClose,
  onDelete,
}: ProductDetailSheetProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    setConfirmingDelete(false);
  }, [record?.id]);

  useEffect(() => {
    if (!record) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [record, onClose]);

  if (!record) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${record.productName} scan details`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-sheet-up flex max-h-[88dvh] w-full max-w-xl flex-col rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl overflow-hidden">
        <div className="sm:hidden pt-3 pb-1 flex justify-center" aria-hidden="true">
          <div className="h-1.5 w-10 rounded-full bg-slate-200" />
        </div>

        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-100">
          <div className="min-w-0">
            <h2 className="text-[18px] font-semibold tracking-tight text-slate-900 leading-snug">
              {record.productName}
            </h2>
            <p className="mt-0.5 text-[12px] text-slate-500">
              <span>{record.skinTypeUsed} skin</span>
              <span aria-hidden="true"> · </span>
              <span>{formatScanDate(record.scannedAt)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            aria-label="Close product details"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          <div className="flex items-center gap-5">
            <ScoreRing score={record.matchScore} verdict={record.verdict} size={92} strokeWidth={8} />
            <div className="min-w-0 flex-1 space-y-2">
              <VerdictBadge verdict={record.verdict} />
              <p className="text-[14px] leading-relaxed text-slate-700">{record.summary}</p>
            </div>
          </div>

          {record.thumbnailDataUrl && (
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50">
              <img
                src={record.thumbnailDataUrl}
                alt={`Scanned label of ${record.productName}`}
                className="max-h-52 w-full object-contain bg-slate-50"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <section className="rounded-2xl bg-emerald-50/50 border border-emerald-200/60 p-4">
              <h3 className="flex items-center gap-1.5 text-[13px] font-semibold text-emerald-800 mb-3">
                <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Good Ingredients ({record.goodIngredients.length})
              </h3>
              {record.goodIngredients.length === 0 ? (
                <p className="text-[13px] text-slate-500">No standout beneficial ingredients flagged.</p>
              ) : (
                <ul className="space-y-2.5">
                  {record.goodIngredients.map((item, idx) => (
                    <li key={`${item.name}-${idx}`} className="text-[13px]">
                      <div className="font-semibold text-slate-900">{item.name}</div>
                      <div className="text-slate-600 leading-snug">{item.reason}</div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl bg-red-50/40 border border-red-200/60 p-4">
              <h3 className="flex items-center gap-1.5 text-[13px] font-semibold text-red-800 mb-3">
                <TriangleAlert className="h-4 w-4 text-red-500" aria-hidden="true" />
                Flagged Ingredients ({record.flaggedIngredients.length})
              </h3>
              {record.flaggedIngredients.length === 0 ? (
                <p className="text-[13px] text-slate-500">No irritating ingredients flagged for your skin.</p>
              ) : (
                <ul className="space-y-2.5">
                  {record.flaggedIngredients.map((item, idx) => (
                    <li key={`${item.name}-${idx}`} className="text-[13px]">
                      <div className="font-semibold text-slate-900">{item.name}</div>
                      <div className="text-slate-600 leading-snug">{item.reason}</div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-white px-5 py-3.5 pb-safe">
          {confirmingDelete ? (
            <div className="flex w-full items-center justify-between gap-3">
              <span className="text-[13px] font-medium text-red-700">Delete this scan?</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  className="min-h-[44px] px-4 rounded-xl text-[13px] font-medium text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDelete(record.id);
                    onClose();
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-red-600 text-[13px] font-semibold text-white hover:bg-red-700 transition-colors"
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-xl text-[13px] font-semibold text-red-600 hover:bg-red-50 transition-colors whitespace-nowrap"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete Scan
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-6 rounded-xl bg-slate-900 text-[13px] font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Done
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
