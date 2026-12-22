import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Sparkles, ThumbsDown, ThumbsUp } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import {
  answerDetectiveCard,
  answerGuideFluff,
  createSwapGameState,
  DETECTIVE_CARD_SPECS,
  getActiveStudentName,
  GUIDE_FLUFF_SPECS,
  nextDetectiveCard,
  nextGuideFluffStep,
} from '../../game/miniGames';
import type { DetectiveCardId } from '../../types/snowGlobe';
import { ChallengeOverlayShell, type MiniGameCommonProps } from './ChallengeOverlayShell';

const DetectiveSceneIllustration: React.FC<{ art: DetectiveCardId }> = ({ art }) => {
  return (
    <svg
      viewBox="0 0 220 150"
      className="h-[190px] w-full max-w-[270px] lg:h-[280px] lg:max-w-[390px]"
      aria-hidden="true"
    >
      <rect
        x="6"
        y="6"
        width="208"
        height="138"
        rx="18"
        fill="#231a3d"
        stroke="#fde68a"
        strokeOpacity="0.3"
        strokeWidth="2"
      />
      {art === 'cat-hat' && (
        <g>
          <polygon points="78,72 86,46 102,64" fill="#fb923c" />
          <polygon points="142,72 134,46 118,64" fill="#fb923c" />
          <circle cx="110" cy="90" r="34" fill="#fdba74" />
          <circle cx="98" cy="86" r="5" fill="#1e1b4b" />
          <circle cx="122" cy="86" r="5" fill="#1e1b4b" />
          <polygon points="106,96 114,96 110,101" fill="#ec4899" />
          <rect x="82" y="48" width="56" height="8" rx="4" fill="#0f172a" />
          <rect x="92" y="18" width="36" height="32" rx="4" fill="#1e293b" />
          <rect x="92" y="42" width="36" height="6" fill="#dc2626" />
        </g>
      )}
      {art === 'teddy-mittens' && (
        <g>
          <circle cx="84" cy="52" r="14" fill="#b45309" />
          <circle cx="136" cy="52" r="14" fill="#b45309" />
          <circle cx="110" cy="78" r="32" fill="#d97706" />
          <ellipse cx="110" cy="88" rx="14" ry="10" fill="#fde68a" />
          <circle cx="98" cy="72" r="4.5" fill="#1e1b4b" />
          <circle cx="122" cy="72" r="4.5" fill="#1e1b4b" />
          <circle cx="110" cy="84" r="4" fill="#451a03" />
          <circle cx="64" cy="112" r="15" fill="#ef4444" stroke="#fef08a" strokeWidth="2.5" />
          <circle cx="156" cy="112" r="15" fill="#ef4444" stroke="#fef08a" strokeWidth="2.5" />
        </g>
      )}
      {art === 'duck-tree' && (
        <g>
          <polygon points="110,58 72,126 148,126" fill="#16a34a" />
          <rect x="103" y="126" width="14" height="14" fill="#7c4a21" />
          <ellipse cx="110" cy="46" rx="18" ry="12" fill="#facc15" />
          <circle cx="122" cy="34" r="10" fill="#fde047" />
          <polygon points="131,33 142,36 131,39" fill="#f97316" />
          <circle cx="125" cy="32" r="2.5" fill="#1e1b4b" />
        </g>
      )}
      {art === 'penguin-fish' && (
        <g>
          <ellipse cx="94" cy="88" rx="28" ry="38" fill="#1e293b" />
          <ellipse cx="94" cy="96" rx="17" ry="26" fill="#f8fafc" />
          <circle cx="86" cy="70" r="4" fill="#fff" />
          <circle cx="87" cy="70" r="2" fill="#0f172a" />
          <polygon points="94,76 106,80 94,84" fill="#f97316" />
          {/* Happy Silver-Blue Fish */}
          <ellipse cx="150" cy="82" rx="22" ry="12" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="2" />
          <polygon points="170,82 184,70 184,94" fill="#0284c7" />
          <circle cx="139" cy="79" r="3" fill="#0f172a" />
        </g>
      )}
      {art === 'dog-carrot' && (
        <g>
          <ellipse cx="76" cy="86" rx="14" ry="26" fill="#92400e" />
          <ellipse cx="144" cy="86" rx="14" ry="26" fill="#92400e" />
          <circle cx="110" cy="82" r="34" fill="#d97706" />
          <circle cx="97" cy="76" r="5" fill="#1e1b4b" />
          <circle cx="123" cy="76" r="5" fill="#1e1b4b" />
          <polygon points="106,84 162,92 106,99" fill="#f97316" stroke="#9a3412" strokeWidth="2" />
        </g>
      )}
      {art === 'tree-star' && (
        <g>
          <polygon points="110,48 68,124 152,124" fill="#16a34a" stroke="#14532d" strokeWidth="2" />
          <rect x="102" y="124" width="16" height="14" fill="#7c4a21" />
          <circle cx="96" cy="94" r="5.5" fill="#ef4444" />
          <circle cx="124" cy="104" r="5.5" fill="#38bdf8" />
          <circle cx="110" cy="82" r="5.5" fill="#f59e0b" />
          {/* Shining Gold Star on Top */}
          <polygon
            points="110,16 116,30 132,30 119,39 124,53 110,44 96,53 101,39 88,30 104,30"
            fill="#facc15"
            stroke="#fef9c3"
            strokeWidth="2"
          />
        </g>
      )}
      {art === 'rabbit-socks' && (
        <g>
          <rect x="82" y="18" width="18" height="46" rx="9" fill="#ec4899" stroke="#fff" strokeWidth="2" />
          <rect x="120" y="18" width="18" height="46" rx="9" fill="#38bdf8" stroke="#fff" strokeWidth="2" />
          <circle cx="110" cy="92" r="32" fill="#f1f5f9" />
          <circle cx="98" cy="86" r="4.5" fill="#1e1b4b" />
          <circle cx="122" cy="86" r="4.5" fill="#1e1b4b" />
          <polygon points="106,96 114,96 110,101" fill="#fb7185" />
        </g>
      )}
      {art === 'snowman-scarf' && (
        <g>
          <circle cx="110" cy="110" r="28" fill="#f8fafc" />
          <circle cx="110" cy="64" r="22" fill="#ffffff" />
          <circle cx="103" cy="59" r="3" fill="#0f172a" />
          <circle cx="117" cy="59" r="3" fill="#0f172a" />
          <polygon points="110,66 126,69 110,72" fill="#f97316" />
          {/* Warm Red Scarf */}
          <rect x="88" y="80" width="44" height="10" rx="5" fill="#ef4444" stroke="#fecaca" strokeWidth="1.5" />
          <rect x="116" y="88" width="11" height="24" rx="4" fill="#dc2626" />
        </g>
      )}
    </svg>
  );
};

export const Challenge2SwapGame: React.FC<MiniGameCommonProps> = ({
  locale,
  students,
  activeStudentIndex,
  onSelectStudent,
  onNextStudent,
  onFluffSpeak,
  onCompleteChallenge,
  onClose,
}) => {
  const [state, setState] = useState(createSwapGameState);
  const c2 = locale.challenge2;

  const activeName = getActiveStudentName(
    students,
    activeStudentIndex,
    locale.onboarding.participantSingular
  );
  const currentCard = c2.cards[Math.min(state.cardIndex, c2.cards.length - 1)];
  const currentGuide = c2.guideSteps[Math.min(state.guideStepIndex, c2.guideSteps.length - 1)];

  const handleDetectiveAnswer = (choice: 'yes' | 'no') => {
    const res = answerDetectiveCard(state, choice);
    setState(res.state);
    if (res.isCorrect) {
      soundEngine.playFix();
      if (currentCard.answer === 'yes') {
        onFluffSpeak(c2.yesSpeech, 'celebrate');
      } else {
        onFluffSpeak(c2.noCorrectionSpeech(currentCard.correction), 'celebrate');
      }
    } else {
      soundEngine.playGiggle();
      onFluffSpeak(c2.tryAgainSpeech, 'oops');
    }
  };

  const handleNextCard = () => {
    const next = nextDetectiveCard(state);
    setState(next);
    onNextStudent();
    if (next.phase === 'phaseB') {
      onFluffSpeak(c2.guideSteps[0].wrongPrompt, 'oops');
    } else {
      const nextCard = c2.cards[next.cardIndex];
      onFluffSpeak(nextCard.prompt, 'none');
    }
  };

  const handleGuideCorrect = () => {
    soundEngine.playGiggle();
    setState((prev) => answerGuideFluff(prev));
    onFluffSpeak(currentGuide.fixedFeedback, 'giggle');
  };

  const handleNextGuide = () => {
    const next = nextGuideFluffStep(state);
    setState(next);
    onNextStudent();
    if (next.phase === 'phaseB') {
      onFluffSpeak(c2.guideSteps[next.guideStepIndex].wrongPrompt, 'oops');
    } else {
      onFluffSpeak(c2.phaseBDoneSpeech, 'celebrate');
    }
  };

  return (
    <ChallengeOverlayShell
      locale={locale}
      challengeId={2}
      phase={state.phase}
      phaseALabel={c2.phaseATitle}
      phaseBLabel={c2.phaseBTitle}
      closureLabel={locale.challenges[2].shortTitle}
      onJumpPhase={(phase) => setState((prev) => ({ ...prev, phase }))}
      students={students}
      activeStudentIndex={activeStudentIndex}
      onSelectStudent={onSelectStudent}
      onNextStudent={onNextStudent}
      promptToSpeak={
        state.phase === 'phaseA'
          ? currentCard.prompt
          : state.phase === 'phaseB'
            ? currentGuide.wrongPrompt
            : c2.phaseBDoneSpeech
      }
      onRepeatPrompt={() => {
        if (state.phase === 'phaseA') {
          onFluffSpeak(currentCard.prompt, 'none');
        } else if (state.phase === 'phaseB') {
          onFluffSpeak(currentGuide.wrongPrompt, 'oops');
        } else {
          onFluffSpeak(c2.phaseBDoneSpeech, 'celebrate');
        }
      }}
      onFixNow={onCompleteChallenge}
      onClose={onClose}
    >
      {state.phase === 'phaseA' && (
        <div className="flex flex-col gap-4 lg:gap-5">
          <div className="flex items-center justify-between rounded-2xl border border-amber-200/20 bg-white/6 px-4 py-3 lg:px-5 lg:py-4">
            <div>
              <p className="text-xs font-extrabold tracking-wide text-amber-300 uppercase lg:text-sm">
                {c2.phaseATitle}
              </p>
              <p className="mt-0.5 text-sm text-amber-50 lg:text-xl">
                <strong className="text-teal-300">{activeName}</strong> · {c2.phaseAInstruction}
              </p>
            </div>
            <span className="font-display shrink-0 rounded-xl bg-amber-400/20 px-3 py-1.5 text-xs font-bold text-amber-200 tabular-nums lg:text-base">
              {c2.cardProgress(state.cardIndex + 1, DETECTIVE_CARD_SPECS.length)}
            </span>
          </div>

          <div className="grid grid-cols-1 items-center gap-5 rounded-2xl border-2 border-amber-200/25 bg-white/7 p-5 sm:grid-cols-[260px_1fr] lg:grid-cols-[380px_1fr] lg:gap-7 lg:p-7">
            <div className="mx-auto flex w-full justify-center">
              <DetectiveSceneIllustration art={currentCard.id} />
            </div>

            <div className="flex flex-col gap-4 lg:gap-5">
              <h3 className="font-display text-2xl leading-snug font-bold text-white lg:text-4xl">
                {currentCard.prompt}
              </h3>

              <div className="grid grid-cols-2 gap-3.5 lg:gap-4">
                <button
                  type="button"
                  onClick={() => handleDetectiveAnswer('yes')}
                  className="font-display inline-flex min-h-[62px] cursor-pointer items-center justify-center gap-2.5 rounded-2xl border-2 border-emerald-300/70 bg-emerald-600 px-5 py-3 text-xl font-bold text-white shadow-md transition-transform hover:scale-[1.03] hover:bg-emerald-500 active:scale-95 lg:min-h-[78px] lg:text-3xl"
                >
                  <ThumbsUp className="h-6 w-6 lg:h-8 lg:w-8" aria-hidden="true" />
                  <span>{c2.yesBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDetectiveAnswer('no')}
                  className="font-display inline-flex min-h-[62px] cursor-pointer items-center justify-center gap-2.5 rounded-2xl border-2 border-rose-300/70 bg-rose-600 px-5 py-3 text-xl font-bold text-white shadow-md transition-transform hover:scale-[1.03] hover:bg-rose-500 active:scale-95 lg:min-h-[78px] lg:text-3xl"
                >
                  <ThumbsDown className="h-6 w-6 lg:h-8 lg:w-8" aria-hidden="true" />
                  <span>{c2.noBtn}</span>
                </button>
              </div>

              {state.cardFeedback === 'try-again' && (
                <p className="rounded-xl border border-amber-300/40 bg-amber-500/15 px-4 py-2.5 text-base font-bold text-amber-200 lg:text-lg">
                  {activeName}: {c2.tryAgainBadge}
                </p>
              )}

              {state.cardFeedback === 'correct' && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-emerald-300/50 bg-emerald-500/18 px-4 py-3 lg:px-5 lg:py-4">
                  <div>
                    <span className="text-xs font-extrabold tracking-wide text-emerald-200 uppercase">
                      {currentCard.answer === 'yes' ? c2.confirmationLabel : c2.correctionLabel}
                    </span>
                    <p className="font-display text-xl font-bold text-white lg:text-3xl">
                      “{currentCard.answer === 'yes' ? currentCard.affirmation : currentCard.correction}”
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleNextCard}
                    className="font-display inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-base font-bold text-[#1e1208] hover:bg-amber-300 lg:min-h-[54px] lg:text-lg"
                  >
                    <span>
                      {state.cardIndex + 1 >= DETECTIVE_CARD_SPECS.length
                        ? c2.goToPhaseBBtn
                        : c2.nextCardBtn}
                    </span>
                    <ArrowRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {state.phase === 'phaseB' && (
        <div className="flex flex-col gap-4 lg:gap-6">
          <div className="flex items-center justify-between rounded-2xl border border-amber-200/20 bg-white/6 px-4 py-3 lg:px-5 lg:py-4">
            <div>
              <p className="text-xs font-extrabold tracking-wide text-amber-300 uppercase lg:text-sm">
                {c2.phaseBTitle}
              </p>
              <p className="mt-0.5 text-sm text-amber-50 lg:text-xl">
                <strong className="text-teal-300">{activeName}</strong> · {c2.phaseBInstruction}
              </p>
            </div>
            <span className="font-display shrink-0 rounded-xl bg-amber-400/20 px-3 py-1.5 text-xs font-bold text-amber-200 tabular-nums lg:text-base">
              {state.guideStepIndex + 1} / {GUIDE_FLUFF_SPECS.length}
            </span>
          </div>

          <div className="flex flex-col items-center gap-5 rounded-2xl border-2 border-rose-300/40 bg-gradient-to-b from-rose-500/14 to-amber-500/8 p-6 text-center lg:gap-6 lg:p-9">
            <span className="rounded-full border border-rose-300/45 bg-rose-500/25 px-4 py-1.5 text-xs font-extrabold tracking-wide text-rose-100 uppercase lg:text-sm">
              {c2.guideWrongSayNo}
            </span>

            <h3 className="font-display text-3xl font-bold text-white lg:text-5xl">
              “{currentGuide.wrongPrompt}”
            </h3>

            {!state.guideAnswered ? (
              <button
                type="button"
                onClick={handleGuideCorrect}
                className="font-display inline-flex min-h-[60px] cursor-pointer items-center gap-2.5 rounded-2xl bg-rose-500 px-8 py-3.5 text-xl font-bold text-white shadow-lg transition-transform hover:scale-105 hover:bg-rose-400 lg:min-h-[68px] lg:text-2xl"
              >
                <CheckCircle2 className="h-6 w-6 lg:h-7 lg:w-7" aria-hidden="true" />
                <span>{c2.guideFixBtn(currentGuide.correctBodyPart)}</span>
              </button>
            ) : (
              <div className="flex flex-col items-center gap-4">
                <p className="font-display text-xl font-bold text-emerald-300 lg:text-3xl">
                  {c2.guidePointPrompt(currentGuide.correctBodyPart)}
                </p>
                <button
                  type="button"
                  onClick={handleNextGuide}
                  className="font-display inline-flex min-h-[54px] cursor-pointer items-center gap-2 rounded-2xl bg-amber-400 px-7 py-3 text-lg font-bold text-[#1e1208] hover:bg-amber-300 lg:min-h-[60px] lg:text-xl"
                >
                  <span>
                    {state.guideStepIndex + 1 >= GUIDE_FLUFF_SPECS.length
                      ? c2.flyToSnowmanBtn
                      : c2.nextCardBtn}
                  </span>
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {state.phase === 'closure' && (
        <div className="flex flex-col items-center gap-5 rounded-2xl border-2 border-amber-300/45 bg-gradient-to-b from-amber-500/15 to-amber-500/5 p-7 text-center lg:p-10">
          <p className="max-w-xl text-base text-amber-100/95 lg:text-2xl">
            {c2.phaseCompletePrompt}
          </p>
          <button
            type="button"
            onClick={onCompleteChallenge}
            className="font-display inline-flex min-h-[60px] cursor-pointer items-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 px-8 py-3.5 text-xl font-bold text-[#1e1208] shadow-lg transition-transform hover:scale-105 lg:min-h-[68px] lg:text-2xl"
          >
            <Sparkles className="h-6 w-6" aria-hidden="true" />
            <span>{c2.flyToSnowmanBtn}</span>
          </button>
        </div>
      )}
    </ChallengeOverlayShell>
  );
};
