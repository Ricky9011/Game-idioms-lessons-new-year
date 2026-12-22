import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addBlowPower,
  advanceLightsLevel,
  advanceStudentTurn,
  answerDetectiveCard,
  answerGuideFluff,
  applyWheelSpinResult,
  BLOW_ROUND_SPECS,
  checkBulbWarmup,
  closeEyesAndHideToy,
  completePenguinRound,
  completeScavengerMission,
  COTTAGE_TOY_SPECS,
  createCottageGameState,
  createLightsGameState,
  createPenguinGameState,
  createSnowGameState,
  createSwapGameState,
  createTreeGameState,
  DETECTIVE_CARD_SPECS,
  discoverCottageToy,
  enterCottageMemoryPhase,
  FAIRY_BULB_SPECS,
  getActiveStudentName,
  getPenguinTargetSpins,
  getTreeTotalTurns,
  GUIDE_FLUFF_SPECS,
  guessMissingToy,
  LIGHT_LEVEL_SPECS,
  markWarmupAction,
  nextDetectiveCard,
  nextGuideFluffStep,
  openEyesForGuess,
  PENGUIN_ACTION_SPECS,
  pickCanonicalMiniGameVoice,
  placeTreeBaubles,
  placeTreeStar,
  removeSillyTreeItem,
  revealMissingToy,
  SCAVENGER_MISSION_SPECS,
  selectPenguinNumber,
  selectTreeColour,
  setTreeDiceRoll,
  SILLY_TREE_ITEMS,
  startLightsLevels,
  tapSequenceBulb,
  togglePenguinFreeze,
} from './miniGames';
import { getLocale } from '../i18n';

test('student turn tracker cycles cleanly across 1..4 names with localized fallback', () => {
  const roster = ['Alex', 'Mia', 'Leo', 'Sofia'];
  assert.equal(getActiveStudentName(roster, 0), 'Alex');
  assert.equal(getActiveStudentName(roster, advanceStudentTurn(0, 4)), 'Mia');
  assert.equal(advanceStudentTurn(3, 4), 0);
  assert.equal(advanceStudentTurn(1, 2), 0);
  assert.equal(getActiveStudentName(['', 'Mia'], 0, 'Alumno'), 'Alumno 1');
});

test('Challenge 1 (Pink Banana Tree): clears all 4 silly items, runs dynamic turns, places star', () => {
  assert.equal(SILLY_TREE_ITEMS.length, 4);
  assert.equal(getTreeTotalTurns(1), 2);
  assert.equal(getTreeTotalTurns(2), 4);
  assert.equal(getTreeTotalTurns(3), 6);
  assert.equal(getTreeTotalTurns(4), 8);

  let state = createTreeGameState();
  assert.equal(state.phase, 'phaseA');

  state = removeSillyTreeItem(state, 'bananas');
  state = removeSillyTreeItem(state, 'socks');
  state = removeSillyTreeItem(state, 'boot');
  assert.equal(state.phase, 'phaseA');
  state = removeSillyTreeItem(state, 'apples');
  assert.equal(state.phase, 'phaseB');

  const totalTurns = getTreeTotalTurns(2); // 4 turns for 2 participants
  for (let t = 0; t < totalTurns; t++) {
    state = setTreeDiceRoll(state, (t % 6) + 1);
    state = selectTreeColour(state, 'blue');
    state = placeTreeBaubles(state, totalTurns);
  }
  assert.equal(state.phase, 'closure');
  assert.ok(state.baubles.length >= 4);

  state = placeTreeStar(state);
  assert.equal(state.starPlaced, true);
});

test('Challenge 2 (Carrot Nose Swap): balanced 4-YES / 4-NO detective cards + 4 Fluff guide steps', () => {
  assert.equal(DETECTIVE_CARD_SPECS.length, 8);
  const yesCount = DETECTIVE_CARD_SPECS.filter((c) => c.expectedAnswer === 'yes').length;
  const noCount = DETECTIVE_CARD_SPECS.filter((c) => c.expectedAnswer === 'no').length;
  assert.equal(yesCount, 4);
  assert.equal(noCount, 4);
  assert.equal(GUIDE_FLUFF_SPECS.length, 4);

  let state = createSwapGameState();

  // First card is cat-hat (expectedAnswer = 'no'), so 'yes' gives try-again
  const wrong = answerDetectiveCard(state, 'yes');
  assert.equal(wrong.isCorrect, false);
  assert.equal(wrong.state.cardFeedback, 'try-again');

  // Complete all 8 cards accurately
  for (const card of DETECTIVE_CARD_SPECS) {
    const res = answerDetectiveCard(state, card.expectedAnswer);
    assert.equal(res.isCorrect, true);
    state = nextDetectiveCard(res.state);
  }
  assert.equal(state.phase, 'phaseB');

  for (let i = 0; i < GUIDE_FLUFF_SPECS.length; i++) {
    state = answerGuideFluff(state);
    assert.equal(state.guideAnswered, true);
    state = nextGuideFluffStep(state);
  }
  assert.equal(state.phase, 'closure');
});

test('Challenge 3 (Beach Penguins): warm-up, action wheel + number + FREEZE toggle + dynamic spins', () => {
  assert.equal(getPenguinTargetSpins(1), 4);
  assert.equal(getPenguinTargetSpins(2), 4);
  assert.equal(getPenguinTargetSpins(3), 6);
  assert.equal(getPenguinTargetSpins(4), 8);

  let state = createPenguinGameState();
  for (const action of PENGUIN_ACTION_SPECS) {
    state = markWarmupAction(state, action.id);
  }
  assert.equal(state.warmedUpActions.length, 6);

  state = { ...state, phase: 'phaseB' };
  const targetSpins = getPenguinTargetSpins(2);
  for (let i = 0; i < targetSpins; i++) {
    state = applyWheelSpinResult(state, i);
    assert.ok(state.selectedAction !== null);
    state = selectPenguinNumber(state, 8);
    assert.equal(state.selectedNumber, 8);
    state = togglePenguinFreeze(state);
    assert.equal(state.isFrozen, true);
    state = togglePenguinFreeze(state);
    assert.equal(state.isFrozen, false);
    state = completePenguinRound(state, targetSpins);
  }
  assert.equal(state.phase, 'closure');
});

test('Challenge 4 (Upside-Down Cottage): 8 hidden toys + interactive What is Missing guess validation', () => {
  let state = createCottageGameState();
  for (const toy of COTTAGE_TOY_SPECS) {
    state = discoverCottageToy(state, toy.id);
  }
  assert.equal(state.foundToyIds.length, 8);

  state = enterCottageMemoryPhase(state, 0);
  assert.equal(state.phase, 'phaseB');
  assert.equal(state.memoryLineup.length, 5);

  state = closeEyesAndHideToy(state, 2);
  assert.equal(state.eyesClosed, true);
  assert.equal(state.hiddenToyId, state.memoryLineup[2]);

  state = openEyesForGuess(state);
  assert.equal(state.eyesClosed, false);

  // Wrong interactive guess keeps missingRevealed false
  const wrongToy = state.memoryLineup[0];
  const wrongRes = guessMissingToy(state, wrongToy);
  assert.equal(wrongRes.isCorrect, false);
  assert.equal(wrongRes.state.missingRevealed, false);
  assert.equal(wrongRes.state.lastGuessCorrect, false);
  assert.equal(wrongRes.state.memoryRound, 0);

  // Correct interactive guess reveals & increments round
  const rightRes = guessMissingToy(wrongRes.state, state.memoryLineup[2]);
  assert.equal(rightRes.isCorrect, true);
  assert.equal(rightRes.state.missingRevealed, true);
  assert.equal(rightRes.state.lastGuessCorrect, true);
  assert.equal(rightRes.state.memoryRound, 1);

  // Teacher Reveal fallback also works on a fresh round
  let round2 = closeEyesAndHideToy(rightRes.state, 1);
  round2 = openEyesForGuess(round2);
  round2 = revealMissingToy(round2);
  assert.equal(round2.missingRevealed, true);
  assert.equal(round2.memoryRound, 2);
});

test('Challenge 5 (Crazy Floating Weather): 4 scavenger hunts 0->100% + 3 blow rounds', () => {
  let state = createSnowGameState();
  for (const mission of SCAVENGER_MISSION_SPECS) {
    state = completeScavengerMission(state, mission.id);
  }
  assert.equal(state.chargePercent, 100);
  assert.equal(state.phase, 'phaseB');

  for (let r = 0; r < BLOW_ROUND_SPECS.length; r++) {
    const half = addBlowPower(state, 60);
    assert.equal(half.roundCompleted, false);
    const done = addBlowPower(half.state, 45);
    assert.equal(done.roundCompleted, true);
    state = done.state;
  }
  assert.equal(state.phase, 'closure');
  assert.equal(state.poppedRoundCount, 3);
});

test('Challenge 6 (Broken Lights): non-colliding Fluff mistake + clicked-fluff-wrong feedback', () => {
  for (const level of LIGHT_LEVEL_SPECS) {
    const expectedAtMistake = level.sequence[level.fluffMistakeStep];
    assert.notEqual(
      level.fluffWrongBulb,
      expectedAtMistake,
      `Level ${level.level} fluffWrongBulb must never equal expected bulb`
    );
  }

  let state = createLightsGameState();
  for (const bulb of FAIRY_BULB_SPECS) {
    state = checkBulbWarmup(state, bulb.id);
  }
  assert.equal(state.checkedBulbs.length, 5);

  state = startLightsLevels(state);
  assert.equal(state.phase, 'phaseB');

  for (const level of LIGHT_LEVEL_SPECS) {
    let sawFluffMistake = false;
    for (let step = 0; step < level.sequence.length; step++) {
      const target = level.sequence[step];
      if (state.fluffMistakeActive) {
        const wrongClick = tapSequenceBulb(state, level.fluffWrongBulb);
        assert.equal(wrongClick.outcome, 'clicked-fluff-wrong');
        assert.equal(wrongClick.state.fluffMistakeActive, true);
      }
      const res = tapSequenceBulb(state, target);
      if (res.outcome === 'fluff-mistake') {
        sawFluffMistake = true;
        assert.equal(res.state.fluffMistakeActive, true);
      }
      state = res.state;
    }
    assert.equal(sawFluffMistake, true, `Level ${level.level} must trigger Fluff's mistake`);
    assert.equal(state.levelJustCleared, true);
    state = advanceLightsLevel(state);
  }
  assert.equal(state.phase, 'closure');
});

test('pickCanonicalMiniGameVoice routes prompts cleanly across EN, ES, and PT', () => {
  const en = getLocale('en');
  const es = getLocale('es');
  const pt = getLocale('pt');

  assert.equal(
    pickCanonicalMiniGameVoice(en, 'FREEZE! Stand totally still like a snowman!', 'oops'),
    en.canonicalVoices.freeze
  );
  assert.equal(
    pickCanonicalMiniGameVoice(es, '¡CONGELADOS! ¡Como muñecos de nieve!', 'oops'),
    es.canonicalVoices.freeze
  );
  assert.equal(
    pickCanonicalMiniGameVoice(pt, 'ESTÁTUA! Fiquem paradinhos como bonecos de neve!', 'oops'),
    pt.canonicalVoices.freeze
  );
  assert.equal(
    pickCanonicalMiniGameVoice(es, '¡Cierren los ojos! ¡Sin espiar!', 'giggle'),
    es.canonicalVoices.closeEyes
  );
  assert.equal(
    pickCanonicalMiniGameVoice(pt, 'Fechem os olhos! Sem espiar!', 'giggle'),
    pt.canonicalVoices.closeEyes
  );
});
