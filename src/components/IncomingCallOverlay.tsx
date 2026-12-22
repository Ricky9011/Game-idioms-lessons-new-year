import React, { useEffect, useState } from 'react';
import { Home, PhoneCall, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import type { LocaleBundle } from '../i18n/types';
import { loadMattedCharacterImage } from '../utils/fluffMatte';
import { FLUFF_ORIGINAL_SRC } from './FluffCharacter';

interface IncomingCallOverlayProps {
  visible: boolean;
  locale: LocaleBundle;
  onAnswerAutoVideo: () => void;
  onSkipToGlobe: () => void;
  onGoHome: () => void;
}

export const IncomingCallOverlay: React.FC<IncomingCallOverlayProps> = ({
  visible,
  locale,
  onAnswerAutoVideo,
  onSkipToGlobe,
  onGoHome,
}) => {
  const [mattedSrc, setMattedSrc] = useState<string | null>(null);
  const [audioReady, setAudioReady] = useState(false);

  useEffect(() => {
    let active = true;
    loadMattedCharacterImage(FLUFF_ORIGINAL_SRC).then((url) => {
      if (active) setMattedSrc(url);
    });
    return () => {
      active = false;
    };
  }, []);

  // Preload the static studio Pixar intro WAV while Fluff is ringing (zero API quota!)
  useEffect(() => {
    if (!visible) return;
    let active = true;
    setAudioReady(false);
    fetch(`/assets/audio/intro-${locale.lang}.wav`, { cache: 'force-cache' })
      .catch(() => {})
      .finally(() => {
        if (active) setAudioReady(true);
      });
    return () => {
      active = false;
    };
  }, [visible, locale.lang]);

  if (!visible) return null;

  const ob = locale.onboarding;
  const homeLabel =
    locale.lang === 'es' ? 'Inicio' : locale.lang === 'pt' ? 'Início' : 'Home';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="call-heading"
      data-testid="incoming-call-overlay"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6"
      style={{
        background:
          'radial-gradient(circle at 50% 42%, #241b44 0%, #0d0818 100%)',
      }}
    >
      <div className="mb-4 text-center">
        <p className="text-xs font-extrabold tracking-[0.22em] text-amber-300/95 uppercase">
          {ob.incomingCallBadge}
        </p>
      </div>

      <div className="relative w-full max-w-[460px] rounded-[26px] border-2 border-amber-200/30 bg-[#1b1428] px-6 pt-13 pb-8 text-center shadow-[0_28px_72px_rgba(0,0,0,0.72)] sm:rounded-[30px] sm:px-8 sm:py-9">
        {/* Top-Right Home / Close Control */}
        <button
          type="button"
          data-testid="call-go-home-btn"
          aria-label={homeLabel}
          onClick={() => {
            soundEngine.stopRing();
            soundEngine.stopSpeech();
            onGoHome();
          }}
          className="absolute top-4 right-4 inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border border-white/15 bg-white/8 px-3 text-xs font-bold text-amber-100/85 transition-colors hover:bg-white/16 hover:text-white"
        >
          <Home className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{homeLabel}</span>
          <X className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
        </button>

        <div className="animate-call-ring mx-auto mb-5 flex h-[168px] w-[168px] items-end justify-center overflow-hidden rounded-full border-4 border-amber-200/80 bg-[radial-gradient(circle_at_50%_35%,#38bdf8_0%,#1d4ed8_62%,#1e1b4b_100%)]">
          <img
            src={mattedSrc ?? FLUFF_ORIGINAL_SRC}
            alt="Fluff"
            referrerPolicy="no-referrer"
            className="h-[160px] w-auto translate-y-2 object-contain"
            style={{
              opacity: mattedSrc ? 1 : 0,
              transition: 'opacity 0.25s ease',
            }}
          />
        </div>

        <h1
          id="call-heading"
          className="font-display mb-2 text-[clamp(1.9rem,3.4vw,2.6rem)] leading-tight font-bold text-white"
          style={{ textWrap: 'balance' }}
        >
          {ob.incomingCallTitle}
        </h1>
        <p className="mx-auto mb-7 max-w-[34ch] text-[15px] leading-relaxed text-amber-100/85">
          {ob.incomingCallSubtitle}
        </p>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            data-start="true"
            data-testid="answer-call-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              const ctx = soundEngine.ensure();
              if (ctx && ctx.state === 'suspended') {
                void ctx.resume().catch(() => {});
              }
              onAnswerAutoVideo();
            }}
            className="font-display inline-flex min-h-[58px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl border-2 border-emerald-200/80 bg-emerald-600 px-6 py-3 text-xl font-bold text-white shadow-[0_12px_30px_rgba(16,185,129,0.42)] transition-transform duration-150 hover:scale-[1.02] hover:bg-emerald-500 active:scale-[0.98] focus-visible:ring-4 focus-visible:ring-emerald-300 focus-visible:outline-none"
          >
            <PhoneCall className="h-6 w-6" aria-hidden="true" />
            <span>{ob.answerCallCta}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              soundEngine.ensure();
              onSkipToGlobe();
            }}
            className="cursor-pointer py-1.5 text-xs font-semibold text-amber-200/70 underline-offset-4 transition-colors hover:text-amber-100 hover:underline"
          >
            {ob.skipVideoLink}
          </button>
        </div>

        {!audioReady && (
          <p className="mt-3 text-[11px] font-medium text-amber-200/55">
            {ob.audioPreparingHint}
          </p>
        )}
      </div>
    </div>
  );
};
