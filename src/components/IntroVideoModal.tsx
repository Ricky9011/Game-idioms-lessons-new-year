import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Home, RotateCcw, Volume2, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import type { LocaleBundle, StudyLanguage } from '../i18n/types';

const INTRO_VIDEO_SRC = '/assets/aistudio/gemini_generated_video_0a95f4b4_4ded5119.mp4';

export function getIntroNarrationSrc(lang: StudyLanguage): string {
  return `/assets/audio/intro-${lang}.wav`;
}

interface IntroVideoModalProps {
  open: boolean;
  locale: LocaleBundle;
  onFinish: () => void;
  onGoHome?: () => void;
}

export const IntroVideoModal: React.FC<IntroVideoModalProps> = ({
  open,
  locale,
  onFinish,
  onGoHome,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const narrationRef = useRef<HTMLAudioElement | null>(null);
  const beats = locale.onboarding.videoBeats;
  const narrationSrc = getIntroNarrationSrc(locale.lang);

  const [activeBeatIdx, setActiveBeatIdx] = useState(0);
  const [ended, setEnded] = useState(false);
  const [needsManualPlay, setNeedsManualPlay] = useState(false);

  const sfxTriggeredRef = useRef<{ shimmer: boolean; shake: boolean }>({
    shimmer: false,
    shake: false,
  });
  const narrationFinishedRef = useRef(false);

  const stopAllMedia = useCallback(() => {
    soundEngine.stopSpeech();
    soundEngine.stopIntroVideoScore();
    const audio = narrationRef.current;
    if (audio) {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // Ignore media reset errors
      }
    }
    const vid = videoRef.current;
    if (vid) {
      try {
        vid.pause();
      } catch {
        // Ignore pause errors
      }
    }
  }, []);

  const resetAndPlay = useCallback(() => {
    setEnded(false);
    setNeedsManualPlay(false);
    setActiveBeatIdx(0);
    narrationFinishedRef.current = false;
    sfxTriggeredRef.current = { shimmer: false, shake: false };

    soundEngine.stopSpeech();
    soundEngine.stopIntroVideoScore();
    const ctx = soundEngine.ensure();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const vid = videoRef.current;
    const audio = narrationRef.current;

    if (vid) {
      // Strictly keep original video track muted (zero Russian audio ever!)
      vid.muted = true;
      vid.volume = 0;
      vid.currentTime = 0;
    }

    if (audio) {
      // Apply Fluff's soft bubbly Pixar pitch lift on the studio WAV narration
      const pitchable = audio as HTMLAudioElement & {
        preservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
      };
      pitchable.preservesPitch = false;
      pitchable.webkitPreservesPitch = false;
      audio.playbackRate = 1.06;
      audio.muted = soundEngine.isMuted();
      audio.volume = soundEngine.isMuted() ? 0 : 1;
      audio.currentTime = 0;
    }

    const playVideoPromise = vid ? vid.play() : Promise.resolve();
    const playAudioPromise =
      audio && !soundEngine.isMuted() ? audio.play() : Promise.resolve();

    Promise.all([playVideoPromise, playAudioPromise])
      .then(() => {
        setNeedsManualPlay(false);
        soundEngine.startIntroVideoScore();
        soundEngine.playSparkle();
        sfxTriggeredRef.current.shimmer = true;
      })
      .catch(() => {
        // If browser autoplay policy blocked the unmuted narration track, show the big one-tap button
        setNeedsManualPlay(true);
      });
  }, []);

  useEffect(() => {
    if (!open) {
      stopAllMedia();
      return;
    }
    resetAndPlay();
    return () => {
      stopAllMedia();
    };
  }, [open, resetAndPlay, stopAllMedia]);

  if (!open) return null;

  const handleNarrationTimeUpdate = () => {
    const audio = narrationRef.current;
    if (!audio) return;
    audio.muted = soundEngine.isMuted();
    audio.volume = soundEngine.isMuted() ? 0 : 1;

    const dur = audio.duration && Number.isFinite(audio.duration) ? audio.duration : 11.5;
    const progress = audio.currentTime / dur;

    if (progress < 0.36) {
      if (activeBeatIdx !== 0) setActiveBeatIdx(0);
    } else if (progress < 0.68) {
      if (activeBeatIdx !== 1) setActiveBeatIdx(1);
      if (!sfxTriggeredRef.current.shake) {
        sfxTriggeredRef.current.shake = true;
        soundEngine.playMixUp();
      }
    } else {
      if (activeBeatIdx !== 2) setActiveBeatIdx(2);
    }
  };

  const handleVideoTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid) return;
    // Guarantee original mp4 stays muted at all times
    if (!vid.muted) vid.muted = true;
    if (vid.volume !== 0) vid.volume = 0;
  };

  const handleVideoEnded = () => {
    const vid = videoRef.current;
    // Keep the magical globe visuals moving gently if Fluff is still finishing his final sentence
    if (!narrationFinishedRef.current && vid) {
      vid.currentTime = 0;
      void vid.play().catch(() => {});
      return;
    }
    setEnded(true);
    soundEngine.stopIntroVideoScore();
  };

  const handleNarrationEnded = () => {
    narrationFinishedRef.current = true;
    setEnded(true);
    soundEngine.stopIntroVideoScore();
    const vid = videoRef.current;
    if (vid && !vid.paused) {
      vid.pause();
    }
  };

  const ob = locale.onboarding;
  const currentCaption = beats[activeBeatIdx]?.caption ?? beats[0].caption;
  const homeLabel =
    locale.lang === 'es' ? 'Inicio' : locale.lang === 'pt' ? 'Início' : 'Home';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ob.videoTitle}
      data-testid="intro-video-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d080c]/95 p-5"
    >
      {/* Pre-baked studio Pixar voice track for the active language (ES / PT / EN) */}
      <audio
        ref={narrationRef}
        src={narrationSrc}
        preload="auto"
        data-testid="intro-narration-audio"
        onTimeUpdate={handleNarrationTimeUpdate}
        onEnded={handleNarrationEnded}
      />

      <div className="flex w-full max-w-[940px] flex-col overflow-hidden rounded-[26px] border-2 border-amber-200/30 bg-[#1b1210] shadow-[0_30px_80px_rgba(0,0,0,0.8)]">
        {/* Video Viewport */}
        <div className="relative aspect-video w-full bg-black">
          <video
            ref={videoRef}
            src={INTRO_VIDEO_SRC}
            autoPlay
            muted
            playsInline
            onPlay={() => {
              const audio = narrationRef.current;
              if (audio && !audio.paused) {
                setNeedsManualPlay(false);
              }
            }}
            onTimeUpdate={handleVideoTimeUpdate}
            onEnded={handleVideoEnded}
            className="h-full w-full object-cover"
          />

          {/* Top-Right Home / Close Escape */}
          {onGoHome && (
            <button
              type="button"
              data-testid="video-go-home-btn"
              aria-label={homeLabel}
              onClick={() => {
                stopAllMedia();
                onGoHome();
              }}
              className="absolute top-3.5 right-3.5 z-10 inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-white/25 bg-black/65 px-3.5 text-xs font-bold text-amber-100 transition-colors hover:bg-black/85 hover:text-white"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>{homeLabel}</span>
              <X className="h-4 w-4 opacity-75" aria-hidden="true" />
            </button>
          )}

          {needsManualPlay && (
            <button
              type="button"
              data-testid="tap-video-audio-btn"
              onClick={resetAndPlay}
              className="font-display absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full border-2 border-amber-100 bg-amber-400 px-7 py-3.5 text-xl font-bold text-[#1e120a] shadow-2xl transition-transform hover:scale-105"
            >
              {ob.videoTapAudioCta}
            </button>
          )}

          {/* Synchronized Kid-Friendly Captions in Active Study Language */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center px-3.5 pt-10 pb-3 sm:px-6 sm:pt-16 sm:pb-6"
            style={{
              background:
                'linear-gradient(to top, rgba(10, 6, 4, 0.92) 0%, rgba(10, 6, 4, 0.45) 58%, transparent 100%)',
            }}
          >
            <p
              data-testid="intro-video-caption"
              className="font-display max-w-[44ch] text-center text-[1rem] leading-snug font-bold text-amber-50 drop-shadow-[0_2px_8px_rgba(0,0,0,0.92)] sm:text-[clamp(1.25rem,2.5vw,1.95rem)]"
            >
              “{currentCaption}”
            </p>
          </div>
        </div>

        {/* Clean Controls Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-amber-200/15 bg-[#19100c] px-6 py-4">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-200/85">
            <Volume2 className="h-4 w-4 text-amber-300" aria-hidden="true" />
            <span>
              {ob.videoTitle} · {locale.languageDisplayName}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={resetAndPlay}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-amber-200/20 bg-white/8 px-4 py-2 text-sm font-bold text-amber-100 transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:outline-none"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{ob.videoReplayCta}</span>
            </button>

            <button
              type="button"
              data-testid="enter-globe-from-video-btn"
              onClick={() => {
                stopAllMedia();
                onFinish();
              }}
              className="font-display inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-amber-400 px-6 py-2 text-base font-bold text-[#1e120a] transition-colors hover:bg-amber-300 focus-visible:ring-2 focus-visible:ring-amber-200 focus-visible:outline-none"
            >
              <span>{ended ? ob.videoEnterGlobeCta : ob.videoSkipCta}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
