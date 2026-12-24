import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractAccessCodeFromSearch,
  isValidAccessCode,
  normalizeAccessCode,
  parseAcceptedAccessCodes,
  readUnlockedFlag,
  shouldRequireAccessGate,
  stripAccessCodeFromUrl,
  writeUnlockedFlag,
} from './accessGate';
import { findStaticVoiceUrl } from '../audio/staticVoiceLookup';
import { ES_LOCALE } from '../i18n/locales/es';
import { PT_LOCALE } from '../i18n/locales/pt';
import { EN_LOCALE } from '../i18n/locales/en';

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(k: string) {
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.map.set(k, v);
  }
}

test('normalizeAccessCode and isValidAccessCode tolerate spaces, hyphens, and lowercase', () => {
  const codes = parseAcceptedAccessCodes('FLUFF2026, NAVIDAD-2026');
  assert.equal(normalizeAccessCode('  fluff-2026 '), 'FLUFF2026');
  assert.equal(isValidAccessCode('fluff2026', codes), true);
  assert.equal(isValidAccessCode('FLUFF 2026', codes), true);
  assert.equal(isValidAccessCode('navidad2026', codes), true);
  assert.equal(isValidAccessCode('WRONG999', codes), false);
  assert.equal(isValidAccessCode('', codes), false);
});

test('extractAccessCodeFromSearch and stripAccessCodeFromUrl support QR magic links cleanly', () => {
  assert.equal(extractAccessCodeFromSearch('?code=FLUFF2026'), 'FLUFF2026');
  assert.equal(extractAccessCodeFromSearch('?lang=es&key=NAVIDAD2026'), 'NAVIDAD2026');
  assert.equal(extractAccessCodeFromSearch('?clave=FLUFF2026'), 'FLUFF2026');
  assert.equal(extractAccessCodeFromSearch('?lang=pt'), null);

  assert.equal(
    stripAccessCodeFromUrl('https://fluff.vercel.app/?code=FLUFF2026&lang=es'),
    '/?lang=es'
  );
  assert.equal(
    stripAccessCodeFromUrl('https://fluff.vercel.app/?code=FLUFF2026'),
    '/'
  );
});

test('shouldRequireAccessGate bypasses wife English-only edition and respects env toggle', () => {
  assert.equal(shouldRequireAccessGate({ isSingleLanguageEdition: true }), false);
  assert.equal(shouldRequireAccessGate({ isSingleLanguageEdition: false }), true);
  assert.equal(shouldRequireAccessGate({ isSingleLanguageEdition: false, envRequire: 'false' }), false);

  const storage = new MemoryStorage();
  assert.equal(readUnlockedFlag(storage), false);
  writeUnlockedFlag(storage);
  assert.equal(readUnlockedFlag(storage), true);
});

import { resolveAppEdition } from '../i18n/edition';
import { isCreatorKitMode } from './accessGate';

test('findStaticVoiceUrl resolves bundled studio MP3 clips across ES, PT, and EN', () => {
  assert.equal(
    findStaticVoiceUrl(ES_LOCALE.canonicalVoices.welcomeStage, 'es'),
    '/assets/audio/voices/es/welcomeStage.mp3'
  );
  assert.equal(
    findStaticVoiceUrl(PT_LOCALE.canonicalVoices.greatJob, 'pt'),
    '/assets/audio/voices/pt/greatJob.mp3'
  );
  assert.equal(
    findStaticVoiceUrl(EN_LOCALE.canonicalVoices.wrongTry, 'en'),
    '/assets/audio/voices/en/wrongTry.mp3'
  );
  assert.equal(findStaticVoiceUrl('Some completely custom pupil name phrase', 'en'), null);
});

test('Amazon KDP ?lang=es|en|pt direct links skip language picker while keeping gate unless code is supplied', () => {
  const esKdp = resolveAppEdition('?lang=es&code=FLUFF2026');
  assert.equal(esKdp.edition, 'global');
  assert.equal(esKdp.initialLanguage, 'es');
  assert.equal(esKdp.hasExplicitLanguageParam, true);

  const ptKdp = resolveAppEdition('?lang=pt&code=FLUFF2026');
  assert.equal(ptKdp.initialLanguage, 'pt');
  assert.equal(ptKdp.hasExplicitLanguageParam, true);

  const enKdp = resolveAppEdition('?lang=en&code=FLUFF2026');
  assert.equal(enKdp.initialLanguage, 'en');
  assert.equal(enKdp.hasExplicitLanguageParam, true);

  const globalRoot = resolveAppEdition('?code=FLUFF2026');
  assert.equal(globalRoot.hasExplicitLanguageParam, false);

  assert.equal(isCreatorKitMode('?creator=kit'), true);
  assert.equal(isCreatorKitMode('?lang=es'), false);
});
