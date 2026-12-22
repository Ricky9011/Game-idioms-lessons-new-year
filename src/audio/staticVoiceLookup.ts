import type { StudyLanguage } from '../i18n/types';
import { ES_LOCALE } from '../i18n/locales/es';
import { PT_LOCALE } from '../i18n/locales/pt';
import { EN_LOCALE } from '../i18n/locales/en';
import staticVoiceManifest from './staticVoiceManifest.json';

function normalizeLookupText(raw: string): string {
  return raw
    .replace(/[^\p{L}\p{N}\s!?.,'¡¿…-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

type VoiceManifestShape = Record<StudyLanguage, Record<string, string>>;

const LOCALE_BY_LANG = {
  es: ES_LOCALE,
  pt: PT_LOCALE,
  en: EN_LOCALE,
} as const;

const lookupByLang: Record<StudyLanguage, Map<string, string>> = {
  es: new Map(),
  pt: new Map(),
  en: new Map(),
};

const manifest = staticVoiceManifest as VoiceManifestShape;

(['es', 'pt', 'en'] as const).forEach((lang) => {
  const entries = manifest[lang] ?? {};
  const voices = LOCALE_BY_LANG[lang].canonicalVoices as unknown as Record<string, string>;
  Object.entries(entries).forEach(([key, url]) => {
    const phrase = voices[key];
    if (phrase && url) {
      lookupByLang[lang].set(normalizeLookupText(phrase), url);
    }
  });
});

/**
 * Returns a pre-baked static CDN audio URL (/assets/audio/voices/...) when the spoken
 * phrase matches one of Fluff's bundled core studio clips — 0ms latency and $0 API cost.
 */
export function findStaticVoiceUrl(text: string, lang: StudyLanguage): string | null {
  const normalized = normalizeLookupText(text);
  if (!normalized) return null;
  return lookupByLang[lang]?.get(normalized) ?? null;
}
