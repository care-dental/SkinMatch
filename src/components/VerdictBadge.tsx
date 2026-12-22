import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { getVerdictStyle } from '../lib/skinLogic';
import type { ProductVerdict } from '../lib/types';

interface VerdictBadgeProps {
  verdict: ProductVerdict;
  score?: number;
  compact?: boolean;
}

export function VerdictBadge({ verdict, score, compact = false }: VerdictBadgeProps) {
  const style = getVerdictStyle(verdict);
  const Icon =
    verdict === 'Great Match'
      ? CheckCircle2
      : verdict === 'Use With Caution'
        ? AlertTriangle
        : ShieldAlert;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap shrink-0 ${style.bgSoftClass} ${style.borderSoftClass} ${style.textClass} ${
        compact ? 'px-2.5 py-0.5 text-[12px]' : 'px-3 py-1 text-[13px]'
      }`}
    >
      <Icon className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
      <span>{compact ? style.shortLabel : verdict}</span>
      {typeof score === 'number' && (
        <span className="font-mono tabular-nums font-semibold">· {Math.round(score)}%</span>
      )}
    </span>
  );
}
