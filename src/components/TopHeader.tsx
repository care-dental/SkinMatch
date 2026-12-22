import type { User } from 'firebase/auth';
import type { SkinProfile, TabId } from '../lib/types';
import { AccountMenu } from './AccountMenu';

interface TopHeaderProps {
  activeTab: TabId;
  skinProfile: SkinProfile | null;
  user: User | null;
  signingIn: boolean;
  onOpenSkinTab: () => void;
  onGoHome: () => void;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
}

const TAB_TITLES: Record<TabId, string> = {
  home: 'SkinMatch AI',
  'scan-skin': 'Scan Skin',
  'scan-product': 'Scan Product',
  history: 'History',
};

export function TopHeader({
  activeTab,
  skinProfile,
  user,
  signingIn,
  onOpenSkinTab,
  onGoHome,
  onGoogleSignIn,
  onSignOut,
}: TopHeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-[52px] w-full bg-white/88 backdrop-blur-md border-b border-slate-200/80">
      <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={onGoHome}
          className="flex min-h-[44px] items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg pr-2"
          aria-label="SkinMatch AI Home"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500 text-white shadow-xs">
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3.5c3.5 4.2 6.5 7.7 6.5 11.2a6.5 6.5 0 0 1-13 0c0-3.5 3-7 6.5-11.2Z" />
              <path d="M9.5 15a2.8 2.8 0 0 0 2.5 2.5" />
            </svg>
          </span>
          <span className="text-[16px] font-semibold tracking-tight text-slate-900">
            {activeTab === 'home' ? 'SkinMatch AI' : TAB_TITLES[activeTab]}
          </span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSkinTab}
            className="hidden sm:flex min-h-[36px] items-center gap-1.5 text-[13px] font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 px-2.5 rounded-lg hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            aria-label={
              skinProfile
                ? `Current skin type: ${skinProfile.skinType}. Tap to update.`
                : 'Set your skin type'
            }
          >
            {skinProfile ? (
              <>
                <span className="text-slate-500">Skin type:</span>
                <span className="text-emerald-700 font-semibold">{skinProfile.skinType}</span>
              </>
            ) : (
              <span className="text-emerald-700 font-semibold">Set Skin Type</span>
            )}
          </button>

          <AccountMenu
            user={user}
            signingIn={signingIn}
            onGoogleSignIn={onGoogleSignIn}
            onSignOut={onSignOut}
          />
        </div>
      </div>
    </header>
  );
}
