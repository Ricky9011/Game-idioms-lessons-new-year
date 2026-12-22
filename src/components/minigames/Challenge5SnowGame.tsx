import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Mic, MicOff, Snowflake, Sparkles, Wind } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import {
  addBlowPower,
  BLOW_ROUND_SPECS,
  completeScavengerMission,
  createSnowGameState,
  SCAVENGER_MISSION_SPECS,
} from '../../game/miniGames';
import type { ScavengerMissionId } from '../../types/snowGlobe';
import { ChallengeOverlayShell, type MiniGameCommonProps } from './ChallengeOverlayShell';

export const Challenge5SnowGame: React.FC<MiniGameCommonProps> = ({
  locale,
  students,
  activeStudentIndex,
  onSelectStudent,
  onNextStudent,
  onFluffSpeak,
  onCompleteChallenge,
  onClose,
}) => {
  const [state, setState] = useState(createSnowGameState);
  const [holdingBlow, setHoldingBlow] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [micLevel, setMicLevel] = useState(0);

  const micStreamRef = useRef<MediaStream | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);
  const micRafRef = useRef<number | null>(null);
  // Track whether pointer-hold already ticked so a quick tap gives 1 clean burst without double-firing
  const pointerTicksRef = useRef(0);

  const c5 = locale.challenge5;
  const currentRoundSpeed = BLOW_ROUND_SPECS[Math.min(state.blowRoundIndex, BLOW_ROUND_SPECS.length - 1)];
  const currentRoundCopy = c5.blowRounds[Math.min(state.blowRoundIndex, c5.blowRounds.length - 1)];

  const stopMicrophone = useCallback(() => {
    if (micRafRef.current !== null) {
      window.cancelAnimationFrame(micRafRef.current);
      micRafRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (micCtxRef.current) {
      micCtxRef.current.close().catch(() => {});
      micCtxRef.current = null;
    }
    setMicActive(false);
    setMicLevel(0);
  }, []);

  useEffect(() => {
    return () => {
      stopMicrophone();
    };
  }, [stopMicrophone]);

  const applyBlowTick = useCallback(
    (amount: number) => {
      setState((prev) => {
        if (prev.phase !== 'phaseB') return prev;
        const res = addBlowPower(prev, amount);
        if (res.roundCompleted) {
          soundEngine.playPop();
          window.setTimeout(() => soundEngine.playFix(), 140);
          onFluffSpeak(
            res.state.phase === 'closure'
              ? locale.challenges[5].fixCelebration
              : c5.blowStepDoneSpeech,
            'celebrate'
          );
          setHoldingBlow(false);
        }
        return res.state;
      });
    },
    [onFluffSpeak, c5.blowStepDoneSpeech, locale.challenges]
  );

  // Manual teacher Hold-to-Blow interval (100% Zoom noise-suppression proof, zero double-trigger)
  useEffect(() => {
    if (!holdingBlow || state.phase !== 'phaseB') return;
    const speed = currentRoundSpeed.fillSpeedPerTick;
    const id = window.setInterval(() => {
      pointerTicksRef.current += 1;
      applyBlowTick(speed);
    }, 65);
    return () => window.clearInterval(id);
  }, [holdingBlow, state.phase, currentRoundSpeed.fillSpeedPerTick, applyBlowTick]);

  const handleToggleMic = async () => {
    if (micActive) {
      stopMicrophone();
      return;
    }
    setMicError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicError(c5.micUnavailableMsg);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) {
        stream.getTracks().forEach((t) => t.stop());
        setMicError(c5.micUnavailableMsg);
        return;
      }

      const audioCtx = new AC();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      micStreamRef.current = stream;
      micCtxRef.current = audioCtx;
      setMicActive(true);

      const data = new Uint8Array(analyser.frequencyBinCount);
      const poll = () => {
        analyser.getByteTimeDomainData(data);
        let sumSq = 0;
        for (let i = 0; i < data.length; i++) {
          const norm = (data[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / data.length);
        setMicLevel(Math.min(100, Math.round(rms * 320)));
        if (rms > 0.07) {
          applyBlowTick(Math.min(4.2, rms * 18));
        }
        micRafRef.current = window.requestAnimationFrame(poll);
      };
      micRafRef.current = window.requestAnimationFrame(poll);
    } catch {
      setMicError(c5.micUnavailableMsg);
    }
  };

  const handleCompleteMission = (missionId: ScavengerMissionId) => {
    if (state.completedMissionIds.includes(missionId)) return;
    soundEngine.playFix();
    const next = completeScavengerMission(state, missionId);
    setState(next);
    onNextStudent();
    onFluffSpeak(c5.missionDoneSpeech(next.chargePercent), 'celebrate');
  };

  return (
    <ChallengeOverlayShell
      locale={locale}
      challengeId={5}
      phase={state.phase}
      phaseALabel={c5.phaseATitle}
      phaseBLabel={c5.phaseBTitle}
      closureLabel={locale.challenges[5].shortTitle}
      onJumpPhase={(phase) => {
        setHoldingBlow(false);
        if (phase !== 'phaseB') stopMicrophone();
        setState((prev) => ({ ...prev, phase }));
      }}
      students={students}
      activeStudentIndex={activeStudentIndex}
      onSelectStudent={onSelectStudent}
      onNextStudent={onNextStudent}
      promptToSpeak={
        state.phase === 'phaseA'
          ? c5.phaseAInstruction
          : state.phase === 'phaseB'
            ? currentRoundCopy.prompt
            : locale.canonicalVoices.snow
      }
      onRepeatPrompt={() => {
        if (state.phase === 'phaseA') {
          const nextM = c5.missions.find((m) => !state.completedMissionIds.includes(m.id));
          onFluffSpeak(nextM ? nextM.prompt : c5.missionDoneSpeech(100), 'celebrate');
        } else if (state.phase === 'phaseB') {
          onFluffSpeak(c5.blowReadySpeech, 'none');
        } else {
          onFluffSpeak(locale.canonicalVoices.snow, 'celebrate');
        }
      }}
      onFixNow={() => {
        stopMicrophone();
        onCompleteChallenge();
      }}
      onClose={() => {
        stopMicrophone();
        onClose();
      }}
    >
      {state.phase === 'phaseA' && (
        <div className="flex flex-col gap-4 lg:gap-6">
          <div className="rounded-2xl border-2 border-sky-300/35 bg-sky-500/12 p-4 lg:p-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-extrabold tracking-wide text-sky-200 uppercase lg:text-base">
                <Snowflake className="h-5 w-5 text-sky-300" aria-hidden="true" />
                <span>{c5.snowPowerLabel}</span>
              </span>
              <span
                data-testid="snow-charge-percent"
                className="font-display text-xl font-bold text-sky-200 tabular-nums lg:text-3xl"
              >
                {state.chargePercent}%
              </span>
            </div>
            <div className="h-5 w-full overflow-hidden rounded-full border-2 border-sky-200/35 bg-[#120d22] lg:h-7">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-teal-300 transition-all duration-500"
                style={{ width: `${state.chargePercent}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:gap-5">
            {c5.missions.map((mission, idx) => {
              const spec = SCAVENGER_MISSION_SPECS[idx];
              const done = state.completedMissionIds.includes(mission.id);
              return (
                <button
                  key={mission.id}
                  type="button"
                  disabled={done}
                  onClick={() => handleCompleteMission(mission.id)}
                  className={`flex min-h-[116px] cursor-pointer flex-col justify-between rounded-2xl border-2 p-4 text-left transition-all lg:min-h-[168px] lg:p-6 ${
                    done
                      ? 'border-emerald-300/50 bg-emerald-500/18 text-emerald-100'
                      : 'border-amber-200/30 bg-white/8 text-white hover:bg-white/15 active:scale-[0.98]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-white/14 px-2.5 py-1 text-xs font-extrabold tracking-wider text-amber-200 uppercase lg:text-sm">
                      {c5.missionProgress(idx + 1, c5.missions.length)} · +25%
                    </span>
                    {done && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 text-xs font-bold text-white lg:text-sm">
                        <Check className="h-4 w-4" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                  <p
                    className="font-display mt-2 text-2xl font-bold lg:text-3xl"
                    style={{ color: done ? '#a7f3d0' : spec.colourHex }}
                  >
                    “{mission.prompt}”
                  </p>
                  <p className="mt-1 text-xs text-amber-100/80 lg:text-sm">
                    {c5.exampleLabel} {mission.example}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {state.phase === 'phaseB' && (
        <div className="flex flex-col gap-4 lg:gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-sky-300/35 bg-sky-500/12 px-5 py-3.5 lg:py-4">
            <div>
              <p className="text-xs font-extrabold tracking-wide text-sky-300 uppercase lg:text-sm">
                {c5.blowRoundProgress(currentRoundCopy.step, c5.blowRounds.length)} · {currentRoundCopy.label}
              </p>
              <p className="font-display mt-0.5 text-xl font-bold text-white lg:text-3xl">
                {currentRoundCopy.chant}
              </p>
            </div>
            <span className="font-display rounded-xl bg-sky-400/20 px-3.5 py-1.5 text-sm font-bold text-sky-200 tabular-nums lg:text-lg">
              {state.poppedRoundCount} / {BLOW_ROUND_SPECS.length}
            </span>
          </div>

          <div className="rounded-2xl border-2 border-amber-200/25 bg-[#140e24] p-5 lg:p-6">
            <div className="mb-4 grid grid-cols-3 gap-3 lg:mb-6 lg:gap-5">
              {c5.blowRounds.map((round, i) => {
                const popped = state.poppedRoundCount > i;
                const active = state.poppedRoundCount === i;
                return (
                  <div
                    key={round.step}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 px-4 py-3 text-center transition-all lg:px-5 lg:py-5 ${
                      popped
                        ? 'scale-95 border-emerald-400/30 bg-emerald-500/10 opacity-50 line-through'
                        : active
                          ? 'scale-105 border-amber-300 bg-amber-400/18 shadow-[0_0_22px_rgba(251,191,36,0.32)]'
                          : 'border-white/12 bg-white/5 opacity-75'
                    }`}
                  >
                    <span className="font-display text-sm font-bold text-white lg:text-xl">
                      {round.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mb-2 flex items-center justify-between text-sm font-bold text-sky-200 lg:text-lg">
              <span>{c5.snowPowerLabel}</span>
              <span className="tabular-nums">{Math.round(state.blowMeter)}%</span>
            </div>
            <div className="h-7 w-full overflow-hidden rounded-full border-2 border-sky-300/45 bg-[#0d0919] lg:h-10">
              <div
                data-testid="blow-power-bar"
                className="h-full rounded-full bg-gradient-to-r from-sky-400 via-teal-300 to-amber-300 transition-[width] duration-75"
                style={{ width: `${state.blowMeter}%` }}
              />
            </div>
          </div>

          {/* Primary Hold-to-Blow Button (Fixed: no double-fire between pointer hold and release click) */}
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              data-testid="hold-to-blow-btn"
              onPointerDown={() => {
                soundEngine.ensure();
                pointerTicksRef.current = 0;
                setHoldingBlow(true);
              }}
              onPointerUp={() => {
                setHoldingBlow(false);
                if (pointerTicksRef.current === 0) {
                  applyBlowTick(20);
                }
              }}
              onPointerLeave={() => setHoldingBlow(false)}
              onPointerCancel={() => setHoldingBlow(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  applyBlowTick(20);
                }
              }}
              className={`font-display inline-flex min-h-[64px] min-w-[270px] cursor-pointer items-center justify-center gap-2.5 rounded-2xl border-2 px-8 py-3.5 text-2xl font-bold shadow-lg transition-transform select-none lg:min-h-[78px] lg:min-w-[340px] lg:text-3xl ${
                holdingBlow
                  ? 'scale-95 border-white bg-sky-300 text-sky-950 shadow-[0_0_28px_rgba(56,189,248,0.65)]'
                  : 'border-sky-200 bg-gradient-to-r from-sky-500 to-teal-400 text-[#0c1e26] hover:scale-[1.03]'
              }`}
            >
              <Wind className="h-7 w-7 lg:h-8 lg:w-8" aria-hidden="true" />
              <span>{holdingBlow ? c5.blowingNowBtn : c5.holdToBlowBtn}</span>
            </button>

            <button
              type="button"
              aria-pressed={micActive}
              onClick={handleToggleMic}
              className={`inline-flex min-h-[56px] cursor-pointer items-center gap-2 rounded-2xl border-2 px-5 py-3 text-base font-bold transition-colors lg:min-h-[64px] lg:text-lg ${
                micActive
                  ? 'border-emerald-300 bg-emerald-600 text-white'
                  : 'border-white/25 bg-white/10 text-amber-100 hover:bg-white/18'
              }`}
            >
              {micActive ? (
                <>
                  <Mic className="h-5 w-5 animate-pulse" aria-hidden="true" />
                  <span>
                    {c5.micActiveBtn} ({micLevel}%)
                  </span>
                </>
              ) : (
                <>
                  <MicOff className="h-5 w-5" aria-hidden="true" />
                  <span>{c5.micEnableBtn}</span>
                </>
              )}
            </button>
          </div>

          {micError && (
            <p className="text-center text-sm font-semibold text-amber-200">{micError}</p>
          )}
        </div>
      )}

      {state.phase === 'closure' && (
        <div className="flex flex-col items-center gap-5 rounded-2xl border-2 border-sky-300/45 bg-gradient-to-b from-sky-500/18 to-teal-500/5 p-7 text-center lg:p-10">
          <h3 className="font-display text-3xl font-bold text-white lg:text-5xl">
            {locale.challenges[5].spokenPhrase}
          </h3>
          <p className="max-w-xl text-base text-amber-100/90 lg:text-xl">{c5.snowReadyPrompt}</p>
          <button
            type="button"
            onClick={() => {
              stopMicrophone();
              onCompleteChallenge();
            }}
            className="font-display inline-flex min-h-[60px] cursor-pointer items-center gap-2.5 rounded-2xl bg-gradient-to-r from-sky-300 to-white px-8 py-3.5 text-xl font-bold text-sky-950 shadow-lg transition-transform hover:scale-105 lg:min-h-[68px] lg:text-2xl"
          >
            <Sparkles className="h-6 w-6" aria-hidden="true" />
            <span>{c5.makeSnowBtn}</span>
          </button>
        </div>
      )}
    </ChallengeOverlayShell>
  );
};
