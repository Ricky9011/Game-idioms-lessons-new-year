import React, { useEffect, useState } from 'react';
import { type FluffMood } from '../types/snowGlobe';
import { loadMattedCharacterImage } from '../utils/fluffMatte';

export const FLUFF_ORIGINAL_SRC = '/assets/aistudio/imagen_e442c1df.png';

export type FluffReaction = 'none' | 'celebrate' | 'giggle' | 'oops';

interface FluffCharacterProps {
  speechText: string;
  speechKey: number;
  mood: FluffMood;
  reaction?: FluffReaction;
  reactionKey?: number;
  hasCarrotAndHat: boolean;
  bouncing: boolean;
  isTalking: boolean;
  frozen?: boolean;
  compact?: boolean;
  onTickleFluff: (clientX: number, clientY: number) => void;
  onClickCarrotHat: (clientX: number, clientY: number) => void;
  characterRef: React.RefObject<HTMLDivElement | null>;
}

export const FluffCharacter: React.FC<FluffCharacterProps> = ({
  speechText,
  speechKey,
  mood,
  reaction = 'none',
  reactionKey = 0,
  hasCarrotAndHat,
  bouncing,
  isTalking,
  frozen = false,
  compact = false,
  onTickleFluff,
  onClickCarrotHat,
  characterRef,
}) => {
  const [mattedSrc, setMattedSrc] = useState<string | null>(null);
  const [isBlinking, setIsBlinking] = useState(false);

  useEffect(() => {
    let active = true;
    loadMattedCharacterImage(FLUFF_ORIGINAL_SRC).then((url) => {
      if (active) setMattedSrc(url);
    });
    return () => {
      active = false;
    };
  }, []);

  // Natural Pixar-style randomized blink loop (eyes stay 100% open between crisp 165ms blinks)
  useEffect(() => {
    let waitTimer = 0;
    let blinkTimer = 0;
    let doubleTimer = 0;
    let cancelled = false;

    const scheduleNextBlink = () => {
      if (cancelled) return;
      const delayMs = 2800 + Math.random() * 2600;
      waitTimer = window.setTimeout(() => {
        if (cancelled) return;
        setIsBlinking(true);
        blinkTimer = window.setTimeout(() => {
          if (cancelled) return;
          setIsBlinking(false);
          // Occasional cute double-blink (25% chance)
          if (Math.random() < 0.25) {
            doubleTimer = window.setTimeout(() => {
              if (cancelled) return;
              setIsBlinking(true);
              blinkTimer = window.setTimeout(() => {
                if (!cancelled) {
                  setIsBlinking(false);
                  scheduleNextBlink();
                }
              }, 145);
            }, 130);
          } else {
            scheduleNextBlink();
          }
        }, 165);
      }, delayMs);
    };

    scheduleNextBlink();
    return () => {
      cancelled = true;
      window.clearTimeout(waitTimer);
      window.clearTimeout(blinkTimer);
      window.clearTimeout(doubleTimer);
    };
  }, []);

  const motionClass = frozen
    ? 'scale-[1.02] drop-shadow-[0_0_24px_rgba(125,211,252,0.85)]'
    : reaction === 'giggle'
      ? 'fluff-giggle'
      : reaction === 'oops'
        ? 'fluff-oops'
        : isTalking
          ? 'fluff-talking'
          : mood === 'party'
            ? 'fluff-party'
            : bouncing
              ? 'fluff-bounce'
              : 'fluff-idle';

  const happySquint = !frozen && (reaction === 'giggle' || reaction === 'celebrate');
  const showBlushGlow = happySquint || mood === 'party' || mood === 'happy';
  const showExcitedSparkles = !frozen && (mood === 'party' || reaction === 'celebrate');

  return (
    <section
      aria-label="Fluff the friendly monster"
      data-frozen={frozen ? 'true' : 'false'}
      className={`pointer-events-auto relative flex flex-col items-center justify-end transition-all duration-300 ${
        compact
          ? 'mt-0 w-[160px] md:mt-[10vh] md:w-[min(27vh,19vw,235px)]'
          : 'mt-0 w-[min(44vw,22vh,178px)] md:mt-[15vh] md:w-[min(39vh,30vw,350px)]'
      }`}
    >
      {/* Storybook Speech Bubble */}
      <div
        key={speechKey}
        data-testid="fluff-speech-bubble"
        role="status"
        aria-live="polite"
        className={`animate-bubble-pop font-display relative z-[26] mb-1.5 rounded-[20px] border-[3px] border-amber-200/90 bg-[#fffdf7] px-3 py-1.5 text-center leading-snug font-bold text-[#1e1b3a] shadow-[0_14px_32px_rgba(0,0,0,0.45)] md:mb-2 md:rounded-[22px] md:px-3.5 md:py-2 ${
          compact
            ? 'max-w-[235px] min-w-[155px] text-[clamp(0.78rem,1.05vw,0.98rem)]'
            : 'max-w-[min(86vw,310px)] min-w-[200px] text-[0.88rem] md:max-w-[265px] md:min-w-[195px] md:text-[clamp(0.86rem,1.3vw,1.12rem)]'
        }`}
      >
        {speechText}
        <span
          aria-hidden="true"
          className="absolute -bottom-[13px] left-1/2 -translate-x-1/2 border-x-[12px] border-t-[13px] border-x-transparent border-t-[#fffdf7]"
        />
      </div>

      {/* 3D Fluff Character Stage */}
      <div
        ref={characterRef}
        data-testid="fluff-character"
        data-mood={mood}
        data-reaction={reaction}
        data-blinking={isBlinking ? 'true' : 'false'}
        data-talking={isTalking ? 'true' : 'false'}
        className="relative flex w-full items-end justify-center"
      >
        {/* Tabletop grounding shadow under Fluff's feet */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-2 h-8 w-[68%] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(12, 5, 2, 0.72) 0%, rgba(12, 5, 2, 0.25) 58%, transparent 78%)',
          }}
        />

        {/* Animated Character Container */}
        <div className={`relative w-[92%] ${motionClass}`}>
          {/* Primary Clickable Fluff Body Button */}
          <button
            type="button"
            onClick={(e) => onTickleFluff(e.clientX, e.clientY)}
            aria-label="Tickle Fluff to hear him giggle and cheer"
            className="block w-full cursor-pointer rounded-3xl border-0 bg-transparent p-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
          >
            <img
              src={mattedSrc ?? FLUFF_ORIGINAL_SRC}
              alt="Fluff, a cute turquoise 3D monster with lilac spots, floppy pink-lined ears, and big amber eyes"
              referrerPolicy="no-referrer"
              draggable={false}
              className="block h-auto w-full select-none"
              style={{
                opacity: mattedSrc ? 1 : 0,
                transition: 'opacity 0.28s ease',
              }}
            />
          </button>

          {/* Expressive Pixar Facial Overlay: Eyes Open by Default + Crisp Blinks + Emotions */}
          {mattedSrc && (
            <svg
              aria-hidden="true"
              viewBox="0 0 300 400"
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            >
              <defs>
                <radialGradient id="furEyelidSoft" cx="50%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#94e2ec" />
                  <stop offset="68%" stopColor="#68c1d0" />
                  <stop offset="100%" stopColor="#4aa2b5" />
                </radialGradient>
                <radialGradient id="rosyCheekGlow" cx="50%" cy="50%" r="55%">
                  <stop offset="0%" stopColor="#f472b6" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#f472b6" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Soft Warm Rosy Cheek Glow when Happy, Giggling, or in Party Mode */}
              <g
                style={{
                  opacity: showBlushGlow ? 1 : 0,
                  transition: 'opacity 0.35s ease',
                }}
              >
                <ellipse cx="92" cy="162" rx="22" ry="14" fill="url(#rosyCheekGlow)" />
                <ellipse cx="208" cy="162" rx="22" ry="14" fill="url(#rosyCheekGlow)" />
              </g>

              {/* Sparkling Catchlights in Open Amber Eyes during Party / Celebration */}
              {showExcitedSparkles && !isBlinking && !happySquint && (
                <g className="fluff-eye-twinkle">
                  <path
                    d="M 112 126 L 114 131 L 119 133 L 114 135 L 112 140 L 110 135 L 105 133 L 110 131 Z"
                    fill="#fffbeb"
                  />
                  <path
                    d="M 181 126 L 183 131 L 188 133 L 183 135 L 181 140 L 179 135 L 174 133 L 179 131 Z"
                    fill="#fffbeb"
                  />
                </g>
              )}

              {/* Natural Soft-Fur Blink Eyelids: 100% HIDDEN (opacity: 0) when eyes are open! */}
              <g
                data-testid="fluff-blink-lids"
                style={{
                  opacity: isBlinking && !happySquint ? 1 : 0,
                  transformOrigin: '150px 114px',
                  transform: isBlinking && !happySquint ? 'scaleY(1)' : 'scaleY(0.08)',
                  transition: 'opacity 0.06s ease, transform 0.08s ease-out',
                }}
              >
                <ellipse cx="116" cy="134" rx="26" ry="20" fill="url(#furEyelidSoft)" />
                <path
                  d="M 93 137 Q 116 147 139 137"
                  fill="none"
                  stroke="#245364"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                <ellipse cx="184" cy="134" rx="26" ry="20" fill="url(#furEyelidSoft)" />
                <path
                  d="M 161 137 Q 184 147 207 137"
                  fill="none"
                  stroke="#245364"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </g>

              {/* Joyful Pixar Happy-Squint Smiling Eyes (^ ^) during Giggle or Celebration */}
              <g
                data-testid="fluff-happy-eyes"
                style={{
                  opacity: happySquint ? 1 : 0,
                  transformOrigin: '150px 136px',
                  transform: happySquint ? 'scale(1)' : 'scale(0.85)',
                  transition: 'opacity 0.16s ease, transform 0.2s ease',
                }}
              >
                <ellipse cx="116" cy="135" rx="26" ry="20" fill="url(#furEyelidSoft)" />
                <path
                  d="M 95 139 Q 116 121 137 139"
                  fill="none"
                  stroke="#245364"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                />
                <ellipse cx="184" cy="135" rx="26" ry="20" fill="url(#furEyelidSoft)" />
                <path
                  d="M 163 139 Q 184 121 205 139"
                  fill="none"
                  stroke="#245364"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                />
              </g>

              {/* Cute Playful Surprised "O" Mouth during Mix-Up Oops Reaction (when not talking) */}
              {reaction === 'oops' && !isTalking && (
                <g>
                  <ellipse
                    cx="150"
                    cy="172"
                    rx="13"
                    ry="11"
                    fill="#3a1625"
                    stroke="#240e18"
                    strokeWidth="2"
                  />
                  <ellipse cx="150" cy="177" rx="7" ry="3.5" fill="#e86f88" />
                </g>
              )}

              {/* Animated Talking / Puppet Mode Mouth Overlay */}
              {isTalking && (
                <g className="fluff-mouth-chatter" style={{ transformOrigin: '150px 168px' }}>
                  <ellipse
                    cx="150"
                    cy="172"
                    rx="20"
                    ry="13"
                    fill="#3a1625"
                    stroke="#240e18"
                    strokeWidth="2"
                  />
                  {/* Upper little white teeth */}
                  <rect x="139" y="161" width="7" height="4.5" rx="2" fill="#fffaf0" />
                  <rect x="154" y="161" width="7" height="4.5" rx="2" fill="#fffaf0" />
                  {/* Warm pink tongue */}
                  <ellipse cx="150" cy="179" rx="11" ry="5" fill="#e86f88" />
                </g>
              )}

              {/* Floating Pixar Emotional Accent Particles around Fluff's Head */}
              {reaction !== 'none' && (
                <g key={reactionKey} className="fluff-emotion-float">
                  {reaction === 'giggle' && (
                    <>
                      <path
                        d="M 64 96 C 64 90 55 88 55 95 C 55 101 64 107 64 107 C 64 107 73 101 73 95 C 73 88 64 90 64 96 Z"
                        fill="#fb7185"
                        stroke="#fff1f2"
                        strokeWidth="1.5"
                      />
                      <path
                        d="M 238 86 C 238 81 231 79 231 85 C 231 90 238 95 238 95 C 238 95 245 90 245 85 C 245 79 238 81 238 86 Z"
                        fill="#f472b6"
                        stroke="#fff1f2"
                        strokeWidth="1.5"
                      />
                    </>
                  )}
                  {reaction === 'celebrate' && (
                    <>
                      <polygon
                        points="58,76 62,86 73,87 65,94 67,104 58,98 49,104 51,94 43,87 54,86"
                        fill="#fde047"
                        stroke="#fffbeb"
                        strokeWidth="1.4"
                      />
                      <polygon
                        points="242,70 245,78 254,79 247,85 249,93 242,88 235,93 237,85 230,79 239,78"
                        fill="#38bdf8"
                        stroke="#f0f9ff"
                        strokeWidth="1.4"
                      />
                    </>
                  )}
                  {reaction === 'oops' && (
                    <>
                      <text
                        x="50"
                        y="98"
                        fill="#fde047"
                        stroke="#7c2d12"
                        strokeWidth="2.4"
                        paintOrder="stroke"
                        fontSize="30"
                        fontWeight="800"
                        fontFamily="Fredoka, sans-serif"
                      >
                        ?
                      </text>
                      <text
                        x="234"
                        y="92"
                        fill="#fb7185"
                        stroke="#7c2d12"
                        strokeWidth="2.4"
                        paintOrder="stroke"
                        fontSize="28"
                        fontWeight="800"
                        fontFamily="Fredoka, sans-serif"
                      >
                        !
                      </text>
                    </>
                  )}
                </g>
              )}
            </svg>
          )}

          {/* ITEM 2 MIXED-UP ON FLUFF: Snowman's Top Hat & Orange Carrot Nose (Sibling button) */}
          <button
            type="button"
            data-testid="fluff-carrot-hat"
            onClick={(e) => {
              e.stopPropagation();
              onClickCarrotHat(e.clientX, e.clientY);
            }}
            aria-label="Snowman's top hat and carrot nose stuck on Fluff. Click to return them to the snowman (Key 2)"
            title="Click to return Carrot & Hat to Snowman! (Key 2)"
            className={`absolute top-0 left-1/2 z-10 h-[44%] w-[64%] -translate-x-1/2 cursor-pointer rounded-2xl border-0 bg-transparent p-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 ${
              hasCarrotAndHat ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
            style={{
              opacity: hasCarrotAndHat ? 1 : 0,
              transform: hasCarrotAndHat ? 'scale(1) rotate(0deg)' : 'scale(0.5) rotate(-18deg)',
              transition: 'opacity 0.4s ease, transform 0.55s cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          >
            <svg viewBox="54 0 192 176" className="h-full w-full overflow-visible">
              <defs>
                <linearGradient id="fluffHatBody" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#0f172a" />
                  <stop offset="35%" stopColor="#334155" />
                  <stop offset="75%" stopColor="#1e293b" />
                  <stop offset="100%" stopColor="#090d16" />
                </linearGradient>
                <linearGradient id="fluffCarrotGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fb923c" />
                  <stop offset="55%" stopColor="#f97316" />
                  <stop offset="100%" stopColor="#c2410c" />
                </linearGradient>
              </defs>

              {/* Jaunty Snowman Top Hat perched snugly on Fluff's head */}
              <g transform="translate(110, 12) rotate(10)">
                <ellipse cx="42" cy="49" rx="44" ry="8.5" fill="#0f172a" stroke="#334155" strokeWidth="1.4" />
                <path
                  d="M 14 48 L 19 8 Q 42 2 65 8 L 70 48 Z"
                  fill="url(#fluffHatBody)"
                  stroke="#090d16"
                  strokeWidth="1.6"
                />
                <path d="M 15 39 Q 42 44 69 39 L 70 47 Q 42 52 14 47 Z" fill="#dc2626" />
                <ellipse cx="42" cy="8" rx="23" ry="4" fill="#334155" />
                <path d="M 18 45 Q 34 49 52 46" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
              </g>

              {/* Big Playful Orange Carrot stuck right on Fluff's purple nose */}
              <g transform="translate(148, 138)">
                <path
                  d="M 0 0 Q 34 4 74 17 Q 34 25 0 21 Q -6 10 0 0 Z"
                  fill="url(#fluffCarrotGrad)"
                  stroke="#9a3412"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <path d="M 16 5 Q 15 11 16 16" fill="none" stroke="#9a3412" strokeWidth="1.8" strokeLinecap="round" />
                <path d="M 32 8 Q 31 13 32 18" fill="none" stroke="#9a3412" strokeWidth="1.8" strokeLinecap="round" />
                <path d="M 48 12 Q 47 15 48 18" fill="none" stroke="#9a3412" strokeWidth="1.6" strokeLinecap="round" />
                <path d="M 8 5 Q 32 9 54 14" fill="none" stroke="#fed7aa" strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
              </g>
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
};
