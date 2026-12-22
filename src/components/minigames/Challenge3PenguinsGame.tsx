import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Play, RotateCw, Snowflake, Sparkles } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import {
  applyWheelSpinResult,
  completePenguinRound,
  createPenguinGameState,
  getActiveStudentName,
  getPenguinTargetSpins,
  markWarmupAction,
  PENGUIN_ACTION_SPECS,
  selectPenguinNumber,
  togglePenguinFreeze,
} from '../../game/miniGames';
import type { PenguinActionId } from '../../types/snowGlobe';
import { ChallengeOverlayShell, type MiniGameCommonProps } from './ChallengeOverlayShell';

export const Challenge3PenguinsGame: React.FC<MiniGameCommonProps> = ({
  locale,
  students,
  activeStudentIndex,
  onSelectStudent,
  onNextStudent,
  onFluffSpeak,
  onCompleteChallenge,
  onClose,
  onSetFreezeEffect,
}) => {
  const [state, setState] = useState(createPenguinGameState);
  const [spinning, setSpinning] = useState(false);

  const c3 = locale.challenge3;
  const targetSpins = getPenguinTargetSpins(students.length);
  const activeName = getActiveStudentName(
    students,
    activeStudentIndex,
    locale.onboarding.participantSingular
  );
  const activeAction = state.selectedAction ? c3.actions[state.selectedAction] : null;

  useEffect(() => {
    return () => {
      onSetFreezeEffect?.(false);
    };
  }, [onSetFreezeEffect]);

  const handleWarmupTap = (actionId: PenguinActionId) => {
    const action = c3.actions[actionId];
    soundEngine.playSparkle();
    setState((prev) => markWarmupAction(prev, actionId));
    onFluffSpeak(`${action.label}! ${action.mimeCue}`, 'giggle');
  };

  const handleSpinWheel = () => {
    if (spinning) return;
    setSpinning(true);
    onSetFreezeEffect?.(false);
    soundEngine.playWheelTick();
    window.setTimeout(() => soundEngine.playWheelTick(), 240);
    window.setTimeout(() => soundEngine.playWheelTick(), 520);

    const nextIdx = Math.floor(Math.random() * PENGUIN_ACTION_SPECS.length);
    setState((prev) => applyWheelSpinResult(prev, nextIdx, 3));

    window.setTimeout(() => {
      setSpinning(false);
      soundEngine.playFix();
      const landed = c3.actions[PENGUIN_ACTION_SPECS[nextIdx].id];
      onFluffSpeak(`${landed.label}! ${activeName}, ${c3.step2PickNumber}`, 'celebrate');
    }, 950);
  };

  const handlePickNumber = (num: number) => {
    if (!activeAction) return;
    soundEngine.playPop();
    setState((prev) => selectPenguinNumber(prev, num));
    onFluffSpeak(activeAction.summary(num), 'celebrate');
  };

  const handleToggleFreeze = () => {
    const next = togglePenguinFreeze(state);
    setState(next);
    onSetFreezeEffect?.(next.isFrozen);
    if (next.isFrozen) {
      soundEngine.playFreeze();
      onFluffSpeak(c3.freezeSpeech, 'oops');
    } else {
      soundEngine.playSparkle();
      onFluffSpeak(c3.unfreezeSpeech, 'celebrate');
    }
  };

  const handleDoneRound = () => {
    onSetFreezeEffect?.(false);
    const next = completePenguinRound(state, targetSpins);
    setState(next);
    onNextStudent();
    if (next.phase === 'closure') {
      onFluffSpeak(locale.challenges[3].spokenPhrase, 'celebrate');
    }
  };

  const sliceAngle = 360 / PENGUIN_ACTION_SPECS.length;

  return (
    <ChallengeOverlayShell
      locale={locale}
      challengeId={3}
      phase={state.phase}
      phaseALabel={c3.phaseATitle}
      phaseBLabel={c3.phaseBTitle}
      closureLabel={locale.challenges[3].shortTitle}
      onJumpPhase={(phase) => {
        onSetFreezeEffect?.(false);
        setState((prev) => ({ ...prev, phase, isFrozen: false }));
      }}
      students={students}
      activeStudentIndex={activeStudentIndex}
      onSelectStudent={onSelectStudent}
      onNextStudent={onNextStudent}
      frosted={state.isFrozen}
      promptToSpeak={
        state.phase === 'phaseA'
          ? c3.phaseAInstruction
          : state.phase === 'phaseB'
            ? activeAction && state.selectedNumber
              ? activeAction.summary(state.selectedNumber)
              : locale.canonicalVoices.spin
            : locale.challenges[3].spokenPhrase
      }
      onRepeatPrompt={() => {
        if (state.phase === 'phaseA') {
          onFluffSpeak(c3.phaseADoneSpeech, 'giggle');
        } else if (state.phase === 'phaseB') {
          if (activeAction && state.selectedNumber) {
            onFluffSpeak(activeAction.summary(state.selectedNumber), 'celebrate');
          } else {
            onFluffSpeak(locale.canonicalVoices.spin, 'none');
          }
        } else {
          onFluffSpeak(locale.challenges[3].spokenPhrase, 'celebrate');
        }
      }}
      onFixNow={() => {
        onSetFreezeEffect?.(false);
        onCompleteChallenge();
      }}
      onClose={() => {
        onSetFreezeEffect?.(false);
        onClose();
      }}
    >
      {state.isFrozen && (
        <div
          data-testid="penguin-freeze-banner"
          className="animate-bubble-pop mb-3 flex items-center justify-between gap-3 rounded-2xl border-2 border-sky-200 bg-sky-500/30 px-4 py-2.5 text-sky-50 shadow-[0_0_24px_rgba(56,189,248,0.45)]"
        >
          <div className="flex items-center gap-2">
            <Snowflake className="h-6 w-6 animate-spin text-sky-200" aria-hidden="true" />
            <div>
              <p className="font-display text-lg font-bold tracking-wide">{c3.frozenTitle}</p>
              <p className="text-xs text-sky-100">{c3.frozenSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleToggleFreeze}
            className="font-display min-h-[40px] cursor-pointer rounded-xl bg-white px-4 py-1.5 text-sm font-bold text-sky-950 hover:bg-sky-100"
          >
            {c3.unfreezeBtn}
          </button>
        </div>
      )}

      {state.phase === 'phaseA' && (
        <div className="flex flex-col gap-4 lg:gap-5">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200/20 bg-white/6 px-4 py-3 lg:px-5 lg:py-4">
            <div>
              <p className="text-xs font-extrabold tracking-wide text-amber-300 uppercase lg:text-sm">
                {c3.phaseATitle} · {c3.warmUpProgress(state.warmedUpActions.length, PENGUIN_ACTION_SPECS.length)}
              </p>
              <p className="mt-0.5 text-sm text-amber-50 lg:text-xl">{c3.phaseAInstruction}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setState((prev) => ({ ...prev, phase: 'phaseB' }));
                onFluffSpeak(locale.canonicalVoices.spin, 'celebrate');
              }}
              className="font-display inline-flex min-h-[46px] shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-[#1e1208] hover:bg-amber-300 lg:min-h-[52px] lg:px-5 lg:text-lg"
            >
              <span>{c3.startWheelBtn}</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:gap-4">
            {PENGUIN_ACTION_SPECS.map((spec) => {
              const action = c3.actions[spec.id];
              const done = state.warmedUpActions.includes(spec.id);
              return (
                <button
                  key={spec.id}
                  type="button"
                  onClick={() => handleWarmupTap(spec.id)}
                  className={`flex min-h-[106px] cursor-pointer flex-col items-start justify-between rounded-2xl border-2 p-4 text-left transition-transform hover:scale-[1.02] active:scale-95 lg:min-h-[152px] lg:p-5 ${
                    done
                      ? 'border-emerald-300/65 bg-emerald-500/18'
                      : 'border-white/20 bg-white/8 hover:bg-white/14'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span
                      className="font-display text-2xl font-bold lg:text-3xl"
                      style={{ color: spec.colour }}
                    >
                      {action.label}
                    </span>
                    {done && <Check className="h-5 w-5 text-emerald-300 lg:h-6 lg:w-6" aria-hidden="true" />}
                  </div>
                  <p className="text-xs leading-snug text-amber-100/90 lg:text-base">{action.mimeCue}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {state.phase === 'phaseB' && (
        <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-[240px_1fr] lg:grid-cols-[355px_1fr] lg:gap-7">
          <div className="relative mx-auto flex flex-col items-center gap-3">
            <div
              aria-hidden="true"
              className="z-10 -mb-3 h-0 w-0 border-x-[12px] border-t-[20px] border-x-transparent border-t-amber-300 drop-shadow lg:border-x-[15px] lg:border-t-[24px]"
            />
            <div className="relative h-[222px] w-[222px] rounded-full border-4 border-amber-200/85 shadow-[0_12px_30px_rgba(0,0,0,0.5)] lg:h-[330px] lg:w-[330px]">
              <svg
                viewBox="0 0 200 200"
                className="h-full w-full"
                style={{
                  transform: `rotate(${state.wheelAngle}deg)`,
                  transition: 'transform 0.95s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {PENGUIN_ACTION_SPECS.map((spec, idx) => {
                  const action = c3.actions[spec.id];
                  const startRad = ((idx * sliceAngle - 90) * Math.PI) / 180;
                  const endRad = (((idx + 1) * sliceAngle - 90) * Math.PI) / 180;
                  const x1 = 100 + 96 * Math.cos(startRad);
                  const y1 = 100 + 96 * Math.sin(startRad);
                  const x2 = 100 + 96 * Math.cos(endRad);
                  const y2 = 100 + 96 * Math.sin(endRad);
                  const midAngle = idx * sliceAngle + sliceAngle / 2;
                  return (
                    <g key={spec.id}>
                      <path
                        d={`M 100 100 L ${x1} ${y1} A 96 96 0 0 1 ${x2} ${y2} Z`}
                        fill={spec.colour}
                        stroke="#1c1528"
                        strokeWidth="2.5"
                      />
                      <text
                        x="100"
                        y="42"
                        textAnchor="middle"
                        fill="#111827"
                        fontSize={action.label.length > 8 ? '11' : '13'}
                        fontWeight="800"
                        fontFamily="Fredoka, sans-serif"
                        transform={`rotate(${midAngle} 100 100)`}
                      >
                        {action.label}
                      </text>
                    </g>
                  );
                })}
                <circle cx="100" cy="100" r="18" fill="#1c1528" stroke="#fde68a" strokeWidth="3" />
              </svg>
            </div>
            <div className="flex w-full gap-2.5">
              <button
                type="button"
                disabled={spinning}
                onClick={handleSpinWheel}
                className="font-display inline-flex min-h-[50px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-amber-400 px-4 py-2.5 text-lg font-bold text-[#1e1208] shadow-md hover:bg-amber-300 disabled:opacity-60 lg:min-h-[58px] lg:text-xl"
              >
                <RotateCw className={`h-5 w-5 ${spinning ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{spinning ? c3.spinningBtn : c3.spinBtn}</span>
              </button>
              <button
                type="button"
                aria-pressed={state.isFrozen}
                onClick={handleToggleFreeze}
                className={`font-display inline-flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 px-4 py-2.5 text-base font-bold transition-colors lg:min-h-[58px] lg:px-5 lg:text-lg ${
                  state.isFrozen
                    ? 'border-white bg-sky-400 text-sky-950'
                    : 'border-sky-300/60 bg-sky-600 text-white hover:bg-sky-500'
                }`}
              >
                <Snowflake className="h-5 w-5" aria-hidden="true" />
                <span>{c3.freezeBtn}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3.5 lg:gap-5">
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-200/20 bg-white/6 px-4 py-3 lg:px-5 lg:py-4">
              <p className="text-sm text-amber-50 lg:text-xl">
                <strong className="text-teal-300">{activeName}</strong> · {c3.phaseBInstruction}
              </p>
              <span className="font-display shrink-0 rounded-xl bg-amber-400/20 px-3 py-1.5 text-xs font-bold text-amber-200 tabular-nums lg:text-base">
                {c3.spinsProgress(state.completedSpins, targetSpins)}
              </span>
            </div>

            <div>
              <p className="mb-2 text-xs font-extrabold tracking-wide text-amber-200/85 uppercase lg:text-sm">
                {c3.step2PickNumber}
              </p>
              <div className="grid grid-cols-5 gap-2 lg:gap-3">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                  <button
                    key={num}
                    type="button"
                    disabled={!activeAction}
                    aria-pressed={state.selectedNumber === num}
                    onClick={() => handlePickNumber(num)}
                    className={`font-display min-h-[50px] cursor-pointer rounded-2xl border-2 text-xl font-bold transition-all disabled:cursor-not-allowed disabled:opacity-40 lg:min-h-[68px] lg:text-3xl ${
                      state.selectedNumber === num
                        ? 'scale-105 border-amber-200 bg-amber-400 text-[#1e1208]'
                        : 'border-white/20 bg-white/8 text-white hover:bg-white/18'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            {/* Verb-accurate localized chant banner (no more "Freeze 7 times!") */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-teal-300/40 bg-teal-500/14 px-5 py-3.5 lg:py-4">
              <div>
                <span className="text-xs font-extrabold tracking-wide text-teal-200 uppercase">
                  {c3.step1Spin}
                </span>
                <p className="font-display text-xl font-bold text-white lg:text-3xl">
                  {activeAction && state.selectedNumber
                    ? activeAction.chant(state.selectedNumber)
                    : activeAction
                      ? `${activeAction.label}! ${c3.step2PickNumber}`
                      : c3.spinBtn}
                </p>
              </div>
              <button
                type="button"
                disabled={!activeAction}
                onClick={handleDoneRound}
                className="font-display inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-2.5 text-base font-bold text-white hover:bg-emerald-400 disabled:opacity-40 lg:min-h-[56px] lg:px-6 lg:text-lg"
              >
                <Play className="h-5 w-5" aria-hidden="true" />
                <span>{c3.roundDoneBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {state.phase === 'closure' && (
        <div className="flex flex-col items-center gap-5 rounded-2xl border-2 border-sky-300/45 bg-gradient-to-b from-sky-500/15 to-amber-500/5 p-7 text-center lg:p-10">
          <p className="max-w-xl text-base text-amber-100/95 lg:text-xl">{c3.winterPrompt}</p>
          <h3 className="font-display text-3xl font-bold text-white lg:text-5xl">
            {c3.winterChant}
          </h3>
          <button
            type="button"
            onClick={() => {
              onSetFreezeEffect?.(false);
              onCompleteChallenge();
            }}
            className="font-display inline-flex min-h-[60px] cursor-pointer items-center gap-2.5 rounded-2xl bg-gradient-to-r from-sky-400 to-teal-300 px-8 py-3.5 text-xl font-bold text-[#0c2126] shadow-lg transition-transform hover:scale-105 lg:min-h-[68px] lg:text-2xl"
          >
            <Sparkles className="h-6 w-6" aria-hidden="true" />
            <span>{c3.winterBtn}</span>
          </button>
        </div>
      )}
    </ChallengeOverlayShell>
  );
};
