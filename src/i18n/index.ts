import { EN_LOCALE } from './locales/en';
import { ES_LOCALE } from './locales/es';
import { PT_LOCALE } from './locales/pt';
import type { LanguageOptionMeta, LocaleBundle, StudyLanguage } from './types';

export const LOCALES: Record<StudyLanguage, LocaleBundle> = {
  es: ES_LOCALE,
  pt: PT_LOCALE,
  en: EN_LOCALE,
};

export const STUDY_LANGUAGES: readonly LanguageOptionMeta[] = [
  {
    id: 'es',
    nativeName: 'Español',
    regionLabel: 'Latinoamérica',
    tagline: 'Aventura mágica en español',
    flagCode: 'LATAM',
    bcp47: 'es-419',
    accentColor: '#f59e0b',
  },
  {
    id: 'pt',
    nativeName: 'Português',
    regionLabel: 'Brasil',
    tagline: 'Aventura mágica em português',
    flagCode: 'BR',
    bcp47: 'pt-BR',
    accentColor: '#22c55e',
  },
  {
    id: 'en',
    nativeName: 'English',
    regionLabel: 'United Kingdom',
    tagline: 'Magical British English adventure',
    flagCode: 'UK',
    bcp47: 'en-GB',
    accentColor: '#38bdf8',
  },
] as const;

export function getLocale(lang: StudyLanguage): LocaleBundle {
  return LOCALES[lang] ?? EN_LOCALE;
}

export * from './types';
export * from './edition';
