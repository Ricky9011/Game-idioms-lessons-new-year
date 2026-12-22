/**
 * Pure decoupled state engines for all 6 two-phase mini-games in Fluff's Magic Snow Globe.
 * Supports dynamic 1–4 participants, balanced 4-YES/4-NO Detective cards, 4 silly tree items,
 * 4 Guide Fluff steps, interactive What's Missing validation, and multilingual canonical voice routing.
 */

import type { CanonicalVoiceMap, LocaleBundle } from '../i18n/types';
import type {
  BulbColor,
  DetectiveCardId,
  GuideStepId,
  PenguinActionId,
  ScavengerMissionId,
  SillyTreeItemId,
  ToyId,
  TreeColorId,
} from '../types/snowGlobe';

export type MiniGamePhase = 'phaseA' | 'phaseB' | 'closure';

/* ==================== STUDENT TURN TRACKER ==================== */

export function advanceStudentTurn(currentIndex: number, totalStudents = 4): number {
  if (totalStudents <= 0) return 0;
  return (currentIndex + 1) % totalStudents;
}

export function getActiveStudentName(
  students: readonly string[],
  index: number,
  fallbackPrefix = 'Pupil'
): string {
  const safeIdx =
    students.length > 0 ? ((index % students.length) + students.length) % students.length : 0;
  const raw = students[safeIdx]?.trim();
  return raw && raw.length > 0 ? raw : `${fallbackPrefix} ${safeIdx + 1}`;
}

/* ==================== CHALLENGE 1: THE PINK BANANA TREE ==================== */

export interface SillyTreeItemMeta {
  id: SillyTreeItemId;
  count: number;
}

export interface BaubleColourMeta {
  id: TreeColorId;
  hex: string;
  rimHex: string;
  symbol: string;
}

export interface PlacedBauble {
  id: string;
  colour: TreeColorId;
  slotIndex: number;
}

/** 4 silly items so up to 4 participants each get a dedicated Phase A turn */
export const SILLY_TREE_ITEMS: readonly SillyTreeItemMeta[] = [
  { id: 'bananas', count: 3 },
  { id: 'socks', count: 2 },
  { id: 'boot', count: 1 },
  { id: 'apples', count: 4 },
] as const;

export const BAUBLE_COLOURS: readonly BaubleColourMeta[] = [
  { id: 'red', hex: '#ef4444', rimHex: '#fecaca', symbol: '★' },
  { id: 'blue', hex: '#38bdf8', rimHex: '#bae6fd', symbol: '❄' },
  { id: 'gold', hex: '#f59e0b', rimHex: '#fef08a', symbol: '✦' },
  { id: 'green', hex: '#22c55e', rimHex: '#bbf7d0', symbol: '♣' },
  { id: 'pink', hex: '#ec4899', rimHex: '#fbcfe8', symbol: '♥' },
  { id: 'purple', hex: '#a855f7', rimHex: '#e9d5ff', symbol: '♦' },
] as const;

/** 2 full rounds per participant (minimum 2 turns for 1 child, up to 8 turns for 4 children) */
export function getTreeTotalTurns(studentCount: number): number {
  const safe = Math.max(1, Math.min(4, Math.round(studentCount || 4)));
  return safe * 2;
}

export interface TreeGameState {
  phase: MiniGamePhase;
  removedSillyIds: SillyTreeItemId[];
  turnCount: number;
  diceValue: number | null; // 1..6
  selectedColour: TreeColorId | null;
  baubles: PlacedBauble[];
  starPlaced: boolean;
}

export function createTreeGameState(): TreeGameState {
  return {
    phase: 'phaseA',
    removedSillyIds: [],
    turnCount: 0,
    diceValue: null,
    selectedColour: null,
    baubles: [],
    starPlaced: false,
  };
}

export function removeSillyTreeItem(
  state: TreeGameState,
  itemId: SillyTreeItemId
): TreeGameState {
  if (state.removedSillyIds.includes(itemId)) return state;
  const nextRemoved = [...state.removedSillyIds, itemId];
  const allCleared = nextRemoved.length >= SILLY_TREE_ITEMS.length;
  return {
    ...state,
    removedSillyIds: nextRemoved,
    phase: allCleared ? 'phaseB' : 'phaseA',
  };
}

export function setTreeDiceRoll(state: TreeGameState, value: number): TreeGameState {
  const clamped = Math.max(1, Math.min(6, Math.round(value)));
  return {
    ...state,
    diceValue: clamped,
  };
}

export function selectTreeColour(
  state: TreeGameState,
  colour: TreeColorId
): TreeGameState {
  return {
    ...state,
    selectedColour: colour,
  };
}

export function placeTreeBaubles(
  state: TreeGameState,
  totalTurns = 8
): TreeGameState {
  if (!state.diceValue || !state.selectedColour) return state;
  const nextBaubles = [...state.baubles];
  for (let i = 0; i < state.diceValue; i++) {
    nextBaubles.push({
      id: `b-${state.turnCount}-${i}-${state.selectedColour}`,
      colour: state.selectedColour,
      slotIndex: nextBaubles.length,
    });
  }
  const nextTurn = state.turnCount + 1;
  return {
    ...state,
    baubles: nextBaubles,
    turnCount: nextTurn,
    diceValue: null,
    selectedColour: null,
    phase: nextTurn >= totalTurns ? 'closure' : 'phaseB',
  };
}

export function placeTreeStar(state: TreeGameState): TreeGameState {
  return {
    ...state,
    phase: 'closure',
    starPlaced: true,
  };
}

/* ==================== CHALLENGE 2: THE CARROT NOSE SWAP ==================== */

export interface DetectiveCardSpec {
  id: DetectiveCardId;
  expectedAnswer: 'yes' | 'no';
}

export interface GuideFluffStepSpec {
  id: GuideStepId;
  prop: 'carrot' | 'hat';
  correctTarget: 'nose' | 'head';
}

/** Balanced 4-NO / 4-YES interleaved deck so children must genuinely think on every card */
export const DETECTIVE_CARD_SPECS: readonly DetectiveCardSpec[] = [
  { id: 'cat-hat', expectedAnswer: 'no' },
  { id: 'teddy-mittens', expectedAnswer: 'yes' },
  { id: 'duck-tree', expectedAnswer: 'no' },
  { id: 'penguin-fish', expectedAnswer: 'yes' },
  { id: 'dog-carrot', expectedAnswer: 'no' },
  { id: 'tree-star', expectedAnswer: 'yes' },
  { id: 'rabbit-socks', expectedAnswer: 'no' },
  { id: 'snowman-scarf', expectedAnswer: 'yes' },
] as const;

/** 4 Guide Fluff steps so up to 4 participants each get a turn pointing on camera */
export const GUIDE_FLUFF_SPECS: readonly GuideFluffStepSpec[] = [
  { id: 'ear', prop: 'carrot', correctTarget: 'nose' },
  { id: 'foot', prop: 'hat', correctTarget: 'head' },
  { id: 'tummy', prop: 'carrot', correctTarget: 'nose' },
  { id: 'knee', prop: 'hat', correctTarget: 'head' },
] as const;

export interface SwapGameState {
  phase: MiniGamePhase;
  cardIndex: number;
  cardFeedback: 'idle' | 'correct' | 'try-again';
  guideStepIndex: number;
  guideAnswered: boolean;
  returnedToSnowman: boolean;
}

export function createSwapGameState(): SwapGameState {
  return {
    phase: 'phaseA',
    cardIndex: 0,
    cardFeedback: 'idle',
    guideStepIndex: 0,
    guideAnswered: false,
    returnedToSnowman: false,
  };
}

export function answerDetectiveCard(
  state: SwapGameState,
  answer: 'yes' | 'no'
): { state: SwapGameState; isCorrect: boolean; spec: DetectiveCardSpec } {
  const spec = DETECTIVE_CARD_SPECS[Math.min(state.cardIndex, DETECTIVE_CARD_SPECS.length - 1)];
  const isCorrect = answer === spec.expectedAnswer;
  return {
    state: {
      ...state,
      cardFeedback: isCorrect ? 'correct' : 'try-again',
    },
    isCorrect,
    spec,
  };
}

export function nextDetectiveCard(state: SwapGameState): SwapGameState {
  const nextIdx = state.cardIndex + 1;
  if (nextIdx >= DETECTIVE_CARD_SPECS.length) {
    return {
      ...state,
      phase: 'phaseB',
      cardFeedback: 'idle',
    };
  }
  return {
    ...state,
    cardIndex: nextIdx,
    cardFeedback: 'idle',
  };
}

export function answerGuideFluff(state: SwapGameState): SwapGameState {
  return {
    ...state,
    guideAnswered: true,
  };
}

export function nextGuideFluffStep(state: SwapGameState): SwapGameState {
  const nextIdx = state.guideStepIndex + 1;
  if (nextIdx >= GUIDE_FLUFF_SPECS.length) {
    return {
      ...state,
      phase: 'closure',
      guideAnswered: false,
    };
  }
  return {
    ...state,
    guideStepIndex: nextIdx,
    guideAnswered: false,
  };
}

/* ==================== CHALLENGE 3: BEACH PENGUINS (ACTIVE BREAK) ==================== */

export interface PenguinActionMeta {
  id: PenguinActionId;
  colour: string;
}

export const PENGUIN_ACTION_SPECS: readonly PenguinActionMeta[] = [
  { id: 'jump', colour: '#f59e0b' },
  { id: 'clap', colour: '#ec4899' },
  { id: 'run', colour: '#22c55e' },
  { id: 'swim', colour: '#38bdf8' },
  { id: 'spin', colour: '#a855f7' },
  { id: 'freeze', colour: '#60a5fa' },
] as const;

export function getPenguinTargetSpins(studentCount: number): number {
  const safe = Math.max(1, Math.min(4, Math.round(studentCount || 4)));
  return Math.max(4, safe * 2);
}

export interface PenguinGameState {
  phase: MiniGamePhase;
  warmedUpActions: PenguinActionId[];
  selectedAction: PenguinActionId | null;
  selectedNumber: number | null;
  completedSpins: number;
  wheelAngle: number;
  isFrozen: boolean;
}

export function createPenguinGameState(): PenguinGameState {
  return {
    phase: 'phaseA',
    warmedUpActions: [],
    selectedAction: null,
    selectedNumber: null,
    completedSpins: 0,
    wheelAngle: 0,
    isFrozen: false,
  };
}

export function markWarmupAction(
  state: PenguinGameState,
  actionId: PenguinActionId
): PenguinGameState {
  if (state.warmedUpActions.includes(actionId)) return state;
  return {
    ...state,
    warmedUpActions: [...state.warmedUpActions, actionId],
  };
}

export function applyWheelSpinResult(
  state: PenguinGameState,
  actionIndex: number,
  extraTurns = 3
): PenguinGameState {
  const len = PENGUIN_ACTION_SPECS.length;
  const safeIdx = ((actionIndex % len) + len) % len;
  const sliceDeg = 360 / len;
  const targetOffset = 360 - (safeIdx * sliceDeg + sliceDeg / 2);
  const baseFullTurns = Math.ceil(state.wheelAngle / 360) + extraTurns;
  const nextAngle = baseFullTurns * 360 + targetOffset;

  return {
    ...state,
    selectedAction: PENGUIN_ACTION_SPECS[safeIdx].id,
    selectedNumber: null,
    wheelAngle: nextAngle,
    isFrozen: false,
  };
}

export function selectPenguinNumber(state: PenguinGameState, num: number): PenguinGameState {
  const clamped = Math.max(1, Math.min(10, Math.round(num)));
  return {
    ...state,
    selectedNumber: clamped,
  };
}

export function completePenguinRound(
  state: PenguinGameState,
  targetSpins = 6
): PenguinGameState {
  const nextSpins = state.completedSpins + 1;
  return {
    ...state,
    completedSpins: nextSpins,
    selectedAction: null,
    selectedNumber: null,
    isFrozen: false,
    phase: nextSpins >= targetSpins ? 'closure' : 'phaseB',
  };
}

export function togglePenguinFreeze(state: PenguinGameState): PenguinGameState {
  return {
    ...state,
    isFrozen: !state.isFrozen,
  };
}

/* ==================== CHALLENGE 4: THE UPSIDE-DOWN COTTAGE ==================== */

export interface CottageToySpec {
  id: ToyId;
  xPct: number;
  yPct: number;
  accentHex: string;
}

export const COTTAGE_TOY_SPECS: readonly CottageToySpec[] = [
  { id: 'teddy', xPct: 18, yPct: 30, accentHex: '#d97706' },
  { id: 'robot', xPct: 44, yPct: 24, accentHex: '#38bdf8' },
  { id: 'ball', xPct: 76, yPct: 28, accentHex: '#ef4444' },
  { id: 'car', xPct: 24, yPct: 70, accentHex: '#fb7185' },
  { id: 'doll', xPct: 50, yPct: 68, accentHex: '#ec4899' },
  { id: 'train', xPct: 80, yPct: 72, accentHex: '#22c55e' },
  { id: 'present', xPct: 34, yPct: 48, accentHex: '#f59e0b' },
  { id: 'kite', xPct: 66, yPct: 46, accentHex: '#a855f7' },
] as const;

export const WHATS_MISSING_ROUNDS = 3;

export interface CottageGameState {
  phase: MiniGamePhase;
  foundToyIds: ToyId[];
  memoryLineup: ToyId[]; // 5 toys displayed
  hiddenToyId: ToyId | null;
  eyesClosed: boolean;
  missingRevealed: boolean;
  lastGuessToyId: ToyId | null;
  lastGuessCorrect: boolean | null;
  memoryRound: number; // 0..3
}

export function createCottageGameState(): CottageGameState {
  return {
    phase: 'phaseA',
    foundToyIds: [],
    memoryLineup: ['teddy', 'robot', 'ball', 'car', 'train'],
    hiddenToyId: null,
    eyesClosed: false,
    missingRevealed: false,
    lastGuessToyId: null,
    lastGuessCorrect: null,
    memoryRound: 0,
  };
}

export function discoverCottageToy(state: CottageGameState, toyId: ToyId): CottageGameState {
  if (state.foundToyIds.includes(toyId)) return state;
  return {
    ...state,
    foundToyIds: [...state.foundToyIds, toyId],
  };
}

export function enterCottageMemoryPhase(
  state: CottageGameState,
  seedOffset = 0
): CottageGameState {
  const pool = COTTAGE_TOY_SPECS.map((t) => t.id);
  const start = ((seedOffset % pool.length) + pool.length) % pool.length;
  const lineup: ToyId[] = [];
  for (let i = 0; i < 5; i++) {
    lineup.push(pool[(start + i) % pool.length]);
  }
  return {
    ...state,
    phase: 'phaseB',
    memoryLineup: lineup,
    hiddenToyId: null,
    eyesClosed: false,
    missingRevealed: false,
    lastGuessToyId: null,
    lastGuessCorrect: null,
  };
}

export function closeEyesAndHideToy(
  state: CottageGameState,
  hideIndex: number
): CottageGameState {
  if (state.memoryLineup.length === 0) return state;
  const safeIdx =
    ((hideIndex % state.memoryLineup.length) + state.memoryLineup.length) %
    state.memoryLineup.length;
  return {
    ...state,
    eyesClosed: true,
    hiddenToyId: state.memoryLineup[safeIdx],
    missingRevealed: false,
    lastGuessToyId: null,
    lastGuessCorrect: null,
  };
}

export function openEyesForGuess(state: CottageGameState): CottageGameState {
  return {
    ...state,
    eyesClosed: false,
  };
}

/** Interactive answer check when pupils guess which toy Fluff hid */
export function guessMissingToy(
  state: CottageGameState,
  guessedToyId: ToyId
): { state: CottageGameState; isCorrect: boolean } {
  if (!state.hiddenToyId || state.missingRevealed) {
    return { state, isCorrect: false };
  }
  const isCorrect = guessedToyId === state.hiddenToyId;
  if (isCorrect) {
    return {
      isCorrect: true,
      state: {
        ...state,
        missingRevealed: true,
        lastGuessToyId: guessedToyId,
        lastGuessCorrect: true,
        memoryRound: state.memoryRound + 1,
      },
    };
  }
  return {
    isCorrect: false,
    state: {
      ...state,
      lastGuessToyId: guessedToyId,
      lastGuessCorrect: false,
    },
  };
}

export function revealMissingToy(state: CottageGameState): CottageGameState {
  if (state.missingRevealed) return state;
  return {
    ...state,
    missingRevealed: true,
    lastGuessToyId: state.hiddenToyId,
    lastGuessCorrect: null,
    memoryRound: state.memoryRound + 1,
  };
}

/* ==================== CHALLENGE 5: CRAZY FLOATING WEATHER ==================== */

export interface ScavengerMissionSpec {
  id: ScavengerMissionId;
  colourHex: string;
}

export interface BlowRoundSpeedSpec {
  step: 1 | 2 | 3;
  fillSpeedPerTick: number;
}

export const SCAVENGER_MISSION_SPECS: readonly ScavengerMissionSpec[] = [
  { id: 'white', colourHex: '#f8fafc' },
  { id: 'toy', colourHex: '#f59e0b' },
  { id: 'blue', colourHex: '#38bdf8' },
  { id: 'small', colourHex: '#a855f7' },
] as const;

export const BLOW_ROUND_SPECS: readonly BlowRoundSpeedSpec[] = [
  { step: 1, fillSpeedPerTick: 6.5 },
  { step: 2, fillSpeedPerTick: 4.8 },
  { step: 3, fillSpeedPerTick: 3.6 },
] as const;

export interface SnowGameState {
  phase: MiniGamePhase;
  completedMissionIds: ScavengerMissionId[];
  chargePercent: number; // 0, 25, 50, 75, 100
  blowRoundIndex: number; // 0..2
  blowMeter: number; // 0..100
  poppedRoundCount: number; // 0..3
}

export function createSnowGameState(): SnowGameState {
  return {
    phase: 'phaseA',
    completedMissionIds: [],
    chargePercent: 0,
    blowRoundIndex: 0,
    blowMeter: 0,
    poppedRoundCount: 0,
  };
}

export function completeScavengerMission(
  state: SnowGameState,
  missionId: ScavengerMissionId
): SnowGameState {
  if (state.completedMissionIds.includes(missionId)) return state;
  const nextIds = [...state.completedMissionIds, missionId];
  const chargePercent = Math.min(100, nextIds.length * 25);
  return {
    ...state,
    completedMissionIds: nextIds,
    chargePercent,
    phase: chargePercent >= 100 ? 'phaseB' : 'phaseA',
  };
}

export function addBlowPower(
  state: SnowGameState,
  delta: number
): { state: SnowGameState; roundCompleted: boolean } {
  if (state.phase !== 'phaseB') {
    return { state, roundCompleted: false };
  }
  const nextMeter = Math.max(0, Math.min(100, state.blowMeter + delta));
  if (nextMeter >= 100) {
    const nextPopped = state.poppedRoundCount + 1;
    const allDone = nextPopped >= BLOW_ROUND_SPECS.length;
    return {
      roundCompleted: true,
      state: {
        ...state,
        blowMeter: allDone ? 100 : 0,
        poppedRoundCount: nextPopped,
        blowRoundIndex: allDone ? BLOW_ROUND_SPECS.length - 1 : nextPopped,
        phase: allDone ? 'closure' : 'phaseB',
      },
    };
  }
  return {
    roundCompleted: false,
    state: {
      ...state,
      blowMeter: nextMeter,
    },
  };
}

/* ==================== CHALLENGE 6: SUMMER SUN & BROKEN LIGHTS ==================== */

export interface FairyBulbSpec {
  id: BulbColor;
  number: number;
  hex: string;
  glowHex: string;
}

export interface LightSequenceSpec {
  level: 1 | 2 | 3 | 4;
  sequence: readonly BulbColor[];
  fluffMistakeStep: number;
  fluffWrongBulb: BulbColor;
}

export const FAIRY_BULB_SPECS: readonly FairyBulbSpec[] = [
  { id: 'red', number: 1, hex: '#ef4444', glowHex: 'rgba(239,68,68,0.65)' },
  { id: 'blue', number: 2, hex: '#38bdf8', glowHex: 'rgba(56,189,248,0.65)' },
  { id: 'yellow', number: 3, hex: '#facc15', glowHex: 'rgba(250,204,21,0.65)' },
  { id: 'green', number: 4, hex: '#22c55e', glowHex: 'rgba(34,197,94,0.65)' },
  { id: 'purple', number: 5, hex: '#a855f7', glowHex: 'rgba(168,85,247,0.65)' },
] as const;

export const LIGHT_LEVEL_SPECS: readonly LightSequenceSpec[] = [
  {
    level: 1,
    sequence: ['red', 'blue'],
    fluffMistakeStep: 1,
    fluffWrongBulb: 'yellow',
  },
  {
    level: 2,
    sequence: ['green', 'yellow', 'red'],
    fluffMistakeStep: 1,
    fluffWrongBulb: 'purple',
  },
  {
    level: 3,
    sequence: ['blue', 'purple', 'green', 'yellow'],
    fluffMistakeStep: 2,
    fluffWrongBulb: 'red',
  },
  {
    level: 4,
    sequence: ['red', 'yellow', 'blue', 'green', 'purple'],
    fluffMistakeStep: 3,
    fluffWrongBulb: 'yellow',
  },
] as const;

export interface LightsGameState {
  phase: MiniGamePhase;
  checkedBulbs: BulbColor[];
  levelIndex: number; // 0..3
  stepIndex: number;
  fluffMistakeActive: boolean;
  fluffMistakeShownForLevel: boolean;
  levelJustCleared: boolean;
}

export function createLightsGameState(): LightsGameState {
  return {
    phase: 'phaseA',
    checkedBulbs: [],
    levelIndex: 0,
    stepIndex: 0,
    fluffMistakeActive: false,
    fluffMistakeShownForLevel: false,
    levelJustCleared: false,
  };
}

export function checkBulbWarmup(state: LightsGameState, bulbId: BulbColor): LightsGameState {
  if (state.checkedBulbs.includes(bulbId)) return state;
  return {
    ...state,
    checkedBulbs: [...state.checkedBulbs, bulbId],
  };
}

export function startLightsLevels(state: LightsGameState): LightsGameState {
  return {
    ...state,
    phase: 'phaseB',
    levelIndex: 0,
    stepIndex: 0,
    fluffMistakeActive: false,
    fluffMistakeShownForLevel: false,
    levelJustCleared: false,
  };
}

export function tapSequenceBulb(
  state: LightsGameState,
  bulbId: BulbColor
): {
  state: LightsGameState;
  outcome: 'correct' | 'fluff-mistake' | 'level-cleared' | 'clicked-fluff-wrong' | 'wrong';
  expectedBulb: BulbColor;
  wrongMistakeBulb?: BulbColor;
} {
  const level = LIGHT_LEVEL_SPECS[Math.min(state.levelIndex, LIGHT_LEVEL_SPECS.length - 1)];
  const expected = level.sequence[state.stepIndex];

  if (state.fluffMistakeActive) {
    if (bulbId === expected) {
      const nextStep = state.stepIndex + 1;
      const cleared = nextStep >= level.sequence.length;
      return {
        outcome: cleared ? 'level-cleared' : 'correct',
        expectedBulb: expected,
        state: {
          ...state,
          stepIndex: nextStep,
          fluffMistakeActive: false,
          levelJustCleared: cleared,
        },
      };
    }
    if (bulbId === level.fluffWrongBulb) {
      return {
        outcome: 'clicked-fluff-wrong',
        expectedBulb: expected,
        wrongMistakeBulb: level.fluffWrongBulb,
        state,
      };
    }
    return { outcome: 'wrong', expectedBulb: expected, state };
  }

  if (bulbId !== expected) {
    return { outcome: 'wrong', expectedBulb: expected, state };
  }

  const nextStep = state.stepIndex + 1;
  const cleared = nextStep >= level.sequence.length;

  if (!cleared && !state.fluffMistakeShownForLevel && nextStep === level.fluffMistakeStep) {
    return {
      outcome: 'fluff-mistake',
      expectedBulb: level.sequence[nextStep],
      wrongMistakeBulb: level.fluffWrongBulb,
      state: {
        ...state,
        stepIndex: nextStep,
        fluffMistakeActive: true,
        fluffMistakeShownForLevel: true,
      },
    };
  }

  return {
    outcome: cleared ? 'level-cleared' : 'correct',
    expectedBulb: expected,
    state: {
      ...state,
      stepIndex: nextStep,
      levelJustCleared: cleared,
    },
  };
}

export function advanceLightsLevel(state: LightsGameState): LightsGameState {
  const nextLevel = state.levelIndex + 1;
  if (nextLevel >= LIGHT_LEVEL_SPECS.length) {
    return {
      ...state,
      phase: 'closure',
      levelJustCleared: false,
      fluffMistakeActive: false,
    };
  }
  return {
    ...state,
    levelIndex: nextLevel,
    stepIndex: 0,
    fluffMistakeActive: false,
    fluffMistakeShownForLevel: false,
    levelJustCleared: false,
  };
}

/* ==================== MULTILINGUAL CANONICAL PIXAR VOICE PICKER ==================== */

export function pickCanonicalVoiceKey(
  displayText: string,
  reaction: 'none' | 'celebrate' | 'giggle' | 'oops' = 'none'
): keyof CanonicalVoiceMap {
  const lower = displayText.toLowerCase();
  if (/\b(freeze|congelados|estátua)\b/.test(lower) && !/\b(unfreeze|descongel)\b/.test(lower)) {
    return 'freeze';
  }
  if (/close your eyes|cierren los ojos|fechem os olhos/.test(lower)) {
    return 'closeEyes';
  }
  if (/open your eyes|abran los ojos|abram os olhos|which toy is missing|qué juguete falta|qual brinquedo sumiu/.test(lower)) {
    return 'openEyes';
  }
  if (/star, please|estrella, por favor|estrela, por favor/.test(lower)) {
    return 'star';
  }
  if (/blow|soplen|soprem|nieve|neve|snow!/.test(lower)) {
    return 'snow';
  }
  if (/spin|ruleta|roleta/.test(lower)) {
    return 'spin';
  }
  if (/tell me no|díganme que no|me digam que não|silly mistake|por error|de propósito/.test(lower)) {
    return 'fluffWrong';
  }
  if (reaction === 'oops' || /try again|intenta|tente|not that|ese color no|não era essa/.test(lower)) {
    return 'wrongTry';
  }
  return 'greatJob';
}

export function pickCanonicalMiniGameVoice(
  locale: LocaleBundle,
  displayText: string,
  reaction: 'none' | 'celebrate' | 'giggle' | 'oops' = 'none'
): string {
  const key = pickCanonicalVoiceKey(displayText, reaction);
  return locale.canonicalVoices[key];
}
