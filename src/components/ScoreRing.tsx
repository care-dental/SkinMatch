import { clampScore, getVerdictFromScore, getVerdictStyle } from '../lib/skinLogic';
import type { ProductVerdict } from '../lib/types';

interface ScoreRingProps {
  score: number;
  verdict?: ProductVerdict;
  size?: number;
  strokeWidth?: number;
}

export function ScoreRing({
  score,
  verdict,
  size = 96,
  strokeWidth = 8,
}: ScoreRingProps) {
  const safeScore = clampScore(score);
  const resolvedVerdict = verdict ?? getVerdictFromScore(safeScore);
  const style = getVerdictStyle(resolvedVerdict);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (safeScore / 100) * circumference;

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Match score ${safeScore} percent, ${resolvedVerdict}`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={style.trackHex}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={style.hex}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset] duration-300 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span
          className={`font-mono font-semibold tabular-nums ${
            size >= 88 ? 'text-[22px]' : size >= 60 ? 'text-[15px]' : 'text-[12px]'
          } text-slate-900`}
        >
          {safeScore}%
        </span>
        {size >= 84 && (
          <span className="mt-1 text-[11px] font-medium text-slate-500">Match</span>
        )}
      </div>
    </div>
  );
}
