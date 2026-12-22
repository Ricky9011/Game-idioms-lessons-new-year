import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ENGLISH_ONLY_ROSTER_STORAGE_KEY,
  getLocale,
  GLOBAL_ROSTER_STORAGE_KEY,
  LOCALES,
  parseStudyLanguage,
  resolveAppEdition,
  STUDY_LANGUAGES,
  type StudyLanguage,
} from './index';
import {
  BAUBLE_COLOURS,
  COTTAGE_TOY_SPECS,
  DETECTIVE_CARD_SPECS,
  FAIRY_BULB_SPECS,
  GUIDE_FLUFF_SPECS,
  LIGHT_LEVEL_SPECS,
  PENGUIN_ACTION_SPECS,
  SCAVENGER_MISSION_SPECS,
  SILLY_TREE_ITEMS,
} from '../game/miniGames';

test('resolveAppEdition handles Global vs English-Only vs locked Spanish/Portuguese cleanly', () => {
  const globalEd = resolveAppEdition('');
  assert.equal(globalEd.edition, 'global');
  assert.equal(globalEd.lockedLanguage, null);
  assert.equal(globalEd.storageKey, GLOBAL_ROSTER_STORAGE_KEY);

  const wifeEd = resolveAppEdition('?mode=english');
  assert.equal(wifeEd.edition, 'single-language');
  assert.equal(wifeEd.lockedLanguage, 'en');
  assert.equal(wifeEd.initialLanguage, 'en');
  assert.equal(wifeEd.storageKey, ENGLISH_ONLY_ROSTER_STORAGE_KEY);
  assert.notEqual(wifeEd.storageKey, globalEd.storageKey);

  const envWifeEd = resolveAppEdition('', 'english-only');
  assert.equal(envWifeEd.edition, 'single-language');
  assert.equal(envWifeEd.lockedLanguage, 'en');

  const ptLocked = resolveAppEdition('?lang=pt&lock=1');
  assert.equal(ptLocked.edition, 'single-language');
  assert.equal(ptLocked.lockedLanguage, 'pt');
  assert.equal(ptLocked.initialLanguage, 'pt');

  assert.equal(parseStudyLanguage('es-419'), 'es');
  assert.equal(parseStudyLanguage('pt-BR'), 'pt');
  assert.equal(parseStudyLanguage('en-GB'), 'en');
  assert.equal(parseStudyLanguage('unknown'), null);
});

test('all 3 locales (es-419, pt-BR, en-GB) cover every game entity and contain zero Cyrillic', () => {
  assert.equal(STUDY_LANGUAGES.length, 3);
  const langs: StudyLanguage[] = ['es', 'pt', 'en'];

  for (const lang of langs) {
    const loc = LOCALES[lang];
    assert.ok(loc, `Missing locale for ${lang}`);
    assert.equal(loc.onboarding.videoBeats.length, 3);
    assert.equal(loc.defaultStudentNames.length, 4);

    for (const item of SILLY_TREE_ITEMS) {
      assert.ok(loc.challenge1.sillyItems[item.id].label.length > 0);
      assert.ok(loc.challenge1.sillyItems[item.id].countWord.length > 0);
    }
    for (const col of BAUBLE_COLOURS) {
      assert.ok(loc.challenge1.colors[col.id].name.length > 0);
    }
    assert.equal(loc.challenge2.cards.length, DETECTIVE_CARD_SPECS.length);
    for (let i = 0; i < DETECTIVE_CARD_SPECS.length; i++) {
      assert.equal(loc.challenge2.cards[i].id, DETECTIVE_CARD_SPECS[i].id);
      assert.equal(loc.challenge2.cards[i].answer, DETECTIVE_CARD_SPECS[i].expectedAnswer);
      assert.ok(loc.challenge2.cards[i].prompt.length > 0);
    }
    assert.equal(loc.challenge2.guideSteps.length, GUIDE_FLUFF_SPECS.length);
    for (let i = 0; i < GUIDE_FLUFF_SPECS.length; i++) {
      assert.equal(loc.challenge2.guideSteps[i].id, GUIDE_FLUFF_SPECS[i].id);
      assert.ok(loc.challenge2.guideSteps[i].wrongPrompt.length > 0);
    }
    for (const act of PENGUIN_ACTION_SPECS) {
      assert.ok(loc.challenge3.actions[act.id].label.length > 0);
      assert.ok(loc.challenge3.actions[act.id].chant(5).length > 0);
    }
    for (const toy of COTTAGE_TOY_SPECS) {
      assert.ok(loc.challenge4.toys[toy.id].length > 0);
    }
    assert.equal(loc.challenge5.missions.length, SCAVENGER_MISSION_SPECS.length);
    for (const bulb of FAIRY_BULB_SPECS) {
      assert.ok(loc.challenge6.bulbs[bulb.id].length > 0);
    }
    assert.equal(loc.challenge6.levels.length, LIGHT_LEVEL_SPECS.length);

    // Zero Russian/Cyrillic characters anywhere in JSON-serializable locale strings
    const serialized = JSON.stringify(loc);
    assert.equal(/[а-яА-ЯёЁ]/.test(serialized), false, `Cyrillic leaked in ${lang} locale`);
  }
});

test('grammatical agreement in Challenge 1 tree order & verb-accurate chants in Challenge 3', () => {
  const es = getLocale('es');
  const pt = getLocale('pt');
  const en = getLocale('en');

  // Challenge 1 singular vs plural agreement
  assert.equal(es.challenge1.formatTreeOrder(1, 'red'), '¡Pon una bola roja!');
  assert.equal(es.challenge1.formatTreeOrder(4, 'red'), '¡Pon cuatro bolas rojas!');
  assert.equal(pt.challenge1.formatTreeOrder(1, 'blue'), 'Coloque uma bolinha azul!');
  assert.equal(pt.challenge1.formatTreeOrder(3, 'gold'), 'Coloque três bolinhas douradas!');
  assert.equal(en.challenge1.formatTreeOrder(1, 'gold'), 'Put one gold bauble!');
  assert.equal(en.challenge1.formatTreeOrder(4, 'red'), 'Put four red baubles!');

  // Challenge 3 must NEVER produce illogical "Freeze 7 times!"
  assert.equal(/times/i.test(en.challenge3.actions.freeze.chant(7)), false);
  assert.equal(/veces/i.test(es.challenge3.actions.freeze.chant(7)), false);
  assert.equal(/vezes/i.test(pt.challenge3.actions.freeze.chant(7)), false);

  // Jump still counts repetitions cleanly (singular vs plural)
  assert.equal(en.challenge3.actions.jump.chant(1), 'Jump 1 time!');
  assert.equal(en.challenge3.actions.jump.chant(6), 'Jump 6 times!');
  assert.equal(es.challenge3.actions.jump.chant(1), '¡Salta 1 vez!');
  assert.equal(es.challenge3.actions.jump.chant(6), '¡Salta 6 veces!');
  assert.equal(pt.challenge3.actions.jump.chant(1), 'Pule 1 vez!');
  assert.equal(pt.challenge3.actions.jump.chant(6), 'Pule 6 vezes!');
});
