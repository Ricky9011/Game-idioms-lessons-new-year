import React from 'react';
import {
  Award,
  Camera,
  Check,
  Film,
  HelpCircle,
  Home,
  MessageSquare,
  MessageSquareOff,
  Mic,
  PartyPopper,
  PhoneCall,
  RefreshCw,
  Snowflake,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { LocaleBundle } from '../i18n/types';
import { ITEM_IDS, type FixedMap, type ItemId } from '../types/snowGlobe';

interface TeacherControlBarProps {
  locale: LocaleBundle;
  fixed: FixedMap;
  activeChallenge: ItemId | null;
  partyOn: boolean;
  danceFrozen: boolean;
  puppetActive: boolean;
  voiceEnabled: boolean;
  muted: boolean;
  onGoHome: () => void;
  onShowCall: () => void;
  onOpenVideo: () => void;
  onMixUpAll: () => void;
  onFixAll: () => void;
  onOpenChallenge: (id: ItemId) => void;
  onToggleItemDirect: (id: ItemId) => void;
  onPuppetStart: () => void;
  onPuppetEnd: () => void;
  onOpenMedals: () => void;
  onToggleParty: () => void;
  onToggleFreezeDance: () => void;
  onTogglePhotoMode: () => void;
  onToggleVoice: () => void;
  onToggleMute: () => void;
  onOpenHelp: () => void;
}

export const TeacherControlBar: React.FC<TeacherControlBarProps> = ({
  locale,
  fixed,
  activeChallenge,
  partyOn,
  danceFrozen,
  puppetActive,
  voiceEnabled,
  muted,
  onGoHome,
  onShowCall,
  onOpenVideo,
  onMixUpAll,
  onFixAll,
  onOpenChallenge,
  onToggleItemDirect,
  onPuppetStart,
  onPuppetEnd,
  onOpenMedals,
  onToggleParty,
  onToggleFreezeDance,
  onTogglePhotoMode,
  onToggleVoice,
  onToggleMute,
  onOpenHelp,
}) => {
  const tb = locale.teacherBar;
  const baseBtn =
    'inline-flex h-[30px] xl:h-[32px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border px-1.5 xl:px-2 text-[10.5px] xl:text-[11.5px] font-semibold transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300';

  const homeLabel =
    locale.lang === 'es' ? 'Inicio' : locale.lang === 'pt' ? 'Início' : 'Home';
  const fixAllLabel =
    locale.lang === 'es' ? 'Todo' : locale.lang === 'pt' ? 'Tudo' : 'Fix All';
  const puppetLabel =
    locale.lang === 'es' ? 'Títere' : locale.lang === 'pt' ? 'Fantoche' : 'Puppet';
  const photoLabel =
    locale.lang === 'es' ? 'Foto' : locale.lang === 'pt' ? 'Foto' : 'Photo';

  return (
    <nav
      aria-label={tb.guideBtn}
      data-testid="teacher-control-bar"
      className="fixed bottom-2.5 left-1/2 z-[35] flex max-w-[99vw] -translate-x-1/2 flex-nowrap items-center gap-0.5 overflow-x-auto rounded-2xl border border-amber-200/20 bg-[#170e0a]/94 px-1.5 py-1.5 shadow-[0_14px_34px_rgba(0,0,0,0.68)] xl:gap-1 xl:px-2 print:hidden"
    >
      <button
        type="button"
        data-testid="go-home-btn"
        onClick={(e) => {
          e.currentTarget.blur();
          onGoHome();
        }}
        title={homeLabel}
        className={`${baseBtn} border-amber-300/30 bg-amber-500/18 text-amber-100 hover:bg-amber-500/30`}
      >
        <Home className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
        <span>{homeLabel}</span>
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.currentTarget.blur();
          onShowCall();
        }}
        title={tb.callBtn}
        className={`${baseBtn} border-amber-200/15 bg-white/8 text-amber-50 hover:bg-white/16`}
      >
        <PhoneCall className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
        <span>{tb.callBtn}</span>
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.currentTarget.blur();
          onOpenVideo();
        }}
        title={tb.videoBtn}
        className={`${baseBtn} border-amber-200/15 bg-white/8 text-amber-50 hover:bg-white/16`}
      >
        <Film className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
        <span>{tb.videoBtn}</span>
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.currentTarget.blur();
          onMixUpAll();
        }}
        title={tb.resetBtn}
        className={`${baseBtn} border-rose-300/35 bg-rose-700/90 text-white hover:bg-rose-600`}
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{tb.resetBtn}</span>
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.currentTarget.blur();
          onFixAll();
        }}
        title={fixAllLabel}
        className={`${baseBtn} border-sky-300/35 bg-sky-700/90 text-white hover:bg-sky-600`}
      >
        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{fixAllLabel}</span>
      </button>

      <div className="mx-0.5 h-5 w-px shrink-0 bg-amber-200/20" aria-hidden="true" />

      {/* 6 Interactive Mini-Game Launchers */}
      {ITEM_IDS.map((id) => {
        const meta = locale.challenges[id];
        const isFixed = fixed[id];
        const isOpen = activeChallenge === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={isOpen || isFixed}
            onClick={(e) => {
              e.currentTarget.blur();
              if (e.shiftKey) {
                onToggleItemDirect(id);
              } else {
                onOpenChallenge(id);
              }
            }}
            title={`${meta.panelTitle} (${meta.topic})`}
            className={`${baseBtn} ${
              isOpen
                ? 'border-amber-200 bg-amber-400 text-[#1e1208] shadow-[0_0_12px_rgba(251,191,36,0.5)]'
                : isFixed
                  ? 'border-emerald-300/55 bg-emerald-600 text-white hover:bg-emerald-500'
                  : 'border-amber-200/20 bg-white/10 text-amber-100 hover:bg-white/18'
            }`}
          >
            {isFixed ? (
              <Check className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />
            ) : (
              <span
                className={`font-mono text-[11px] font-bold tabular-nums ${
                  isOpen ? 'text-[#1e1208]' : 'text-amber-300'
                }`}
              >
                {id}
              </span>
            )}
            <span>{meta.shortTitle}</span>
          </button>
        );
      })}

      <div className="mx-0.5 h-5 w-px shrink-0 bg-amber-200/20" aria-hidden="true" />

      <button
        type="button"
        aria-pressed={puppetActive}
        onPointerDown={onPuppetStart}
        onPointerUp={onPuppetEnd}
        onPointerLeave={onPuppetEnd}
        onPointerCancel={onPuppetEnd}
        title={puppetLabel}
        className={`${baseBtn} ${
          puppetActive
            ? 'border-violet-200 bg-violet-600 text-white shadow-[0_0_16px_rgba(139,92,246,0.75)]'
            : 'border-amber-200/15 bg-white/8 text-amber-50 hover:bg-white/16'
        }`}
      >
        <Mic className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
        <span>{puppetLabel}</span>
      </button>

      <button
        type="button"
        data-testid="open-diplomas-btn"
        onClick={(e) => {
          e.currentTarget.blur();
          onOpenMedals();
        }}
        title={tb.medalsTitle}
        className={`${baseBtn} border-amber-300/35 bg-amber-500/20 text-amber-100 hover:bg-amber-500/35`}
      >
        <Award className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
        <span>{tb.diplomasBtn}</span>
      </button>

      <button
        type="button"
        aria-pressed={partyOn}
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleParty();
        }}
        title={tb.danceBtn}
        className={`${baseBtn} ${
          partyOn
            ? 'border-amber-200 bg-amber-400 text-[#1d1007] hover:bg-amber-300'
            : 'border-amber-300/40 bg-amber-600/90 text-white hover:bg-amber-500'
        }`}
      >
        <PartyPopper className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{tb.danceBtn}</span>
      </button>

      <button
        type="button"
        aria-pressed={danceFrozen}
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleFreezeDance();
        }}
        title={tb.freezeBtn}
        className={`${baseBtn} ${
          danceFrozen
            ? 'border-white bg-sky-300 text-sky-950 shadow-[0_0_14px_rgba(125,211,252,0.8)]'
            : 'border-sky-300/40 bg-sky-600/90 text-white hover:bg-sky-500'
        }`}
      >
        <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{tb.freezeBtn}</span>
      </button>

      <button
        type="button"
        aria-label={photoLabel}
        onClick={(e) => {
          e.currentTarget.blur();
          onTogglePhotoMode();
        }}
        title={photoLabel}
        className={`${baseBtn} border-amber-200/15 bg-white/8 text-amber-50 hover:bg-white/16`}
      >
        <Camera className="h-3.5 w-3.5 text-pink-300" aria-hidden="true" />
        <span>{photoLabel}</span>
      </button>

      <button
        type="button"
        aria-label={voiceEnabled ? tb.voiceOn : tb.voiceOff}
        aria-pressed={voiceEnabled}
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleVoice();
        }}
        title={voiceEnabled ? tb.voiceOn : tb.voiceOff}
        className={`${baseBtn} border-amber-200/15 bg-white/8 px-2 text-amber-50 hover:bg-white/16`}
      >
        {voiceEnabled ? (
          <MessageSquare className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
        ) : (
          <MessageSquareOff className="h-3.5 w-3.5 text-amber-200/50" aria-hidden="true" />
        )}
      </button>

      <button
        type="button"
        aria-label={muted ? tb.musicOff : tb.musicOn}
        aria-pressed={muted}
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleMute();
        }}
        title={muted ? tb.musicOff : tb.musicOn}
        className={`${baseBtn} border-amber-200/15 bg-white/8 px-2 text-amber-50 hover:bg-white/16`}
      >
        {muted ? (
          <VolumeX className="h-3.5 w-3.5 text-rose-300" aria-hidden="true" />
        ) : (
          <Volume2 className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
        )}
      </button>

      <button
        type="button"
        aria-label={tb.guideBtn}
        onClick={(e) => {
          e.currentTarget.blur();
          onOpenHelp();
        }}
        title={tb.guideBtn}
        className={`${baseBtn} border-amber-200/15 bg-white/8 px-2 text-amber-50 hover:bg-white/16`}
      >
        <HelpCircle className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
      </button>
    </nav>
  );
};
