import {
  ArrowUpRight,
  Citrus,
  Droplets,
  FlaskConical,
  Heart,
  Leaf,
  Sun,
  Waves,
} from 'lucide-react';
import type { RecommendedProduct, ShelfIconKey } from '../lib/recommendations';

const ICON_MAP: Record<ShelfIconKey, typeof Sun> = {
  sun: Sun,
  droplets: Droplets,
  waves: Waves,
  heart: Heart,
  leaf: Leaf,
  citrus: Citrus,
  flask: FlaskConical,
};

interface ProductShelfCardProps {
  product: RecommendedProduct;
  className?: string;
}

export function ProductShelfCard({ product, className = '' }: ProductShelfCardProps) {
  const Icon = ICON_MAP[product.iconKey];

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_6px_-2px_rgba(15,23,42,0.05)] transition-all hover:border-emerald-200/90 hover:shadow-[0_6px_18px_-8px_rgba(15,23,42,0.1)] ${className}`}
    >
      <div
        className={`relative flex h-20 items-center justify-center bg-gradient-to-br ${product.gradientClass} border-b border-slate-100/80`}
      >
        <span
          className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-white/95 shadow-xs border border-white ${product.iconColorClass}`}
        >
          <Icon className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 gap-3">
        <div className="flex flex-col gap-2">
          <span className="self-start inline-flex items-center rounded-full bg-slate-100/90 border border-slate-200/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 leading-snug">
            {product.tag}
          </span>
          <div className="space-y-1">
            <h3 className="text-[14px] font-semibold text-slate-900 leading-snug line-clamp-2 min-h-[38px]">
              {product.name}
            </h3>
            <p className="text-[12.5px] text-slate-500 leading-snug line-clamp-2">
              {product.benefit}
            </p>
          </div>
        </div>

        <a
          href={product.amazonUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-auto min-h-[42px] w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-[13px] font-semibold text-white hover:bg-emerald-700 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1 whitespace-nowrap"
          aria-label={`Buy ${product.name} on Amazon (opens in new tab)`}
        >
          <span>Buy on Amazon</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}
