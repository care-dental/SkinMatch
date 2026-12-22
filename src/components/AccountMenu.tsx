import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { Cloud, LogIn, LogOut, UserRound } from 'lucide-react';

interface AccountMenuProps {
  user: User | null;
  signingIn: boolean;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
}

export function AccountMenu({
  user,
  signingIn,
  onGoogleSignIn,
  onSignOut,
}: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const initial = user?.displayName?.trim().charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U';

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={user ? `Account menu for ${user.displayName || user.email}` : 'Account menu (Guest mode)'}
        className="flex min-h-[38px] items-center gap-2 rounded-full border border-slate-200/90 bg-white pl-1.5 pr-3 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 whitespace-nowrap"
      >
        {user ? (
          user.photoURL ? (
            <img
              src={user.photoURL}
              alt=""
              referrerPolicy="no-referrer"
              className="h-6 w-6 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-semibold text-white">
              {initial}
            </span>
          )
        ) : (
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        )}
        <span className="hidden sm:inline max-w-[110px] truncate">
          {user ? user.displayName?.split(' ')[0] || 'Account' : 'Guest'}
        </span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-72 rounded-2xl bg-white border border-slate-200/80 shadow-xl p-2 z-50 animate-view-enter"
        >
          {user ? (
            <>
              <div className="px-3 py-2.5 border-b border-slate-100 space-y-1">
                <p className="text-[14px] font-semibold text-slate-900 truncate">
                  {user.displayName || 'Google Account'}
                </p>
                {user.email && (
                  <p className="text-[12px] text-slate-500 truncate">{user.email}</p>
                )}
                <p className="flex items-center gap-1.5 pt-1 text-[11px] font-medium text-emerald-700">
                  <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                  Synced with Cloud Firestore
                </p>
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onSignOut();
                }}
                className="mt-1 flex w-full min-h-[44px] items-center gap-2.5 rounded-xl px-3 text-[13px] font-semibold text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign Out
              </button>
            </>
          ) : (
            <>
              <div className="px-3 py-2.5 border-b border-slate-100 space-y-1">
                <p className="text-[14px] font-semibold text-slate-900">Guest Mode</p>
                <p className="text-[12px] text-slate-500 leading-snug">
                  Saved on this device only. Sign in to sync your skin type and scans across devices.
                </p>
              </div>
              <button
                type="button"
                role="menuitem"
                disabled={signingIn}
                onClick={() => {
                  setOpen(false);
                  onGoogleSignIn();
                }}
                className="mt-1 flex w-full min-h-[44px] items-center gap-2.5 rounded-xl px-3 text-[13px] font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                {signingIn ? 'Signing in...' : 'Continue with Google'}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onSignOut();
                }}
                className="flex w-full min-h-[42px] items-center gap-2.5 rounded-xl px-3 text-[13px] font-medium text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Back to Sign In
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
