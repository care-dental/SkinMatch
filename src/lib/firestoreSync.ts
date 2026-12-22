import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { clampScore, getVerdictFromScore } from './skinLogic';
import { OperationType, db, handleFirestoreError } from './firebase';
import type { IngredientNote, ProductScanRecord, ProductVerdict, SkinProfile, SkinType } from './types';

const VALID_ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
const VALID_SKIN_TYPES = new Set<SkinType>(['Oily', 'Dry', 'Combination', 'Sensitive', 'Normal']);
const VALID_VERDICTS = new Set<ProductVerdict>(['Great Match', 'Use With Caution', 'Avoid']);
const MAX_SCANS_QUERY = 60;

function sanitizeString(value: string | undefined | null, maxLength: number): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function sanitizeIngredientNotes(items: IngredientNote[] | undefined): IngredientNote[] {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => ({
      name: sanitizeString(item?.name, 100),
      reason: sanitizeString(item?.reason, 180) || 'Supports skin compatibility',
    }))
    .filter((item) => item.name.length >= 1)
    .slice(0, 6);
}

function sanitizeObservations(items: string[] | undefined): string[] {
  if (!Array.isArray(items)) return [];
  return items
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, 240))
    .slice(0, 2);
}

function ensureSafeId(id: string): string {
  const cleaned = id.trim().replace(/[^a-zA-Z0-9_\-]/g, '');
  if (cleaned.length >= 1 && cleaned.length <= 128 && VALID_ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return `scan_${Date.now()}`;
}

export function buildFirestoreScanPayload(uid: string, record: ProductScanRecord) {
  const matchScore = clampScore(record.matchScore);
  const verdict: ProductVerdict = VALID_VERDICTS.has(record.verdict)
    ? record.verdict
    : getVerdictFromScore(matchScore);
  const skinTypeUsed: SkinType = VALID_SKIN_TYPES.has(record.skinTypeUsed)
    ? record.skinTypeUsed
    : 'Normal';
  const productName = sanitizeString(record.productName, 100) || 'Skincare Product';
  const scannedAt = sanitizeString(record.scannedAt, 40) || new Date().toISOString();

  return {
    userId: uid,
    productName,
    matchScore,
    verdict,
    skinTypeUsed,
    goodIngredients: sanitizeIngredientNotes(record.goodIngredients),
    flaggedIngredients: sanitizeIngredientNotes(record.flaggedIngredients),
    summary: sanitizeString(record.summary, 600),
    scannedAt,
  };
}

export async function fetchUserSkinProfile(uid: string): Promise<SkinProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    const rawType = typeof data.savedSkinType === 'string' ? data.savedSkinType : '';
    if (!VALID_SKIN_TYPES.has(rawType as SkinType)) return null;
    const updatedAt =
      typeof data.updatedAt?.toDate === 'function'
        ? data.updatedAt.toDate().toISOString()
        : new Date().toISOString();
    return {
      skinType: rawType as SkinType,
      observations: sanitizeObservations(data.observations),
      source: data.skinSource === 'selfie' ? 'selfie' : 'quiz',
      updatedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserSkinProfile(user: User, profile: SkinProfile): Promise<void> {
  const path = `users/${user.uid}`;
  const docRef = doc(db, 'users', user.uid);
  const savedSkinType: SkinType = VALID_SKIN_TYPES.has(profile.skinType)
    ? profile.skinType
    : 'Normal';
  const skinSource = profile.source === 'selfie' ? 'selfie' : 'quiz';
  const observations = sanitizeObservations(profile.observations);
  const displayName = sanitizeString(user.displayName, 120);
  const photoURL = sanitizeString(user.photoURL, 500);

  const mutableFields: Record<string, unknown> = {
    savedSkinType,
    skinSource,
    observations,
    updatedAt: serverTimestamp(),
  };
  if (displayName) mutableFields.displayName = displayName;
  if (photoURL) mutableFields.photoURL = photoURL;

  try {
    const existing = await getDoc(docRef);
    if (existing.exists()) {
      await updateDoc(docRef, mutableFields);
    } else {
      await setDoc(docRef, {
        uid: user.uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserScans(uid: string): Promise<ProductScanRecord[]> {
  const path = `users/${uid}/scans`;
  try {
    const q = query(
      collection(db, 'users', uid, 'scans'),
      where('userId', '==', uid),
      limit(MAX_SCANS_QUERY)
    );
    const snap = await getDocs(q);
    const records: ProductScanRecord[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      const score = clampScore(Number(data.matchScore ?? 0));
      const verdict: ProductVerdict = VALID_VERDICTS.has(data.verdict as ProductVerdict)
        ? (data.verdict as ProductVerdict)
        : getVerdictFromScore(score);
      const skinTypeUsed: SkinType = VALID_SKIN_TYPES.has(data.skinTypeUsed as SkinType)
        ? (data.skinTypeUsed as SkinType)
        : 'Normal';
      records.push({
        id: docSnap.id,
        productName: sanitizeString(data.productName, 100) || 'Skincare Product',
        matchScore: score,
        verdict,
        skinTypeUsed,
        goodIngredients: sanitizeIngredientNotes(data.goodIngredients),
        flaggedIngredients: sanitizeIngredientNotes(data.flaggedIngredients),
        summary: sanitizeString(data.summary, 600),
        scannedAt: sanitizeString(data.scannedAt, 40) || new Date().toISOString(),
      });
    });
    return records.sort(
      (a, b) => new Date(b.scannedAt).getTime() - new Date(a.scannedAt).getTime()
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserScan(uid: string, record: ProductScanRecord): Promise<void> {
  const scanId = ensureSafeId(record.id);
  const path = `users/${uid}/scans/${scanId}`;
  const payload = buildFirestoreScanPayload(uid, record);
  try {
    await setDoc(doc(db, 'users', uid, 'scans', scanId), {
      ...payload,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteUserScan(uid: string, scanId: string): Promise<void> {
  const safeId = ensureSafeId(scanId);
  const path = `users/${uid}/scans/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'scans', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
