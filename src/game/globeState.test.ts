import test from 'node:test';
import assert from 'node:assert/strict';
import {
  areAllItemsFixed,
  clampParticipantCount,
  classifyFluffSpeechMood,
  computeFluffMood,
  countFixedItems,
  createAllFixedMap,
  createInitialFixedMap,
  formatWinnerDisplayName,
  normalizeClassroomRoster,
  normalizeStudentsList,
  parseItemKey,
  setItemInMap,
  shouldAutostartFromSearch,
  toggleItemInMap,
} from './globeState';
import {
  decontaminateWhitePixel,
  matteWhiteBackgroundPixels,
} from '../utils/fluffMatte';
import { getLocale } from '../i18n';

test('initial fixed map starts with 0/6 items fixed', () => {
  const map = createInitialFixedMap();
  assert.equal(countFixedItems(map), 0);
  assert.equal(areAllItemsFixed(map), false);
});

test('toggling all 6 items transitions to allFixed === true', () => {
  let map = createInitialFixedMap();
  for (const id of [1, 2, 3, 4, 5, 6] as const) {
    map = toggleItemInMap(map, id);
  }
  assert.equal(countFixedItems(map), 6);
  assert.equal(areAllItemsFixed(map), true);

  map = setItemInMap(map, 4, false);
  assert.equal(countFixedItems(map), 5);
  assert.equal(areAllItemsFixed(map), false);
});

test('computeFluffMood prioritizes talking, then party, then happy once nose is fixed', () => {
  const mixed = createInitialFixedMap();
  assert.equal(computeFluffMood(mixed, false, false), 'confused');
  assert.equal(computeFluffMood(mixed, true, false), 'talking');
  assert.equal(computeFluffMood(mixed, false, true), 'party');

  const noseFixed = setItemInMap(mixed, 2, true);
  assert.equal(computeFluffMood(noseFixed, false, false), 'happy');

  const allFixed = createAllFixedMap();
  assert.equal(computeFluffMood(allFixed, false, false), 'happy');
});

test('normalizeStudentsList and normalizeClassroomRoster support 1..4 participants cleanly', () => {
  assert.deepEqual(normalizeStudentsList(null), ['Alex', 'Mia', 'Leo', 'Sofia']);
  assert.deepEqual(normalizeStudentsList(['Emma', 'Noah']), ['Emma', 'Noah', 'Leo', 'Sofia']);
  assert.equal(formatWinnerDisplayName('  Lucas  '), 'Lucas');
  assert.equal(formatWinnerDisplayName('   '), 'Super Star');

  assert.equal(clampParticipantCount(0), 1);
  assert.equal(clampParticipantCount(2), 2);
  assert.equal(clampParticipantCount(9), 4);

  const twoKids = normalizeClassroomRoster({ count: 2, names: ['Mateo', 'Sofía', 'Leo', 'Mia'] });
  assert.equal(twoKids.count, 2);
  assert.deepEqual(twoKids.names, ['Mateo', 'Sofía']);

  const oneKid = normalizeClassroomRoster({ count: 1, names: ['   '] }, ['Gabriel', 'Alice', 'Davi', 'Helena']);
  assert.equal(oneKid.count, 1);
  assert.deepEqual(oneKid.names, ['Gabriel']);
});

test('URL autostart and shortcut key parsing work accurately', () => {
  assert.equal(shouldAutostartFromSearch('?autostart=1'), true);
  assert.equal(shouldAutostartFromSearch('?foo=bar'), false);
  assert.equal(parseItemKey('1'), 1);
  assert.equal(parseItemKey('6'), 6);
  assert.equal(parseItemKey('7'), null);
  assert.equal(parseItemKey('m'), null);
});

test('matteWhiteBackgroundPixels clears exterior white while preserving interior white eyes', () => {
  const w = 5;
  const h = 5;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      const isBorder = x === 0 || x === w - 1 || y === 0 || y === h - 1;
      const isCenterEye = x === 2 && y === 2;
      if (isBorder || isCenterEye) {
        data[p] = 255;
        data[p + 1] = 255;
        data[p + 2] = 255;
        data[p + 3] = 255;
      } else {
        data[p] = 60;
        data[p + 1] = 190;
        data[p + 2] = 215;
        data[p + 3] = 255;
      }
    }
  }

  matteWhiteBackgroundPixels(data, w, h, { whiteThreshold: 235, chromaThreshold: 25, fringeRings: 1 });

  assert.equal(data[3], 0);
  const centerIdx = (2 * w + 2) * 4;
  assert.equal(data[centerIdx + 3], 255);
  assert.equal(data[centerIdx], 255);

  const [dr, dg, db] = decontaminateWhitePixel(158, 223, 235, 0.5);
  assert.ok(dr < 90 && dg > 175 && db > 200);
});

test('British English locale uses strictly British English without US spellings', () => {
  const en = getLocale('en');
  const allStrings: string[] = [
    en.hud.fluffGreeting,
    en.onboarding.incomingCallLine,
    ...en.onboarding.videoBeats.flatMap((b) => [b.caption, b.speech]),
    en.hud.fluffIntroVideoDone,
    en.hud.fluffAllFixedSpeech,
    en.hud.fluffFreezeSpeech,
    en.hud.fluffDanceSpeech,
    en.diploma.diplomaSpeech('Mia'),
    ...en.hud.fluffCheers,
    ...Object.values(en.challenges).flatMap((c) => [
      c.title,
      c.topic,
      c.brokenPrompt,
      c.spokenPhrase,
      c.fixCelebration,
    ]),
  ];

  const forbiddenUsPatterns = [/\bcolor(s)?\b/i, /\bcozy\b/i, /\bcandy\b/i, /\bawesome\b/i];
  for (const text of allStrings) {
    for (const pattern of forbiddenUsPatterns) {
      assert.equal(
        pattern.test(text),
        false,
        `Unexpected US spelling in British English copy: "${text}"`
      );
    }
  }

  assert.equal(/\b(beach|sand)\b/i.test(en.challenges[6].brokenPrompt), false);
  assert.equal(/fireworks|aurora|northern lights|night/i.test(en.challenges[6].fixCelebration), true);
});

test('classifyFluffSpeechMood selects Pixar acting mood accurately across EN, ES, and PT', () => {
  assert.equal(classifyFluffSpeechMood('Oh dear! Everything is mixed up!'), 'oops');
  assert.equal(classifyFluffSpeechMood('¡Ay no! Todo está mezclado.'), 'oops');
  assert.equal(classifyFluffSpeechMood('Ai não! Tudo está misturado!'), 'oops');

  assert.equal(classifyFluffSpeechMood('Hooray! A lovely green Christmas tree!'), 'celebrate');
  assert.equal(classifyFluffSpeechMood('¡Felicidades por un año estudiando!'), 'celebrate');
  assert.equal(classifyFluffSpeechMood('Oba! Parabéns por um ano estudando!'), 'celebrate');

  assert.equal(classifyFluffSpeechMood('Hee-hee! That tickles!'), 'playful');
});
