import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { BottomNav } from './components/BottomNav';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HistoryTab } from './components/HistoryTab';
import { HomeTab } from './components/HomeTab';
import { ProductDetailSheet } from './components/ProductDetailSheet';
import { ScanProductTab } from './components/ScanProductTab';
import { ScanSkinTab } from './components/ScanSkinTab';
import { SignInScreen } from './components/SignInScreen';
import { TopHeader } from './components/TopHeader';
import { auth, googleProvider, testConnection } from './lib/firebase';
import {
  deleteUserScan,
  fetchUserScans,
  fetchUserSkinProfile,
  saveUserScan,
  saveUserSkinProfile,
} from './lib/firestoreSync';
import {
  loadScanHistory,
  loadSkinProfile,
  prependScanRecord,
  removeScanRecord,
  saveSkinProfile,
} from './lib/storage';
import type { ProductScanRecord, SkinProfile, TabId } from './lib/types';

const GUEST_MODE_KEY = 'skinmatch_ai_guest_mode_v1';

function readInitialTab(): TabId {
  if (typeof window === 'undefined') return 'home';
  const param = new URLSearchParams(window.location.search).get('tab');
  if (param === 'scan-skin' || param === 'scan-product' || param === 'history' || param === 'home') {
    return param;
  }
  return 'home';
}

function readGuestPreference(): boolean {
  try {
    return window.localStorage.getItem(GUEST_MODE_KEY) === 'true';
  } catch {
    return false;
  }
}

function writeGuestPreference(value: boolean) {
  try {
    if (value) {
      window.localStorage.setItem(GUEST_MODE_KEY, 'true');
    } else {
      window.localStorage.removeItem(GUEST_MODE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

function formatAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in was canceled. Tap Continue with Google anytime to try again.';
  }
  if (code === 'auth/popup-blocked') {
    return 'The sign-in popup was blocked by your browser. Please allow popups or open SkinMatch AI in a full browser tab.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This domain is not authorized for Google Sign-In yet in your Firebase project settings.';
  }
  return 'Could not sign in with Google right now. You can try again or continue as a guest.';
}

function SkinMatchApp() {
  const [activeTab, setActiveTab] = useState<TabId>(readInitialTab);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [guestMode, setGuestMode] = useState<boolean>(() => readGuestPreference());
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncingCloud, setSyncingCloud] = useState(false);

  const [skinProfile, setSkinProfile] = useState<SkinProfile | null>(() => loadSkinProfile());
  const [history, setHistory] = useState<ProductScanRecord[]>(() => loadScanHistory());
  const [selectedProduct, setSelectedProduct] = useState<ProductScanRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Run startup Firestore connectivity check once
  useEffect(() => {
    void testConnection();
  }, []);

  // Track Firebase Auth state and load/sync Firestore data on sign-in
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setSkinProfile(loadSkinProfile());
        setHistory(loadScanHistory());
        setSyncingCloud(false);
        return;
      }

      // Signed in with Google: load profile & scans from Firestore
      setGuestMode(false);
      writeGuestPreference(false);
      setSyncingCloud(true);

      try {
        const localProfileBeforeSignIn = loadSkinProfile();
        const [cloudProfile, cloudScans] = await Promise.all([
          fetchUserSkinProfile(nextUser.uid),
          fetchUserScans(nextUser.uid),
        ]);

        if (cloudProfile) {
          setSkinProfile(cloudProfile);
        } else if (localProfileBeforeSignIn) {
          // Guest -> Google automatic skin type migration
          await saveUserSkinProfile(nextUser, localProfileBeforeSignIn);
          setSkinProfile(localProfileBeforeSignIn);
          showToast(`Saved your ${localProfileBeforeSignIn.skinType} skin type to your Google account`);
        } else {
          setSkinProfile(null);
        }

        setHistory(cloudScans);
      } catch (err) {
        console.error('Failed to sync Firestore data:', err);
        showToast('Could not sync cloud data right now');
      } finally {
        setSyncingCloud(false);
      }
    });

    return () => unsubscribe();
  }, [showToast]);

  const handleGoogleSignIn = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in with Google');
    } catch (error) {
      const msg = formatAuthError(error);
      setAuthError(msg);
      showToast(msg);
    } finally {
      setSigningIn(false);
    }
  }, [showToast]);

  const handleContinueAsGuest = useCallback(() => {
    setAuthError(null);
    setGuestMode(true);
    writeGuestPreference(true);
    setSkinProfile(loadSkinProfile());
    setHistory(loadScanHistory());
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    setSelectedProduct(null);
    setGuestMode(false);
    writeGuestPreference(false);

    if (auth.currentUser) {
      try {
        await signOut(auth);
        showToast('Signed out');
      } catch {
        showToast('Could not sign out right now');
      }
    }
    setActiveTab('home');
  }, [showToast]);

  const handleSelectTab = useCallback((tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleSaveSkinProfile = useCallback(
    (profile: SkinProfile) => {
      setSkinProfile(profile);
      saveSkinProfile(profile);

      if (user) {
        void saveUserSkinProfile(user, profile)
          .then(() => showToast(`Saved ${profile.skinType} skin to your account`))
          .catch(() => showToast('Saved locally; cloud sync failed'));
      } else {
        showToast(`Saved ${profile.skinType} as your skin type`);
      }
    },
    [showToast, user]
  );

  const handleScanSaved = useCallback(
    (record: ProductScanRecord) => {
      if (user) {
        setHistory((current) => [record, ...current.filter((item) => item.id !== record.id)]);
        void saveUserScan(user.uid, record)
          .then(() => showToast(`Saved "${record.productName}" to your account`))
          .catch(() => showToast('Saved locally; cloud sync failed'));
      } else {
        setHistory((current) => prependScanRecord(current, record));
        showToast(`Saved "${record.productName}" to History`);
      }
    },
    [showToast, user]
  );

  const handleDeleteProduct = useCallback(
    (id: string) => {
      setSelectedProduct((current) => (current?.id === id ? null : current));
      if (user) {
        setHistory((current) => current.filter((item) => item.id !== id));
        void deleteUserScan(user.uid, id)
          .then(() => showToast('Scan deleted from your account'))
          .catch(() => showToast('Could not delete scan from cloud'));
      } else {
        setHistory((current) => removeScanRecord(current, id));
        showToast('Scan removed from History');
      }
    },
    [showToast, user]
  );

  if (!authReady) {
    return (
      <div className="min-h-dvh bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-600" aria-hidden="true" />
          <span className="text-[14px] font-medium">Loading SkinMatch AI...</span>
        </div>
      </div>
    );
  }

  if (!user && !guestMode) {
    return (
      <SignInScreen
        signingIn={signingIn}
        error={authError}
        onGoogleSignIn={() => void handleGoogleSignIn()}
        onContinueAsGuest={handleContinueAsGuest}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-[#F8FAFC] text-slate-900">
      <TopHeader
        activeTab={activeTab}
        skinProfile={skinProfile}
        user={user}
        signingIn={signingIn}
        onOpenSkinTab={() => handleSelectTab('scan-skin')}
        onGoHome={() => handleSelectTab('home')}
        onGoogleSignIn={() => void handleGoogleSignIn()}
        onSignOut={() => void handleSignOut()}
      />

      <main className="mx-auto max-w-5xl px-4 sm:px-6 pt-5 sm:pt-7 safe-content-bottom">
        {syncingCloud && (
          <div
            role="status"
            className="mb-4 flex items-center gap-2 rounded-2xl bg-emerald-50 border border-emerald-200/70 px-4 py-2.5 text-[13px] font-medium text-emerald-800"
          >
            <Loader2 className="h-4 w-4 animate-spin text-emerald-600" aria-hidden="true" />
            <span>Syncing your skin profile and scans...</span>
          </div>
        )}

        {activeTab === 'home' && (
          <HomeTab
            skinProfile={skinProfile}
            history={history}
            onFindSkinType={() => handleSelectTab('scan-skin')}
            onAnalyzeSkin={() => handleSelectTab('scan-skin')}
            onCheckProduct={() => handleSelectTab('scan-product')}
            onSelectProduct={setSelectedProduct}
            onViewAllHistory={() => handleSelectTab('history')}
          />
        )}

        {activeTab === 'scan-skin' && (
          <ScanSkinTab
            currentProfile={skinProfile}
            onSaveSkinProfile={handleSaveSkinProfile}
            onGoCheckProduct={() => handleSelectTab('scan-product')}
          />
        )}

        {activeTab === 'scan-product' && (
          <ScanProductTab
            skinProfile={skinProfile}
            onScanSaved={handleScanSaved}
            onOpenSkinTab={() => handleSelectTab('scan-skin')}
            onOpenHistoryTab={() => handleSelectTab('history')}
          />
        )}

        {activeTab === 'history' && (
          <HistoryTab
            history={history}
            onSelectProduct={setSelectedProduct}
            onDeleteProduct={handleDeleteProduct}
            onStartScan={() => handleSelectTab('scan-product')}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        historyCount={history.length}
        onSelectTab={handleSelectTab}
      />

      <ProductDetailSheet
        record={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onDelete={handleDeleteProduct}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 max-w-[92vw] flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-[13px] font-medium text-white shadow-lg animate-sheet-up"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span className="truncate">{toast}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SkinMatchApp />
    </ErrorBoundary>
  );
}
