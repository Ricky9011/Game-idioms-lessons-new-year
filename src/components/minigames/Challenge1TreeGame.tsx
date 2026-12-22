import React, { useMemo, useState } from 'react';
import { Dices, Sparkles, Star } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import {
  BAUBLE_COLOURS,
  createTreeGameState,
  getActiveStudentName,
  getTreeTotalTurns,
  placeTreeBaubles,
  placeTreeStar,
  removeSillyTreeItem,
  selectTreeColour,
  setTreeDiceRoll,
  SILLY_TREE_ITEMS,
} from '../../game/miniGames';
import type { SillyTreeItemId, TreeColorId } from '../../types/snowGlobe';
import { ChallengeOverlayShell, type MiniGameCommonProps } from './ChallengeOverlayShell';

const BAUBLE_SLOTS: ReadonlyArray<[number, number]> = [
  [120, 82], [100, 114], [140, 114], [86, 146], [120, 142], [154, 146],
  [74, 180], [106, 178], [138, 178], [166, 180], [66, 214], [96, 210],
  [124, 214], [150, 210], [176, 214], [84, 128], [152, 128], [118, 162],
  [92, 194], [148, 194], [112, 98], [130, 98], [78, 162], [160, 162],
  [104, 156], [134, 156], [82, 224], [118, 226], [158, 224], [120, 118],
];

export const Challenge1TreeGame: React.FC<MiniGameCommonProps> = ({
  locale,
  students,
  activeStudentIndex,
  onSelectStudent,
  onNextStudent,
  onFluffSpeak,
  onCompleteChallenge,
  onClose,
}) => {
  const [state, setState] = useState(createTreeGameState);
  const [rolling, setRolling] = useState(false);

  const c1 = locale.challenge1;
  const totalTurns = getTreeTotalTurns(students.length);
  const activeName = getActiveStudentName(
    students,
    activeStudentIndex,
    locale.onboarding.participantSingular
  );

  const currentOrderSentence = useMemo(() => {
    if (!state.diceValue || !state.selectedColour) return null;
    return c1.formatTreeOrder(state.diceValue, state.selectedColour);
  }, [state.diceValue, state.selectedColour, c1]);

  const handleRemoveSilly = (itemId: SillyTreeItemId) => {
    if (state.removedSillyIds.includes(itemId)) return;
    soundEngine.playPop();
    const next = removeSillyTreeItem(state, itemId);
    setState(next);
    onNextStudent();
    if (next.phase === 'phaseB') {
      onFluffSpeak(c1.phaseADoneSpeech, 'celebrate');
    } else {
      onFluffSpeak(c1.byeSpeech(c1.sillyItems[itemId].label), 'giggle');
    }
  };

  const handleRollDice = () => {
    soundEngine.playDiceRoll();
    setRolling(true);
    const rolled = Math.floor(Math.random() * 6) + 1;
    window.setTimeout(() => {
      setRolling(false);
      setState((prev) => setTreeDiceRoll(prev, rolled));
      onFluffSpeak(`${activeName}: ${rolled}! ${c1.step2PickColour}`, 'none');
    }, 280);
  };

  const handlePickColour = (colourId: TreeColorId) => {
    soundEngine.playSparkle();
    setState((prev) => selectTreeColour(prev, colourId));
  };

  const handlePlaceBaubles = () => {
    if (!state.diceValue || !state.selectedColour || !currentOrderSentence) return;
    soundEngine.playFix();
    const next = placeTreeBaubles(state, totalTurns);
    setState(next);
    onNextStudent();
    if (next.phase === 'closure') {
      onFluffSpeak(locale.canonicalVoices.star, 'celebrate');
    } else {
      onFluffSpeak(c1.baublesPlacedSpeech(currentOrderSentence), 'celebrate');
    }
  };

  const handlePlaceStar = () => {
    soundEngine.playFanfare();
    setState((prev) => placeTreeStar(prev));
    onFluffSpeak(locale.challenges[1].fixCelebration, 'celebrate');
    window.setTimeout(() => {
      onCompleteChallenge();
    }, 600);
  };

  const isTreeGreen = state.phase !== 'phaseA';

  return (
    <ChallengeOverlayShell
      locale={locale}
      challengeId={1}
      phase={state.phase}
      phaseALabel={c1.phaseATitle}
      phaseBLabel={c1.phaseBTitle}
      closureLabel={c1.starChant.replace(/[“”]/g, '')}
      onJumpPhase={(phase) => setState((prev) => ({ ...prev, phase }))}
      students={students}
      activeStudentIndex={activeStudentIndex}
      onSelectStudent={onSelectStudent}
      onNextStudent={onNextStudent}
      promptToSpeak={
        state.phase === 'phaseA'
          ? c1.phaseAInstruction
          : state.phase === 'phaseB'
            ? currentOrderSentence ?? c1.phaseBInstruction
            : locale.canonicalVoices.star
      }
      onRepeatPrompt={() => {
        if (state.phase === 'phaseA') {
          onFluffSpeak(locale.challenges[1].brokenPrompt, 'oops');
        } else if (state.phase === 'phaseB') {
          onFluffSpeak(currentOrderSentence ?? c1.phaseADoneSpeech, 'none');
        } else {
          onFluffSpeak(locale.canonicalVoices.star, 'celebrate');
        }
      }}
      onFixNow={onCompleteChallenge}
      onClose={onClose}
    >
      <div className="grid h-full grid-cols-1 items-center gap-4 md:grid-cols-[260px_1fr] lg:grid-cols-[360px_1fr] lg:gap-6">
        {/* Interactive Tree Canvas Preview */}
        <div className="relative mx-auto flex h-[320px] w-full max-w-[260px] flex-col items-center justify-center rounded-2xl border border-amber-200/20 bg-gradient-to-b from-[#231a3d] to-[#141024] p-3 lg:h-[470px] lg:max-w-[360px]">
          <svg viewBox="0 0 240 270" className="h-full w-full overflow-visible">
            <rect x="104" y="218" width="32" height="36" rx="6" fill="#7c4a21" />
            <polygon
              points="120,38 56,122 184,122"
              fill={isTreeGreen ? '#22c55e' : '#f472b6'}
              stroke={isTreeGreen ? '#15803d' : '#be185d'}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <polygon
              points="120,86 44,178 196,178"
              fill={isTreeGreen ? '#16a34a' : '#ec4899'}
              stroke={isTreeGreen ? '#166534' : '#9d174d'}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <polygon
              points="120,132 32,226 208,226"
              fill={isTreeGreen ? '#15803d' : '#db2777'}
              stroke={isTreeGreen ? '#14532d' : '#831843'}
              strokeWidth="3"
              strokeLinejoin="round"
            />

            {/* 4 Silly Objects on the Pink Tree */}
            {!state.removedSillyIds.includes('bananas') && (
              <g>
                <path d="M84,116 Q98,104 108,120 Q95,124 84,116 Z" fill="#fde047" stroke="#a16207" strokeWidth="2" />
                <path d="M126,144 Q142,130 152,148 Q138,154 126,144 Z" fill="#fde047" stroke="#a16207" strokeWidth="2" />
                <path d="M74,186 Q90,174 100,192 Q86,196 74,186 Z" fill="#fde047" stroke="#a16207" strokeWidth="2" />
              </g>
            )}
            {!state.removedSillyIds.includes('socks') && (
              <g>
                <path d="M138,102 h12 v18 l10,4 v8 h-22 z" fill="#38bdf8" stroke="#fff" strokeWidth="2" />
                <path d="M98,162 h12 v18 l10,4 v8 h-22 z" fill="#fb7185" stroke="#fff" strokeWidth="2" />
              </g>
            )}
            {!state.removedSillyIds.includes('boot') && (
              <g transform="translate(132, 184)">
                <path d="M0,0 h16 v24 l14,4 v10 h-30 z" fill="#92400e" stroke="#451a03" strokeWidth="2.2" />
              </g>
            )}
            {!state.removedSillyIds.includes('apples') && (
              <g>
                {[
                  [114, 84],
                  [78, 152],
                  [164, 166],
                  [66, 208],
                ].map(([cx, cy], idx) => (
                  <g key={idx}>
                    <circle cx={cx} cy={cy} r="8.5" fill="#84cc16" stroke="#365314" strokeWidth="2" />
                    <path d={`M${cx},${cy - 8} L${cx + 2},${cy - 13}`} stroke="#78350f" strokeWidth="2" />
                  </g>
                ))}
              </g>
            )}

            {/* Phase B Placed Baubles */}
            {state.baubles.map((b, i) => {
              const slot = BAUBLE_SLOTS[i % BAUBLE_SLOTS.length];
              const col = BAUBLE_COLOURS.find((c) => c.id === b.colour) ?? BAUBLE_COLOURS[0];
              return (
                <g key={b.id}>
                  <circle cx={slot[0]} cy={slot[1]} r="9.5" fill={col.hex} stroke={col.rimHex} strokeWidth="2" />
                  <text
                    x={slot[0]}
                    y={slot[1] + 3.5}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#ffffff"
                    fontWeight="700"
                  >
                    {col.symbol}
                  </text>
                </g>
              );
            })}

            {state.starPlaced && (
              <polygon
                points="120,6 127,24 146,24 131,35 137,53 120,42 103,53 109,35 94,24 113,24"
                fill="#facc15"
                stroke="#fef9c3"
                strokeWidth="2.5"
                className="animate-star-pulse"
              />
            )}
          </svg>
          <span className="mt-1 text-xs font-bold text-amber-200/90 lg:text-base">
            {state.phase === 'phaseA'
              ? c1.removedCount(state.removedSillyIds.length, SILLY_TREE_ITEMS.length)
              : `${state.baubles.length}`}
          </span>
        </div>

        {/* Right Interactive Controls */}
        <div className="flex flex-col gap-3.5 lg:gap-5">
          {state.phase === 'phaseA' && (
            <>
              <div className="rounded-2xl border border-amber-200/20 bg-white/6 p-3.5 lg:p-5">
                <p className="text-xs font-extrabold tracking-wide text-amber-300 uppercase lg:text-sm">
                  {c1.phaseATitle}
                </p>
                <p className="mt-1.5 text-sm text-amber-50 lg:text-xl">
                  <strong className="text-teal-300">{activeName}</strong> · {c1.phaseAInstruction}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:gap-3.5">
                {SILLY_TREE_ITEMS.map((item) => {
                  const removed = state.removedSillyIds.includes(item.id);
                  const copy = c1.sillyItems[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={removed}
                      onClick={() => handleRemoveSilly(item.id)}
                      className={`flex min-h-[76px] cursor-pointer flex-col justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-left transition-all lg:min-h-[108px] lg:px-5 ${
                        removed
                          ? 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200/60 line-through'
                          : 'border-amber-300/40 bg-white/10 text-white hover:bg-amber-400/20 active:scale-[0.98]'
                      }`}
                    >
                      <div className="font-display text-lg font-bold lg:text-2xl">{copy.label}</div>
                      <div className="text-xs text-amber-200/95 lg:text-base">“{copy.countWord}”</div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {state.phase === 'phaseB' && (
            <>
              <div className="flex items-center justify-between rounded-2xl border border-amber-200/20 bg-white/6 px-4 py-3 lg:px-5 lg:py-4">
                <div>
                  <p className="text-xs font-extrabold tracking-wide text-amber-300 uppercase lg:text-sm">
                    {c1.phaseBTitle}
                  </p>
                  <p className="mt-0.5 text-sm text-amber-50 lg:text-lg">
                    <strong className="text-teal-300">{activeName}</strong> · {c1.phaseBInstruction}
                  </p>
                </div>
                <span className="font-display shrink-0 rounded-xl bg-amber-400/20 px-3 py-1.5 text-xs font-bold text-amber-200 tabular-nums lg:text-base">
                  {c1.turnsCount(state.turnCount, totalTurns)}
                </span>
              </div>

              {/* Step 1: Roll Dice */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleRollDice}
                  className="font-display inline-flex min-h-[52px] cursor-pointer items-center gap-2 rounded-2xl bg-amber-400 px-5 py-2.5 text-lg font-bold text-[#1e1208] shadow-md transition-transform hover:scale-[1.03] hover:bg-amber-300 active:scale-95 lg:min-h-[60px] lg:px-6 lg:text-xl"
                >
                  <Dices className={`h-6 w-6 ${rolling ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>{rolling ? c1.rollingBtn : c1.rollDiceBtn}</span>
                </button>

                <div className="flex items-center gap-1.5" aria-label={c1.step1RollDice}>
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-pressed={state.diceValue === n}
                      onClick={() => {
                        soundEngine.playSparkle();
                        setState((prev) => setTreeDiceRoll(prev, n));
                      }}
                      className={`font-display flex h-12 w-10 cursor-pointer items-center justify-center rounded-xl border-2 text-lg font-bold transition-all lg:h-14 lg:w-12 lg:text-2xl ${
                        state.diceValue === n
                          ? 'scale-105 border-amber-200 bg-amber-400 text-[#1e1208]'
                          : 'border-white/20 bg-white/8 text-amber-100 hover:bg-white/18'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 2: Pick Colour */}
              <div className="grid grid-cols-3 gap-2.5 lg:gap-3.5">
                {BAUBLE_COLOURS.map((col) => {
                  const selected = state.selectedColour === col.id;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handlePickColour(col.id)}
                      className={`flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 px-3 py-2 text-base font-bold transition-all lg:min-h-[66px] lg:text-xl ${
                        selected
                          ? 'scale-[1.03] border-white ring-2 ring-amber-300'
                          : 'border-white/25 opacity-95 hover:opacity-100'
                      }`}
                      style={{
                        backgroundColor: col.hex,
                        color: col.id === 'gold' ? '#1e1208' : '#ffffff',
                      }}
                    >
                      <span aria-hidden="true">{col.symbol}</span>
                      <span>{c1.colors[col.id].name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Step 3: Spoken Order Banner & Place Action */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-teal-300/40 bg-teal-500/14 px-5 py-3.5 lg:py-4">
                <div>
                  <span className="text-xs font-extrabold tracking-wide text-teal-200 uppercase">
                    {c1.sayOrderLabel}
                  </span>
                  <p className="font-display text-xl font-bold text-white lg:text-3xl">
                    {currentOrderSentence ?? c1.waitingRollHint}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!currentOrderSentence || !state.diceValue}
                  onClick={handlePlaceBaubles}
                  className="font-display inline-flex min-h-[52px] cursor-pointer items-center gap-2 rounded-2xl bg-emerald-500 px-6 py-2.5 text-lg font-bold text-white shadow-md transition-all hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-45 lg:min-h-[58px] lg:text-xl"
                >
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                  <span>{c1.placeBaublesBtn(state.diceValue ?? 1)}</span>
                </button>
              </div>
            </>
          )}

          {state.phase === 'closure' && (
            <div className="flex flex-col items-center gap-5 rounded-2xl border-2 border-amber-300/45 bg-gradient-to-b from-amber-500/15 to-amber-500/5 p-6 text-center lg:p-8">
              <p className="max-w-lg text-base text-amber-100/95 lg:text-xl">{c1.starPrompt}</p>
              <h3 className="font-display text-3xl font-bold text-white lg:text-5xl">
                {c1.starChant}
              </h3>
              <button
                type="button"
                onClick={handlePlaceStar}
                className="font-display inline-flex min-h-[60px] cursor-pointer items-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-300 px-8 py-3.5 text-xl font-bold text-[#1e1208] shadow-[0_10px_28px_rgba(251,191,36,0.45)] transition-transform hover:scale-105 lg:min-h-[68px] lg:text-2xl"
              >
                <Star className="h-7 w-7 fill-amber-700" aria-hidden="true" />
                <span>{c1.starButton}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </ChallengeOverlayShell>
  );
};
