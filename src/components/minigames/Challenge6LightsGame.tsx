import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Lightbulb, Play, Sparkles } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import {
  advanceLightsLevel,
  checkBulbWarmup,
  createLightsGameState,
  FAIRY_BULB_SPECS,
  getActiveStudentName,
  LIGHT_LEVEL_SPECS,
  startLightsLevels,
  tapSequenceBulb,
} from '../../game/miniGames';
import type { BulbColor } from '../../types/snowGlobe';
import { ChallengeOverlayShell, type MiniGameCommonProps } from './ChallengeOverlayShell';

export const Challenge6LightsGame: React.FC<MiniGameCommonProps> = ({
  locale,
  students,
  activeStudentIndex,
  onSelectStudent,
  onNextStudent,
  onFluffSpeak,
  onCompleteChallenge,
  onClose,
}) => {
  const [state, setState] = useState(createLightsGameState);
  const [litBulbId, setLitBulbId] = useState<BulbColor | null>(null);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [tapFeedback, setTapFeedback] = useState<string | null>(null);
  const timersRef = useRef<number[]>([]);

  const c6 = locale.challenge6;
  const activeName = getActiveStudentName(
    students,
    activeStudentIndex,
    locale.onboarding.participantSingular
  );
  const currentSpec = LIGHT_LEVEL_SPECS[Math.min(state.levelIndex, LIGHT_LEVEL_SPECS.length - 1)];
  const currentCopy = c6.levels[Math.min(state.levelIndex, c6.levels.length - 1)];

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const flashBulb = (bulbId: BulbColor, ms = 420) => {
    const bulb = FAIRY_BULB_SPECS.find((b) => b.id === bulbId);
    if (bulb) soundEngine.playBulbNote(bulb.number);
    setLitBulbId(bulbId);
    const id = window.setTimeout(() => setLitBulbId(null), ms);
    timersRef.current.push(id);
  };

  const playLevelDemo = (levelIdx = state.levelIndex) => {
    clearTimers();
    const lvl = LIGHT_LEVEL_SPECS[Math.min(levelIdx, LIGHT_LEVEL_SPECS.length - 1)];
    setDemoPlaying(true);
    setTapFeedback(null);
    lvl.sequence.forEach((colour, i) => {
      const id = window.setTimeout(() => {
        flashBulb(colour, 520);
      }, i * 680);
      timersRef.current.push(id);
    });
    const endId = window.setTimeout(() => {
      setDemoPlaying(false);
    }, lvl.sequence.length * 680 + 120);
    timersRef.current.push(endId);
  };

  const handleWarmupBulb = (bulbId: BulbColor) => {
    flashBulb(bulbId, 520);
    setState((prev) => checkBulbWarmup(prev, bulbId));
    onFluffSpeak(c6.bulbCheckSpeech(c6.bulbs[bulbId]), 'none');
  };

  const handleStartLevels = () => {
    setState((prev) => startLightsLevels(prev));
    setTapFeedback(null);
    onFluffSpeak(`${c6.watchingLabel} ${activeName}!`, 'none');
    window.setTimeout(() => playLevelDemo(0), 220);
  };

  const handleTapSequenceBulb = (bulbId: BulbColor) => {
    if (demoPlaying || state.levelJustCleared) return;
    const res = tapSequenceBulb(state, bulbId);
    setState(res.state);

    if (res.outcome === 'clicked-fluff-wrong' && res.wrongMistakeBulb) {
      soundEngine.playGiggle();
      const wrongName = c6.bulbs[res.wrongMistakeBulb];
      setTapFeedback(c6.clickedWrongFluffFeedback(wrongName));
      onFluffSpeak(c6.fluffMistakeSpeech(wrongName), 'oops');
      return;
    }

    if (res.outcome === 'wrong') {
      soundEngine.playGiggle();
      setTapFeedback(c6.wrongBulbFeedback);
      onFluffSpeak(locale.canonicalVoices.wrongTry, 'oops');
      return;
    }

    setTapFeedback(null);
    flashBulb(bulbId, 460);

    if (res.outcome === 'fluff-mistake' && res.wrongMistakeBulb) {
      const wrongName = c6.bulbs[res.wrongMistakeBulb];
      window.setTimeout(() => {
        setLitBulbId(res.wrongMistakeBulb!);
        soundEngine.playGiggle();
        onFluffSpeak(c6.fluffMistakeSpeech(wrongName), 'oops');
      }, 480);
      return;
    }

    if (res.outcome === 'level-cleared') {
      soundEngine.playFix();
      onFluffSpeak(c6.levelClearSpeech, 'celebrate');
    } else if (state.fluffMistakeActive) {
      soundEngine.playFix();
      onFluffSpeak(locale.canonicalVoices.greatJob, 'celebrate');
    }
  };

  const handleNextLevel = () => {
    const next = advanceLightsLevel(state);
    setState(next);
    setTapFeedback(null);
    onNextStudent();
    if (next.phase === 'closure') {
      onFluffSpeak(locale.canonicalVoices.lightsFixed, 'celebrate');
    } else {
      window.setTimeout(() => playLevelDemo(next.levelIndex), 250);
    }
  };

  const wrongColorName = c6.bulbs[currentSpec.fluffWrongBulb];

  return (
    <ChallengeOverlayShell
      locale={locale}
      challengeId={6}
      phase={state.phase}
      phaseALabel={c6.phaseATitle}
      phaseBLabel={c6.phaseBTitle}
      closureLabel={locale.challenges[6].shortTitle}
      onJumpPhase={(phase) => {
        clearTimers();
        setDemoPlaying(false);
        if (phase === 'phaseB') {
          handleStartLevels();
        } else {
          setState((prev) => ({ ...prev, phase }));
        }
      }}
      students={students}
      activeStudentIndex={activeStudentIndex}
      onSelectStudent={onSelectStudent}
      onNextStudent={onNextStudent}
      promptToSpeak={
        state.phase === 'phaseA'
          ? c6.phaseAInstruction
          : state.phase === 'phaseB'
            ? state.fluffMistakeActive
              ? c6.fluffMistakeSpeech(wrongColorName)
              : c6.yourTurnLabel
            : locale.canonicalVoices.lightsFixed
      }
      onRepeatPrompt={() => {
        if (state.phase === 'phaseA') {
          onFluffSpeak(c6.phaseAInstruction, 'none');
        } else if (state.phase === 'phaseB') {
          if (state.fluffMistakeActive) {
            onFluffSpeak(c6.fluffMistakeSpeech(wrongColorName), 'oops');
          } else {
            playLevelDemo(state.levelIndex);
          }
        } else {
          onFluffSpeak(locale.canonicalVoices.lightsFixed, 'celebrate');
        }
      }}
      onFixNow={onCompleteChallenge}
      onClose={onClose}
    >
      {state.phase === 'phaseA' && (
        <div className="flex flex-col gap-5 lg:gap-7">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200/20 bg-white/6 px-4 py-3 lg:px-5 lg:py-4">
            <div>
              <p className="text-xs font-extrabold tracking-wide text-amber-300 uppercase lg:text-sm">
                {c6.phaseATitle} · {c6.checkedProgress(state.checkedBulbs.length, FAIRY_BULB_SPECS.length)}
              </p>
              <p className="mt-0.5 text-sm text-amber-50 lg:text-xl">{c6.phaseAInstruction}</p>
            </div>
            <button
              type="button"
              onClick={handleStartLevels}
              className="font-display inline-flex min-h-[46px] shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-amber-400 px-5 py-2 text-sm font-bold text-[#1e1208] hover:bg-amber-300 lg:min-h-[54px] lg:text-lg"
            >
              <span>{c6.startSequencesBtn}</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="relative grid grid-cols-5 gap-3 rounded-2xl border-2 border-amber-200/25 bg-[#150f26] px-4 py-7 lg:gap-5 lg:px-6 lg:py-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-11 right-8 left-8 h-1.5 rounded-full bg-amber-900/75 lg:top-16"
            />
            {FAIRY_BULB_SPECS.map((bulb) => {
              const checked = state.checkedBulbs.includes(bulb.id);
              const lit = litBulbId === bulb.id || checked;
              const label = c6.bulbs[bulb.id];
              return (
                <button
                  key={bulb.id}
                  type="button"
                  onClick={() => handleWarmupBulb(bulb.id)}
                  className="relative z-10 flex min-h-[126px] cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-white/15 bg-white/7 px-2 py-4 transition-transform hover:scale-105 active:scale-95 lg:min-h-[188px] lg:gap-4"
                >
                  <div
                    className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/75 transition-all lg:h-24 lg:w-24"
                    style={{
                      backgroundColor: bulb.hex,
                      opacity: lit ? 1 : 0.45,
                      boxShadow: lit ? `0 0 28px ${bulb.glowHex}` : 'none',
                    }}
                  >
                    <Lightbulb className="h-8 w-8 text-white lg:h-12 lg:w-12" aria-hidden="true" />
                  </div>
                  <span className="font-display text-base font-bold text-white lg:text-2xl">
                    {bulb.number}. {label}
                  </span>
                  {checked && (
                    <Check className="absolute top-2.5 right-2.5 h-5 w-5 text-emerald-300 lg:h-6 lg:w-6" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {state.phase === 'phaseB' && (
        <div className="flex flex-col gap-4 lg:gap-6">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200/20 bg-white/6 px-4 py-3 lg:px-5 lg:py-4">
            <div>
              <p className="text-xs font-extrabold tracking-wide text-amber-300 uppercase lg:text-sm">
                {currentCopy.title} · {c6.levelProgress(currentSpec.level, LIGHT_LEVEL_SPECS.length)}
              </p>
              <p className="mt-0.5 text-sm text-amber-50 lg:text-xl">
                <strong className="text-teal-300">
                  {currentCopy.leadText(activeName, students.length)}
                </strong>{' '}
                {currentCopy.bossLabel ? `· ${currentCopy.bossLabel}` : ''}
              </p>
            </div>
            <button
              type="button"
              disabled={demoPlaying}
              onClick={() => playLevelDemo(state.levelIndex)}
              className="font-display inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-amber-300/45 bg-amber-400/20 px-4 py-2 text-sm font-bold text-amber-200 hover:bg-amber-400/30 disabled:opacity-50 lg:min-h-[50px] lg:text-base"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>{demoPlaying ? c6.watchingLabel : c6.watchSequenceBtn}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border-2 border-white/15 bg-[#140e24] px-4 py-4 lg:gap-3.5 lg:py-5">
            {currentSpec.sequence.map((colId, idx) => {
              const bulb = FAIRY_BULB_SPECS.find((b) => b.id === colId)!;
              const label = c6.bulbs[colId];
              const completed = idx < state.stepIndex;
              const isCurrentSlot = idx === state.stepIndex && !state.levelJustCleared;
              return (
                <div
                  key={`${currentSpec.level}-${idx}`}
                  className={`flex h-14 min-w-[78px] flex-col items-center justify-center rounded-2xl border-2 px-3 text-sm font-bold transition-all lg:h-18 lg:min-w-[116px] lg:text-xl ${
                    completed
                      ? 'border-white text-white shadow-md'
                      : isCurrentSlot
                        ? 'border-amber-300 bg-amber-400/18 text-amber-200'
                        : 'border-white/15 bg-white/6 text-amber-100/55'
                  }`}
                  style={
                    completed
                      ? { backgroundColor: bulb.hex, color: bulb.id === 'yellow' ? '#1e1208' : '#ffffff' }
                      : undefined
                  }
                >
                  <span>{completed ? label : `#${idx + 1}`}</span>
                </div>
              );
            })}
          </div>

          {state.fluffMistakeActive && (
            <div
              data-testid="fluff-mistake-banner"
              className="animate-bubble-pop flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-rose-300 bg-rose-500/24 px-5 py-3.5 lg:py-4"
            >
              <div>
                <p className="text-xs font-extrabold tracking-wide text-rose-200 uppercase">
                  {c6.fluffMistakeTip}
                </p>
                <p className="font-display text-lg font-bold text-white lg:text-2xl">
                  {c6.fluffMistakeBanner(wrongColorName)}
                </p>
              </div>
            </div>
          )}

          {tapFeedback && (
            <p className="rounded-xl border border-amber-300/40 bg-amber-500/16 px-4 py-2 text-center text-sm font-bold text-amber-100 lg:text-base">
              {tapFeedback}
            </p>
          )}

          <div className="grid grid-cols-5 gap-3 lg:gap-4">
            {FAIRY_BULB_SPECS.map((bulb) => {
              const isLit = litBulbId === bulb.id;
              const label = c6.bulbs[bulb.id];
              return (
                <button
                  key={bulb.id}
                  type="button"
                  disabled={demoPlaying || state.levelJustCleared}
                  onClick={() => handleTapSequenceBulb(bulb.id)}
                  className={`flex min-h-[104px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 p-3 transition-transform hover:scale-105 active:scale-95 disabled:opacity-60 lg:min-h-[156px] ${
                    isLit ? 'scale-105 border-white' : 'border-white/30'
                  }`}
                  style={{
                    backgroundColor: bulb.hex,
                    color: bulb.id === 'yellow' ? '#1e1208' : '#ffffff',
                    boxShadow: isLit ? `0 0 32px ${bulb.glowHex}` : 'none',
                  }}
                >
                  <span className="font-mono text-sm font-extrabold opacity-90 lg:text-lg">
                    #{bulb.number}
                  </span>
                  <span className="font-display text-xl font-bold lg:text-3xl">{label}</span>
                </button>
              );
            })}
          </div>

          {state.levelJustCleared && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-emerald-300/50 bg-emerald-500/20 px-5 py-3.5">
              <p className="font-display text-lg font-bold text-emerald-100 lg:text-2xl">
                {c6.levelClearBanner}
              </p>
              <button
                type="button"
                onClick={handleNextLevel}
                className="font-display inline-flex min-h-[50px] cursor-pointer items-center gap-2 rounded-xl bg-amber-400 px-6 py-2.5 text-base font-bold text-[#1e1208] hover:bg-amber-300 lg:text-lg"
              >
                <span>
                  {state.levelIndex + 1 >= LIGHT_LEVEL_SPECS.length
                    ? c6.finalLightsBtn
                    : c6.nextLevelBtn}
                </span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {state.phase === 'closure' && (
        <div className="flex flex-col items-center gap-5 rounded-2xl border-2 border-amber-300/45 bg-gradient-to-b from-indigo-500/20 to-amber-500/10 p-7 text-center lg:p-10">
          <h3 className="font-display text-3xl font-bold text-white lg:text-5xl">
            {locale.challenges[6].title}
          </h3>
          <p className="max-w-xl text-base text-amber-100/90 lg:text-xl">{c6.finalLightsPrompt}</p>
          <button
            type="button"
            onClick={onCompleteChallenge}
            className="font-display inline-flex min-h-[60px] cursor-pointer items-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-rose-400 to-sky-400 px-8 py-3.5 text-xl font-bold text-[#1e1208] shadow-lg transition-transform hover:scale-105 lg:min-h-[68px] lg:text-2xl"
          >
            <Sparkles className="h-6 w-6" aria-hidden="true" />
            <span>{c6.finalLightsBtn}</span>
          </button>
        </div>
      )}
    </ChallengeOverlayShell>
  );
};
