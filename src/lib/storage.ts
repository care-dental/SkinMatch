import type { ProductScanRecord, SkinProfile } from './types';

const SKIN_PROFILE_KEY = 'skinmatch_ai_profile_v1';
const SCAN_HISTORY_KEY = 'skinmatch_ai_history_v1';
const MAX_HISTORY_ITEMS = 60;

export function loadSkinProfile(): SkinProfile | null {
  try {
    const raw = window.localStorage.getItem(SKIN_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SkinProfile>;
    if (
      parsed &&
      typeof parsed.skinType === 'string' &&
      Array.isArray(parsed.observations) &&
      typeof parsed.updatedAt === 'string'
    ) {
      return {
        skinType: parsed.skinType,
        observations: parsed.observations.filter((o): o is string => typeof o === 'string'),
        source: parsed.source === 'selfie' ? 'selfie' : 'quiz',
        updatedAt: parsed.updatedAt,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSkinProfile(profile: SkinProfile): boolean {
  try {
    window.localStorage.setItem(SKIN_PROFILE_KEY, JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
}

export function clearSkinProfile(): void {
  try {
    window.localStorage.removeItem(SKIN_PROFILE_KEY);
  } catch {
    // Ignore storage access errors in restricted contexts
  }
}

export function loadScanHistory(): ProductScanRecord[] {
  try {
    const raw = window.localStorage.getItem(SCAN_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ProductScanRecord =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.productName === 'string' &&
        typeof item.matchScore === 'number' &&
        typeof item.verdict === 'string' &&
        typeof item.scannedAt === 'string'
    );
  } catch {
    return [];
  }
}

export function saveScanHistory(records: ProductScanRecord[]): boolean {
  try {
    const trimmed = records.slice(0, MAX_HISTORY_ITEMS);
    window.localStorage.setItem(SCAN_HISTORY_KEY, JSON.stringify(trimmed));
    return true;
  } catch {
    // Fallback: strip optional thumbnails if localStorage quota is tight
    try {
      const lightweight = records.slice(0, MAX_HISTORY_ITEMS).map(({ thumbnailDataUrl: _t, ...rest }) => rest);
      window.localStorage.setItem(SCAN_HISTORY_KEY, JSON.stringify(lightweight));
      return true;
    } catch {
      return false;
    }
  }
}

export function prependScanRecord(
  current: ProductScanRecord[],
  record: ProductScanRecord
): ProductScanRecord[] {
  const next = [record, ...current.filter((item) => item.id !== record.id)].slice(
    0,
    MAX_HISTORY_ITEMS
  );
  saveScanHistory(next);
  return next;
}

export function removeScanRecord(
  current: ProductScanRecord[],
  id: string
): ProductScanRecord[] {
  const next = current.filter((item) => item.id !== id);
  saveScanHistory(next);
  return next;
}
