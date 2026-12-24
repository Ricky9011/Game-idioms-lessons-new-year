import type { EditionConfig, StudyLanguage } from './types';

export const GLOBAL_ROSTER_STORAGE_KEY = 'fluff_snow_globe_roster_global_v2';
export const ENGLISH_ONLY_ROSTER_STORAGE_KEY = 'fluff_snow_globe_roster_en_only_v2';

export function parseStudyLanguage(value: string | null | undefined): StudyLanguage | null {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'es' || normalized === 'es-419' || normalized === 'spanish' || normalized === 'espanol') {
    return 'es';
  }
  if (normalized === 'pt' || normalized === 'pt-br' || normalized === 'portuguese' || normalized === 'portugues') {
    return 'pt';
  }
  if (normalized === 'en' || normalized === 'en-gb' || normalized === 'en-us' || normalized === 'english' || normalized === 'ingles') {
    return 'en';
  }
  return null;
}

/**
 * Resolves whether the app runs in Global Trilingual mode or Locked Single-Language mode
 * (e.g., `?mode=english` for the wife's English-only class) without duplicating the codebase.
 */
export function resolveAppEdition(search: string = '', envEdition?: string): EditionConfig {
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  const modeParam = (params.get('mode') ?? params.get('edition') ?? '').trim().toLowerCase();
  const langParam = parseStudyLanguage(params.get('lang'));
  const lockParam = params.get('lock');
  const normalizedEnv = (envEdition ?? '').trim().toLowerCase();

  // Wife's English-only class edition via URL or build-time env
  if (
    modeParam === 'english' ||
    modeParam === 'en-only' ||
    modeParam === 'english-only' ||
    normalizedEnv === 'english-only' ||
    normalizedEnv === 'en-only'
  ) {
    return {
      edition: 'single-language',
      lockedLanguage: 'en',
      initialLanguage: 'en',
      storageKey: ENGLISH_ONLY_ROSTER_STORAGE_KEY,
    };
  }

  // Optional direct single-language locked link for Spanish or Portuguese classes (?lang=pt&lock=1)
  if (langParam && (lockParam === '1' || lockParam === 'true')) {
    return {
      edition: 'single-language',
      lockedLanguage: langParam,
      initialLanguage: langParam,
      storageKey:
        langParam === 'en'
          ? ENGLISH_ONLY_ROSTER_STORAGE_KEY
          : `fluff_snow_globe_roster_${langParam}_only_v2`,
    };
  }

  return {
    edition: 'global',
    lockedLanguage: null,
    initialLanguage: langParam ?? 'es',
    hasExplicitLanguageParam: langParam !== null,
    storageKey: GLOBAL_ROSTER_STORAGE_KEY,
  };
}
