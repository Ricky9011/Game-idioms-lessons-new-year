import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Eye, EyeOff, Flashlight, RefreshCw, Sparkles } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import {
  closeEyesAndHideToy,
  COTTAGE_TOY_SPECS,
  createCottageGameState,
  discoverCottageToy,
  enterCottageMemoryPhase,
  getActiveStudentName,
  guessMissingToy,
  openEyesForGuess,
  revealMissingToy,
  WHATS_MISSING_ROUNDS,
} from '../../game/miniGames';
import type { ToyId } from '../../types/snowGlobe';
import { ChallengeOverlayShell, type MiniGameCommonProps } from './ChallengeOverlayShell';

const ToyVectorIcon: React.FC<{ id: ToyId; className?: string }> = ({
  id,
  className = 'h-12 w-12',
}) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    {id === 'teddy' && (
      <g>
        <circle cx="20" cy="18" r="8" fill="#b45309" />
        <circle cx="44" cy="18" r="8" fill="#b45309" />
        <circle cx="32" cy="30" r="16" fill="#d97706" />
        <ellipse cx="32" cy="35" rx="7" ry="5" fill="#fde68a" />
        <circle cx="26" cy="27" r="2.5" fill="#1e1b4b" />
        <circle cx="38" cy="27" r="2.5" fill="#1e1b4b" />
        <circle cx="32" cy="33" r="2.2" fill="#451a03" />
        <ellipse cx="32" cy="51" rx="14" ry="10" fill="#b45309" />
      </g>
    )}
    {id === 'robot' && (
      <g>
        <line x1="32" y1="8" x2="32" y2="16" stroke="#fde047" strokeWidth="3" />
        <circle cx="32" cy="7" r="4" fill="#ef4444" />
        <rect x="18" y="16" width="28" height="20" rx="5" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="2" />
        <circle cx="26" cy="25" r="3.2" fill="#fef08a" />
        <circle cx="38" cy="25" r="3.2" fill="#fef08a" />
        <rect x="24" y="31" width="16" height="3" rx="1.5" fill="#0f172a" />
        <rect x="16" y="39" width="32" height="19" rx="5" fill="#0284c7" stroke="#bae6fd" strokeWidth="2" />
        <circle cx="32" cy="48" r="4" fill="#facc15" />
      </g>
    )}
    {id === 'ball' && (
      <g>
        <circle cx="32" cy="32" r="22" fill="#ef4444" stroke="#fef08a" strokeWidth="2.5" />
        <path d="M14,22 Q32,34 50,22" fill="none" stroke="#facc15" strokeWidth="5" />
        <path d="M14,42 Q32,30 50,42" fill="none" stroke="#38bdf8" strokeWidth="5" />
        <circle cx="32" cy="32" r="5" fill="#ffffff" />
      </g>
    )}
    {id === 'car' && (
      <g>
        <path d="M12,38 L18,22 H44 L52,38 Z" fill="#fb7185" stroke="#ffe4e6" strokeWidth="2" />
        <rect x="8" y="36" width="48" height="14" rx="5" fill="#e11d48" />
        <rect x="21" y="25" width="10" height="9" rx="2" fill="#bae6fd" />
        <rect x="34" y="25" width="9" height="9" rx="2" fill="#bae6fd" />
        <circle cx="20" cy="51" r="6.5" fill="#0f172a" stroke="#cbd5e1" strokeWidth="2" />
        <circle cx="44" cy="51" r="6.5" fill="#0f172a" stroke="#cbd5e1" strokeWidth="2" />
      </g>
    )}
    {id === 'doll' && (
      <g>
        <circle cx="32" cy="20" r="11" fill="#fed7aa" />
        <path d="M20,20 Q32,6 44,20" fill="#92400e" />
        <circle cx="28" cy="20" r="2" fill="#1e1b4b" />
        <circle cx="36" cy="20" r="2" fill="#1e1b4b" />
        <path d="M29,25 Q32,28 35,25" fill="none" stroke="#be123c" strokeWidth="2" strokeLinecap="round" />
        <polygon points="32,30 16,56 48,56" fill="#ec4899" stroke="#fbcfe8" strokeWidth="2" />
      </g>
    )}
    {id === 'train' && (
      <g>
        <rect x="10" y="28" width="42" height="20" rx="4" fill="#22c55e" stroke="#bbf7d0" strokeWidth="2" />
        <rect x="34" y="16" width="16" height="14" rx="3" fill="#16a34a" />
        <rect x="14" y="16" width="8" height="12" rx="2" fill="#ef4444" />
        <circle cx="19" cy="51" r="5.5" fill="#0f172a" stroke="#fde047" strokeWidth="2" />
        <circle cx="32" cy="51" r="5.5" fill="#0f172a" stroke="#fde047" strokeWidth="2" />
        <circle cx="45" cy="51" r="5.5" fill="#0f172a" stroke="#fde047" strokeWidth="2" />
      </g>
    )}
    {id === 'present' && (
      <g>
        <rect x="14" y="22" width="36" height="32" rx="4" fill="#f59e0b" stroke="#fef3c7" strokeWidth="2" />
        <rect x="29" y="22" width="6" height="32" fill="#ef4444" />
        <rect x="14" y="34" width="36" height="6" fill="#ef4444" />
        <circle cx="26" cy="18" r="6" fill="#ef4444" />
        <circle cx="38" cy="18" r="6" fill="#ef4444" />
      </g>
    )}
    {id === 'kite' && (
      <g>
        <polygon points="32,8 50,28 32,48 14,28" fill="#a855f7" stroke="#f3e8ff" strokeWidth="2" />
        <line x1="32" y1="8" x2="32" y2="48" stroke="#fde047" strokeWidth="2" />
        <line x1="14" y1="28" x2="50" y2="28" stroke="#fde047" strokeWidth="2" />
        <path d="M32,48 Q40,54 30,60" fill="none" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    )}
  </svg>
);

export const Challenge4CottageGame: React.FC<MiniGameCommonProps> = ({
  locale,
  students,
  activeStudentIndex,
  onSelectStudent,
  onNextStudent,
  onFluffSpeak,
  onCompleteChallenge,
  onClose,
}) => {
  const [state, setState] = useState(createCottageGameState);
  const [beamPos, setBeamPos] = useState({ x: 50, y: 50 });
  const [autoSweep, setAutoSweep] = useState(false);
  const roomRef = useRef<HTMLDivElement | null>(null);

  const c4 = locale.challenge4;
  const activeName = getActiveStudentName(
    students,
    activeStudentIndex,
    locale.onboarding.participantSingular
  );

  useEffect(() => {
    if (!autoSweep || state.phase !== 'phaseA') return;
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = (now - start) / 1000;
      const x = 50 + Math.sin(t * 0.9) * 34;
      const y = 50 + Math.cos(t * 1.25) * 26;
      setBeamPos({ x, y });
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [autoSweep, state.phase]);

  const handleRoomPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (autoSweep || !roomRef.current) return;
    const rect = roomRef.current.getBoundingClientRect();
    const x = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(5, Math.min(95, ((e.clientY - rect.top) / rect.height) * 100));
    setBeamPos({ x, y });
  };

  const handleDiscoverToy = (toyId: ToyId) => {
    const spec = COTTAGE_TOY_SPECS.find((t) => t.id === toyId);
    if (!spec) return;
    setAutoSweep(false);
    setBeamPos({ x: spec.xPct, y: spec.yPct });
    soundEngine.playFix();
    const next = discoverCottageToy(state, toyId);
    setState(next);
    onNextStudent();
    if (next.foundToyIds.length >= COTTAGE_TOY_SPECS.length) {
      onFluffSpeak(c4.phaseADoneSpeech, 'celebrate');
    } else {
      onFluffSpeak(c4.foundSpeech(c4.toys[toyId]), 'celebrate');
    }
  };

  const handleStartMemory = (offset = 0) => {
    soundEngine.playSparkle();
    setAutoSweep(false);
    setState((prev) => enterCottageMemoryPhase(prev, offset));
    onFluffSpeak(c4.phaseBInstruction, 'none');
  };

  const handleCloseEyes = () => {
    soundEngine.playWhoosh();
    const hideIdx = Math.floor(Math.random() * state.memoryLineup.length);
    setState((prev) => closeEyesAndHideToy(prev, hideIdx));
    onFluffSpeak(c4.closeEyesSpeech, 'giggle');
  };

  const handleOpenEyes = () => {
    soundEngine.playSparkle();
    setState((prev) => openEyesForGuess(prev));
    onFluffSpeak(c4.openEyesSpeech, 'oops');
  };

  const handleGuessMissing = (toyId: ToyId) => {
    const res = guessMissingToy(state, toyId);
    setState(res.state);
    if (res.isCorrect) {
      soundEngine.playFix();
      onNextStudent();
      onFluffSpeak(c4.correctMissingFeedback(c4.toys[toyId]), 'celebrate');
    } else {
      soundEngine.playGiggle();
      onFluffSpeak(c4.wrongMissingFeedback(c4.toys[toyId]), 'oops');
    }
  };

  const handleRevealMissing = () => {
    soundEngine.playFix();
    const hiddenId = state.hiddenToyId;
    setState((prev) => revealMissingToy(prev));
    onNextStudent();
    if (hiddenId) {
      onFluffSpeak(c4.revealedMissingFeedback(c4.toys[hiddenId]), 'celebrate');
    }
  };

  const allFound = state.foundToyIds.length >= COTTAGE_TOY_SPECS.length;
  const hiddenToyName = state.hiddenToyId ? c4.toys[state.hiddenToyId] : '';
  const autoSweepLabel =
    locale.lang === 'es'
      ? autoSweep
        ? 'Detener linterna'
        : 'Linterna automática'
      : locale.lang === 'pt'
        ? autoSweep
          ? 'Parar lanterna'
          : 'Lanterna automática'
        : autoSweep
          ? 'Stop Torch'
          : 'Auto-Sweep';

  return (
    <ChallengeOverlayShell
      locale={locale}
      challengeId={4}
      phase={state.phase}
      phaseALabel={c4.phaseATitle}
      phaseBLabel={c4.phaseBTitle}
      closureLabel={locale.challenges[4].shortTitle}
      onJumpPhase={(phase) => {
        setAutoSweep(false);
        if (phase === 'phaseB') {
          handleStartMemory(state.memoryRound);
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
          ? c4.phaseAInstruction
          : state.phase === 'phaseB'
            ? c4.openEyesSpeech
            : c4.cottageFlipPrompt
      }
      onRepeatPrompt={() => {
        if (state.phase === 'phaseA') {
          onFluffSpeak(c4.phaseAInstruction, 'none');
        } else if (state.phase === 'phaseB') {
          onFluffSpeak(c4.openEyesSpeech, 'oops');
        } else {
          onFluffSpeak(c4.cottageFlipPrompt, 'celebrate');
        }
      }}
      onFixNow={onCompleteChallenge}
      onClose={onClose}
    >
      {state.phase === 'phaseA' && (
        <div className="flex flex-col gap-3 lg:gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200/20 bg-white/6 px-4 py-2.5 lg:px-5 lg:py-3.5">
            <div>
              <p className="text-xs font-extrabold tracking-wide text-amber-300 uppercase lg:text-sm">
                {c4.phaseATitle} · {c4.foundProgress(state.foundToyIds.length, COTTAGE_TOY_SPECS.length)}
              </p>
              <p className="text-sm text-amber-50 lg:text-lg">
                <strong className="text-teal-300">{activeName}</strong> · {c4.phaseAInstruction}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-pressed={autoSweep}
                onClick={() => setAutoSweep((v) => !v)}
                className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-bold lg:text-sm ${
                  autoSweep
                    ? 'border-amber-200 bg-amber-400 text-[#1e1208]'
                    : 'border-amber-300/35 bg-white/10 text-amber-100 hover:bg-white/18'
                }`}
              >
                <Flashlight className="h-4 w-4" aria-hidden="true" />
                <span>{autoSweepLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => handleStartMemory(0)}
                className={`font-display inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold text-white lg:text-sm ${
                  allFound
                    ? 'animate-pulse bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.55)] hover:bg-emerald-400'
                    : 'bg-emerald-600/85 hover:bg-emerald-500'
                }`}
              >
                <span>{c4.startMemoryBtn}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {allFound && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-emerald-300/60 bg-emerald-500/20 px-4 py-2.5">
              <p className="font-display text-base font-bold text-emerald-100 lg:text-xl">
                {c4.allFoundBanner}
              </p>
              <button
                type="button"
                onClick={() => handleStartMemory(0)}
                className="font-display inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-1.5 text-sm font-bold text-[#1e1208] hover:bg-amber-300"
              >
                <span>{c4.startMemoryBtn}</span>
              </button>
            </div>
          )}

          {/* Dark Room with Live Circular Torch Beam */}
          <div
            ref={roomRef}
            data-testid="torch-room"
            onPointerMove={handleRoomPointerMove}
            className="relative h-[260px] w-full overflow-hidden rounded-2xl border-2 border-amber-300/30 bg-[#191229] shadow-inner lg:h-[415px]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, rgba(251,191,36,0.12) 0px, rgba(251,191,36,0.12) 1px, transparent 1px, transparent 56px)',
              }}
            />

            {COTTAGE_TOY_SPECS.map((toy) => {
              const found = state.foundToyIds.includes(toy.id);
              const toyName = c4.toys[toy.id];
              const dist = Math.hypot(beamPos.x - toy.xPct, beamPos.y - toy.yPct);
              const illuminated = found || dist < 21;
              return (
                <button
                  key={toy.id}
                  type="button"
                  onClick={() => handleDiscoverToy(toy.id)}
                  aria-label={toyName}
                  style={{
                    left: `${toy.xPct}%`,
                    top: `${toy.yPct}%`,
                    opacity: found ? 1 : illuminated ? 0.98 : 0.16,
                    transform: `translate(-50%, -50%) scale(${found ? 1.06 : illuminated ? 1.1 : 0.92})`,
                  }}
                  className={`absolute z-10 flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 transition-all duration-200 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:outline-none lg:h-28 lg:w-28 ${
                    found
                      ? 'border-emerald-300 bg-emerald-500/25 shadow-[0_0_22px_rgba(52,211,153,0.45)]'
                      : 'border-amber-200/35 bg-amber-400/15'
                  }`}
                >
                  <ToyVectorIcon id={toy.id} className="h-14 w-14 lg:h-20 lg:w-20" />
                  {found && (
                    <span className="absolute -bottom-2.5 max-w-[110px] truncate rounded-full bg-emerald-500 px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow lg:text-xs">
                      {toyName}
                    </span>
                  )}
                </button>
              );
            })}

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20"
              style={{
                background: `radial-gradient(circle 120px at ${beamPos.x}% ${beamPos.y}%, rgba(254,243,199,0.16) 0%, rgba(12,8,20,0.42) 55%, rgba(7,5,14,0.88) 100%)`,
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {COTTAGE_TOY_SPECS.map((toy) => {
              const found = state.foundToyIds.includes(toy.id);
              return (
                <span
                  key={toy.id}
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold lg:px-3 lg:text-sm ${
                    found
                      ? 'border-emerald-300/45 bg-emerald-500/20 text-emerald-200'
                      : 'border-white/12 bg-white/6 text-amber-100/55'
                  }`}
                >
                  {found && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  <span>{c4.toys[toy.id]}</span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {state.phase === 'phaseB' && (
        <div className="flex flex-col gap-4 lg:gap-5">
          <div className="flex items-center justify-between rounded-2xl border border-amber-200/20 bg-white/6 px-4 py-3 lg:px-5 lg:py-4">
            <div>
              <p className="text-xs font-extrabold tracking-wide text-amber-300 uppercase lg:text-sm">
                {c4.phaseBTitle}
              </p>
              <p className="mt-0.5 text-sm text-amber-50 lg:text-xl">{c4.phaseBInstruction}</p>
            </div>
            <span className="font-display shrink-0 rounded-xl bg-amber-400/20 px-3 py-1.5 text-xs font-bold text-amber-200 tabular-nums lg:text-base">
              {c4.roundProgress(Math.min(state.memoryRound + 1, WHATS_MISSING_ROUNDS), WHATS_MISSING_ROUNDS)}
            </span>
          </div>

          {/* 5-Toy Cosy Shelf with Sleep Curtain */}
          <div className="relative min-h-[175px] overflow-hidden rounded-2xl border-2 border-amber-300/30 bg-[#231938] p-4 lg:min-h-[240px] lg:p-5">
            <div className="grid grid-cols-5 gap-3 lg:gap-4">
              {state.memoryLineup.map((toyId) => {
                const toyName = c4.toys[toyId];
                const isHiddenNow = state.hiddenToyId === toyId && !state.missingRevealed;
                const isJustRevealed = state.hiddenToyId === toyId && state.missingRevealed;
                return (
                  <div
                    key={toyId}
                    className={`flex min-h-[138px] flex-col items-center justify-center rounded-2xl border-2 p-2.5 text-center transition-all lg:min-h-[195px] lg:p-4 ${
                      isHiddenNow
                        ? 'border-dashed border-amber-300/60 bg-amber-400/12'
                        : isJustRevealed
                          ? 'border-emerald-300 bg-emerald-500/22 ring-2 ring-emerald-300'
                          : 'border-white/20 bg-white/8'
                    }`}
                  >
                    {isHiddenNow ? (
                      <span className="font-display text-5xl font-bold text-amber-300 lg:text-7xl">?</span>
                    ) : (
                      <>
                        <ToyVectorIcon id={toyId} className="h-14 w-14 lg:h-24 lg:w-24" />
                        <span className="font-display mt-2 text-xs font-bold text-white lg:text-lg">
                          {toyName}
                        </span>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {state.eyesClosed && (
              <div
                data-testid="eyes-closed-curtain"
                className="animate-bubble-pop absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#120d22]/96 text-center"
              >
                <EyeOff className="h-14 w-14 text-amber-300" aria-hidden="true" />
                <p className="font-display text-3xl font-bold text-amber-200 lg:text-5xl">
                  {c4.closeEyesSpeech}
                </p>
              </div>
            )}
          </div>

          {/* Interactive Answer Selector when Eyes Open & Toy is Hidden */}
          {!state.eyesClosed && state.hiddenToyId && !state.missingRevealed && (
            <div className="rounded-2xl border-2 border-amber-300/35 bg-white/6 p-4">
              <p className="mb-2.5 text-center text-sm font-bold text-amber-200 lg:text-base">
                {c4.chooseMissingHint}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {state.memoryLineup.map((toyId) => {
                  const wasWrongGuess =
                    state.lastGuessToyId === toyId && state.lastGuessCorrect === false;
                  return (
                    <button
                      key={toyId}
                      type="button"
                      onClick={() => handleGuessMissing(toyId)}
                      className={`font-display min-h-[46px] cursor-pointer rounded-xl border-2 px-4 py-2 text-base font-bold transition-transform hover:scale-105 lg:text-lg ${
                        wasWrongGuess
                          ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                          : 'border-amber-200/40 bg-white/10 text-white hover:bg-amber-400/25'
                      }`}
                    >
                      {c4.toys[toyId]}
                    </button>
                  );
                })}
              </div>
              {state.lastGuessCorrect === false && state.lastGuessToyId && (
                <p className="mt-2.5 text-center text-sm font-bold text-amber-200">
                  {c4.wrongMissingFeedback(c4.toys[state.lastGuessToyId])}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3">
            {!state.eyesClosed && !state.hiddenToyId && (
              <button
                type="button"
                onClick={handleCloseEyes}
                className="font-display inline-flex min-h-[54px] cursor-pointer items-center gap-2.5 rounded-2xl bg-indigo-500 px-7 py-3 text-lg font-bold text-white shadow-md hover:bg-indigo-400 lg:min-h-[62px] lg:text-2xl"
              >
                <EyeOff className="h-6 w-6" aria-hidden="true" />
                <span>{c4.closeEyesBtn}</span>
              </button>
            )}

            {state.eyesClosed && (
              <button
                type="button"
                onClick={handleOpenEyes}
                className="font-display inline-flex min-h-[54px] cursor-pointer items-center gap-2.5 rounded-2xl bg-amber-400 px-7 py-3 text-lg font-bold text-[#1e1208] shadow-md hover:bg-amber-300 lg:min-h-[62px] lg:text-2xl"
              >
                <Eye className="h-6 w-6" aria-hidden="true" />
                <span>{c4.askMissingPrompt}</span>
              </button>
            )}

            {!state.eyesClosed && state.hiddenToyId && !state.missingRevealed && (
              <button
                type="button"
                onClick={handleRevealMissing}
                className="font-display inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-2xl border border-emerald-300/45 bg-emerald-600/80 px-6 py-2.5 text-base font-bold text-white hover:bg-emerald-500 lg:text-lg"
              >
                <Sparkles className="h-5 w-5" aria-hidden="true" />
                <span>{c4.revealBtn}</span>
              </button>
            )}

            {state.missingRevealed && (
              <>
                <span className="font-display rounded-2xl border border-emerald-300/45 bg-emerald-500/20 px-4 py-2.5 text-base font-bold text-emerald-200 lg:text-xl">
                  {state.lastGuessCorrect
                    ? c4.correctMissingFeedback(hiddenToyName)
                    : c4.revealedMissingFeedback(hiddenToyName)}
                </span>
                <button
                  type="button"
                  onClick={() => handleStartMemory(state.memoryRound + 2)}
                  className="font-display inline-flex min-h-[50px] cursor-pointer items-center gap-2 rounded-2xl bg-amber-400 px-5 py-2.5 text-base font-bold text-[#1e1208] hover:bg-amber-300 lg:text-lg"
                >
                  <RefreshCw className="h-5 w-5" aria-hidden="true" />
                  <span>{c4.nextRoundBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, phase: 'closure' }))}
                  className="font-display inline-flex min-h-[50px] cursor-pointer items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-2.5 text-base font-bold text-white hover:bg-emerald-400 lg:text-lg"
                >
                  <span>{c4.cottageFlipBtn}</span>
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {state.phase === 'closure' && (
        <div className="flex flex-col items-center gap-5 rounded-2xl border-2 border-amber-300/45 bg-gradient-to-b from-amber-500/15 to-amber-500/5 p-7 text-center lg:p-10">
          <p className="max-w-xl text-base text-amber-100/95 lg:text-xl">{c4.cottageFlipPrompt}</p>
          <h3 className="font-display text-3xl font-bold text-white lg:text-5xl">
            {c4.cottageFlipChant}
          </h3>
          <button
            type="button"
            onClick={onCompleteChallenge}
            className="font-display inline-flex min-h-[60px] cursor-pointer items-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-300 px-8 py-3.5 text-xl font-bold text-[#1e1208] shadow-lg transition-transform hover:scale-105 lg:min-h-[68px] lg:text-2xl"
          >
            <Sparkles className="h-6 w-6" aria-hidden="true" />
            <span>{c4.cottageFlipBtn}</span>
          </button>
        </div>
      )}
    </ChallengeOverlayShell>
  );
};
