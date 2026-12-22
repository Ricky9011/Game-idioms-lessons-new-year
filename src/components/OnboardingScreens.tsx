import React, { useEffect, useState } from 'react';
import { ArrowLeft, Globe2, PhoneCall, Sparkles, Users } from 'lucide-react';
import { STUDY_LANGUAGES, type LocaleBundle, type StudyLanguage } from '../i18n';
import type { ParticipantCount } from '../types/snowGlobe';
import { loadMattedCharacterImage } from '../utils/fluffMatte';
import { FLUFF_ORIGINAL_SRC } from './FluffCharacter';

interface LanguageSelectorScreenProps {
  selectedLanguage: StudyLanguage;
  onSelectLanguage: (lang: StudyLanguage) => void;
}

export const LanguageSelectorScreen: React.FC<LanguageSelectorScreenProps> = ({
  selectedLanguage,
  onSelectLanguage,
}) => {
  const [mattedSrc, setMattedSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadMattedCharacterImage(FLUFF_ORIGINAL_SRC).then((url) => {
      if (active) setMattedSrc(url);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div
      role="main"
      data-testid="language-selector-screen"
      className="fixed inset-0 z-50 flex flex-col items-center overflow-y-auto px-4 py-5 sm:px-5 sm:py-8"
      style={{
        background:
          'radial-gradient(circle at 50% 28%, #2a1d4f 0%, #110b1f 68%, #090612 100%)',
      }}
    >
      <div className="mx-auto my-auto flex w-full max-w-[920px] flex-col items-center text-center">
        {/* Cute 3D Fluff Greeting Medallion */}
        <div className="mb-3 flex h-[86px] w-[86px] items-end justify-center overflow-hidden rounded-full border-4 border-amber-300/80 bg-[radial-gradient(circle_at_50%_35%,#38bdf8_0%,#1d4ed8_62%,#1e1b4b_100%)] shadow-[0_14px_38px_rgba(251,191,36,0.3)] sm:mb-4 sm:h-[126px] sm:w-[126px]">
          <img
            src={mattedSrc ?? FLUFF_ORIGINAL_SRC}
            alt="Fluff"
            referrerPolicy="no-referrer"
            className="h-[82px] w-auto translate-y-1 object-contain sm:h-[122px] sm:translate-y-1.5"
            style={{ opacity: mattedSrc ? 1 : 0, transition: 'opacity 0.25s ease' }}
          />
        </div>

        <p className="mb-1.5 inline-flex items-center gap-2 text-[11px] font-extrabold tracking-[0.2em] text-amber-300 uppercase sm:mb-2 sm:text-xs sm:tracking-[0.22em]">
          <Globe2 className="h-4 w-4" aria-hidden="true" />
          <span>Fluff’s Magic Snow Globe</span>
        </p>

        <h1 className="font-display mb-1.5 text-[clamp(1.45rem,4vw,3rem)] leading-tight font-bold text-white sm:mb-2">
          Español · Português · English
        </h1>
        <p className="mb-5 max-w-xl text-xs text-amber-100/85 sm:mb-7 sm:text-base">
          Elige el idioma · Escolha o idioma · Choose your study language
        </p>

        {/* 3 Big Tactile Language Cards (compact horizontal tiles on mobile, tall cards on tablet/desktop) */}
        <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4 lg:gap-6">
          {STUDY_LANGUAGES.map((opt) => {
            const isSelected = selectedLanguage === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`select-lang-${opt.id}`}
                onClick={() => onSelectLanguage(opt.id)}
                className={`group flex min-h-[86px] cursor-pointer flex-row items-center justify-between gap-3 rounded-[22px] border-2 px-4 py-3 text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(0,0,0,0.55)] active:scale-[0.98] sm:min-h-[210px] sm:flex-col sm:rounded-[28px] sm:p-6 sm:text-center ${
                  isSelected
                    ? 'border-amber-300 bg-[#281e42] shadow-[0_16px_42px_rgba(251,191,36,0.28)]'
                    : 'border-amber-200/25 bg-[#1b142d]/95 hover:border-amber-300/65 hover:bg-[#241b3c]'
                }`}
              >
                {/* Crisp Region Emblem */}
                <div
                  className="font-display flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border-2 border-white/25 text-base font-extrabold text-white shadow-md transition-transform group-hover:scale-110 sm:h-16 sm:w-16 sm:text-lg"
                  style={{ backgroundColor: opt.accentColor, color: opt.id === 'es' ? '#1e1208' : '#ffffff' }}
                >
                  {opt.flagCode}
                </div>

                <div className="min-w-0 flex-1 sm:my-3 sm:flex-none">
                  <h2 className="font-display text-xl leading-tight font-bold text-white sm:text-3xl">
                    {opt.nativeName}
                  </h2>
                  <p className="mt-0.5 text-xs font-bold text-amber-200/90 sm:text-sm">
                    {opt.regionLabel}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-amber-100/75 sm:mt-2 sm:line-clamp-none sm:text-xs">
                    {opt.tagline}
                  </p>
                </div>

                <span
                  className="font-display inline-flex shrink-0 items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition-colors sm:w-full sm:gap-1.5 sm:px-4 sm:py-2.5 sm:text-base"
                  style={{
                    backgroundColor: opt.accentColor,
                    color: opt.id === 'es' ? '#1e1208' : '#ffffff',
                  }}
                >
                  <Sparkles className="hidden h-4 w-4 sm:inline" aria-hidden="true" />
                  <span>{opt.nativeName} →</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface ParticipantsSetupScreenProps {
  locale: LocaleBundle;
  isSingleLanguageEdition: boolean;
  count: ParticipantCount;
  names: string[];
  savedStarsCount?: number;
  onChangeCount: (nextCount: ParticipantCount) => void;
  onChangeName: (index: number, value: string) => void;
  onBackToLanguage?: () => void;
  onStartCall: () => void;
  onResumeAdventure?: () => void;
  onResetSavedProgress?: () => void;
}

export const ParticipantsSetupScreen: React.FC<ParticipantsSetupScreenProps> = ({
  locale,
  isSingleLanguageEdition,
  count,
  names,
  savedStarsCount = 0,
  onChangeCount,
  onChangeName,
  onBackToLanguage,
  onStartCall,
  onResumeAdventure,
  onResetSavedProgress,
}) => {
  const [mattedSrc, setMattedSrc] = useState<string | null>(null);
  const ob = locale.onboarding;

  useEffect(() => {
    let active = true;
    loadMattedCharacterImage(FLUFF_ORIGINAL_SRC).then((url) => {
      if (active) setMattedSrc(url);
    });
    return () => {
      active = false;
    };
  }, []);

  const counts: ParticipantCount[] = [1, 2, 3, 4];
  const hasSaved = savedStarsCount > 0 && Boolean(onResumeAdventure);

  const resumeBtnLabel =
    locale.lang === 'es'
      ? `Continuar aventura (${savedStarsCount}/6 ★)`
      : locale.lang === 'pt'
        ? `Continuar aventura (${savedStarsCount}/6 ★)`
        : `Continue Adventure (${savedStarsCount}/6 ★)`;

  const startFreshLabel =
    locale.lang === 'es'
      ? 'Empezar desde cero (0/6 ★)'
      : locale.lang === 'pt'
        ? 'Começar do zero (0/6 ★)'
        : 'Start Fresh (0/6 ★)';

  const autoSaveHint =
    locale.lang === 'es'
      ? 'Tu progreso se guarda automáticamente: pueden jugar a su ritmo y continuar cuando quieran.'
      : locale.lang === 'pt'
        ? 'Seu progresso é salvo automaticamente: vocês podem jogar no seu ritmo e continuar depois.'
        : 'Progress saves automatically — play at your own pace and resume anytime.';

  return (
    <div
      role="main"
      data-testid="participants-setup-screen"
      className="fixed inset-0 z-50 flex flex-col items-center overflow-y-auto px-4 py-5 sm:px-5 sm:py-6"
      style={{
        background:
          'radial-gradient(circle at 50% 25%, #291c4d 0%, #110b1f 70%, #090612 100%)',
      }}
    >
      <div className="my-auto w-full max-w-[640px] rounded-[26px] border-2 border-amber-200/30 bg-[#1c152e]/97 p-5 shadow-[0_28px_72px_rgba(0,0,0,0.75)] sm:rounded-[30px] sm:p-8">
        {/* Top Row: Back to Language (Global Edition ONLY) or Edition Label */}
        <div className="mb-4 flex items-center justify-between gap-3">
          {!isSingleLanguageEdition && onBackToLanguage ? (
            <button
              type="button"
              data-testid="back-to-language-btn"
              onClick={onBackToLanguage}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-amber-200/25 bg-white/8 px-3.5 py-1.5 text-xs font-bold text-amber-100 hover:bg-white/15"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{ob.changeLanguageBack.replace('← ', '')}</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/35 bg-sky-500/15 px-3 py-1 text-xs font-extrabold tracking-wide text-sky-200 uppercase">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{ob.englishEditionBadge}</span>
            </span>
          )}

          <span className="text-xs font-extrabold tracking-[0.18em] text-amber-300 uppercase">
            {locale.languageDisplayName}
          </span>
        </div>

        {/* Header with Fluff Portrait */}
        <div className="mb-4 flex flex-col items-center gap-2.5 text-center sm:mb-5 sm:flex-row sm:gap-3 sm:text-left">
          <div className="flex h-[74px] w-[74px] shrink-0 items-end justify-center overflow-hidden rounded-full border-3 border-amber-300/80 bg-[radial-gradient(circle_at_50%_35%,#38bdf8_0%,#1d4ed8_62%,#1e1b4b_100%)] sm:h-[84px] sm:w-[84px]">
            <img
              src={mattedSrc ?? FLUFF_ORIGINAL_SRC}
              alt="Fluff"
              referrerPolicy="no-referrer"
              className="h-[70px] w-auto translate-y-1 object-contain sm:h-[80px]"
              style={{ opacity: mattedSrc ? 1 : 0, transition: 'opacity 0.25s ease' }}
            />
          </div>
          <div>
            <p className="text-xs font-extrabold tracking-[0.18em] text-amber-300/90 uppercase">
              {ob.setupKicker}
            </p>
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              {ob.setupTitle}
            </h1>
            <p className="mt-1 text-xs text-amber-100/80 sm:text-sm">{ob.setupSubtitle}</p>
          </div>
        </div>

        {/* Step 1: Count Selector (1, 2, 3, 4) */}
        <div className="mb-4 sm:mb-5">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-amber-200 uppercase">
            <Users className="h-4 w-4 text-amber-300" aria-hidden="true" />
            <span>{ob.participantsLabel}</span>
          </p>
          <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
            {counts.map((n) => {
              const active = count === n;
              return (
                <button
                  key={n}
                  type="button"
                  data-testid={`participant-count-${n}`}
                  aria-pressed={active}
                  onClick={() => onChangeCount(n)}
                  className={`font-display flex min-h-[56px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 px-1 py-1.5 transition-all sm:min-h-[58px] sm:px-2 ${
                    active
                      ? 'scale-[1.03] border-amber-200 bg-amber-400 text-[#1e1208] shadow-[0_8px_22px_rgba(251,191,36,0.38)]'
                      : 'border-white/20 bg-white/8 text-white hover:bg-white/15'
                  }`}
                >
                  <span className="text-xl leading-none font-bold sm:text-2xl">{n}</span>
                  <span className="mt-0.5 max-w-full truncate text-[9.5px] leading-tight font-bold opacity-85 sm:text-[11px]">
                    {n === 1 ? ob.participantSingular : ob.participantPlural}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Name Inputs for 1..count */}
        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {Array.from({ length: count }).map((_, idx) => (
            <div key={idx} className="flex items-center gap-2.5">
              <span className="font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-400/20 text-base font-bold text-teal-200">
                {idx + 1}
              </span>
              <input
                type="text"
                maxLength={28}
                data-testid={`participant-name-${idx}`}
                aria-label={ob.namePlaceholder(idx)}
                value={names[idx] ?? ''}
                placeholder={ob.namePlaceholder(idx)}
                onChange={(e) => onChangeName(idx, e.target.value)}
                className="min-h-[46px] w-full rounded-xl border-2 border-amber-200/25 bg-white/8 px-3.5 py-2 text-base font-bold text-white placeholder-amber-100/40 focus:border-amber-300 focus:outline-none"
              />
            </div>
          ))}
        </div>

        {/* Primary Action(s): Resume Saved Progress OR Call Fluff */}
        {hasSaved ? (
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              data-testid="resume-adventure-btn"
              onClick={onResumeAdventure}
              className="font-display inline-flex min-h-[58px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl border-2 border-amber-200 bg-amber-400 px-6 py-3 text-xl font-bold text-[#1e1208] shadow-[0_14px_34px_rgba(251,191,36,0.42)] transition-transform hover:scale-[1.02] hover:bg-amber-300 active:scale-[0.98]"
            >
              <Sparkles className="h-6 w-6" aria-hidden="true" />
              <span>{resumeBtnLabel}</span>
            </button>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                data-testid="start-call-fluff-btn"
                onClick={onStartCall}
                className="font-display inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-300/45 bg-emerald-600/90 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-500"
              >
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                <span>{ob.callFluffCta}</span>
              </button>

              {onResetSavedProgress && (
                <button
                  type="button"
                  data-testid="start-fresh-btn"
                  onClick={onResetSavedProgress}
                  className="font-display inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-300/35 bg-rose-500/18 px-4 py-2 text-sm font-bold text-rose-100 hover:bg-rose-500/30"
                >
                  <span>{startFreshLabel}</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <button
            type="button"
            data-testid="start-call-fluff-btn"
            onClick={onStartCall}
            className="font-display inline-flex min-h-[58px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl border-2 border-emerald-200/80 bg-emerald-600 px-6 py-3 text-xl font-bold text-white shadow-[0_14px_34px_rgba(16,185,129,0.42)] transition-transform hover:scale-[1.02] hover:bg-emerald-500 active:scale-[0.98]"
          >
            <PhoneCall className="h-6 w-6" aria-hidden="true" />
            <span>{ob.callFluffCta}</span>
          </button>
        )}

        <p className="mt-3 text-center text-xs text-amber-100/65">{autoSaveHint}</p>
      </div>
    </div>
  );
};
