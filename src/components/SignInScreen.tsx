import { AlertCircle, Loader2, ShieldCheck } from 'lucide-react';

const HERO_IMAGE = '/src/assets/images/home_skincare_hero_1797920505262.jpg';

interface SignInScreenProps {
  signingIn: boolean;
  error: string | null;
  onGoogleSignIn: () => void;
  onContinueAsGuest: () => void;
}

export function SignInScreen({
  signingIn,
  error,
  onGoogleSignIn,
  onContinueAsGuest,
}: SignInScreenProps) {
  return (
    <div className="min-h-dvh bg-[#F8FAFC] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl overflow-hidden rounded-3xl bg-white border border-slate-200/80 shadow-[0_12px_40px_-16px_rgba(15,23,42,0.12)] grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-6 relative h-52 sm:h-64 lg:h-auto lg:min-h-[500px] bg-slate-100">
          <img
            src={HERO_IMAGE}
            alt="Minimalist frosted glass serum bottle and moisturizer jar beside sage leaves"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-900/70 via-slate-900/25 to-transparent flex items-end p-6 text-white">
            <p className="text-[14px] font-medium leading-snug max-w-xs">
              Sync your skin profile and product ingredient scans across every device.
            </p>
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col justify-center p-6 sm:p-10 space-y-7">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-xs">
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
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
              <span className="text-[18px] font-bold tracking-tight text-slate-900">
                SkinMatch AI
              </span>
            </div>

            <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-slate-900 leading-[1.14] [text-wrap:balance]">
              Skincare matched to your skin
            </h1>
            <p className="text-[14px] text-slate-600 leading-relaxed">
              Sign in to back up your skin type and ingredient history in the cloud, or continue as a guest on this device.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl bg-red-50 border border-red-200/80 p-3.5 text-[13px] text-red-700"
            >
              <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5 text-red-500" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={signingIn}
              className="w-full min-h-[52px] inline-flex items-center justify-center gap-3 rounded-2xl bg-white border border-slate-300 px-5 text-[15px] font-semibold text-slate-900 shadow-xs hover:bg-slate-50 active:scale-[0.98] transition-all disabled:opacity-65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              {signingIn ? (
                <Loader2 className="h-5 w-5 animate-spin text-emerald-600" aria-hidden="true" />
              ) : (
                <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
                  />
                </svg>
              )}
              <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
            </button>

            <button
              type="button"
              onClick={onContinueAsGuest}
              disabled={signingIn}
              className="w-full min-h-[50px] inline-flex items-center justify-center rounded-2xl bg-emerald-600 px-5 text-[15px] font-semibold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98] transition-all disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              Continue as Guest
            </button>
          </div>

          <p className="flex items-center gap-2 text-[12px] text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
            <span>Your selfie photos are analyzed instantly and never saved in the cloud.</span>
          </p>
        </div>
      </div>
    </div>
  );
}
