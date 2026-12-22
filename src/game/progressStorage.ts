import type { StudyLanguage } from '../i18n/types';
import {
  ITEM_IDS,
  type FixedMap,
  type ParticipantCount,
} from '../types/snowGlobe';
import {
  clampParticipantCount,
  countFixedItems,
  createInitialFixedMap,
  normalizeStudentsList,
} from './globeState';

export interface SavedSessionProgress {
  version: 1;
  lang: StudyLanguage;
  fixed: FixedMap;
  activeStudentIndex: number;
  awardedIndices: number[];
  participantCount: ParticipantCount;
  names: string[];
  updatedAt: number;
}

export function getProgressStorageKey(
  editionStorageKey: string,
  lang: StudyLanguage
): string {
  return `${editionStorageKey}_progress_${lang}_v1`;
}

export function sanitizeSavedProgress(
  raw: unknown,
  lang: StudyLanguage,
  defaultNames: readonly string[]
): SavedSessionProgress | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  const rec = raw as Record<string, unknown>;
  const fixed: FixedMap = createInitialFixedMap();
  const rawFixed = rec.fixed as Record<string, unknown> | undefined;
  if (rawFixed && typeof rawFixed === 'object') {
    for (const id of ITEM_IDS) {
      fixed[id] = Boolean(rawFixed[String(id)]);
    }
  }

  const participantCount = clampParticipantCount(rec.participantCount ?? 4);
  const names = normalizeStudentsList(rec.names, defaultNames);

  const rawActiveIdx = typeof rec.activeStudentIndex === 'number' ? rec.activeStudentIndex : 0;
  const activeStudentIndex =
    rawActiveIdx >= 0 && rawActiveIdx < participantCount ? Math.floor(rawActiveIdx) : 0;

  const awardedIndices = Array.isArray(rec.awardedIndices)
    ? Array.from(
        new Set(
          rec.awardedIndices
            .map((v) => Number(v))
            .filter((n) => Number.isInteger(n) && n >= 0 && n < participantCount)
        )
      )
    : [];

  const updatedAt = typeof rec.updatedAt === 'number' && Number.isFinite(rec.updatedAt)
    ? rec.updatedAt
    : Date.now();

  return {
    version: 1,
    lang,
    fixed,
    activeStudentIndex,
    awardedIndices,
    participantCount,
    names,
    updatedAt,
  };
}

export function hasSavedProgress(snapshot: SavedSessionProgress | null | undefined): boolean {
  if (!snapshot) return false;
  return countFixedItems(snapshot.fixed) > 0 || snapshot.awardedIndices.length > 0;
}

export function readSessionProgress(
  storage: Pick<Storage, 'getItem'> | null | undefined,
  editionStorageKey: string,
  lang: StudyLanguage,
  defaultNames: readonly string[]
): SavedSessionProgress | null {
  if (!storage) return null;
  try {
    const key = getProgressStorageKey(editionStorageKey, lang);
    const raw = storage.getItem(key);
    if (!raw) return null;
    return sanitizeSavedProgress(JSON.parse(raw), lang, defaultNames);
  } catch {
    return null;
  }
}

export function writeSessionProgress(
  storage: Pick<Storage, 'setItem'> | null | undefined,
  editionStorageKey: string,
  snapshot: SavedSessionProgress
): void {
  if (!storage) return;
  try {
    const key = getProgressStorageKey(editionStorageKey, snapshot.lang);
    storage.setItem(key, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors in restricted iframe environments
  }
}

export function clearSessionProgress(
  storage: Pick<Storage, 'removeItem'> | null | undefined,
  editionStorageKey: string,
  lang: StudyLanguage
): void {
  if (!storage) return;
  try {
    const key = getProgressStorageKey(editionStorageKey, lang);
    storage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}
