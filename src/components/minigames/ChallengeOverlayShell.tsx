import React from 'react';
import { ChevronRight, Sparkles, Users, Volume2, X } from 'lucide-react';
import { getActiveStudentName, type MiniGamePhase } from '../../game/miniGames';
import type { LocaleBundle } from '../../i18n/types';
import type { ItemId } from '../../types/snowGlobe';
import type { FluffReaction } from '../FluffCharacter';

export interface MiniGameCommonProps {
  locale: LocaleBundle;
  students: string[];
  activeStudentIndex: number;
  onSelectStudent: (index: number) => void;
  onNextStudent: () => void;
  onFluffSpeak: (text: string, reaction?: FluffReaction) => void;
  onCompleteChallenge: () => void;
  onClose: () => void;
  onSetFreezeEffect?: (frozen: boolean) => void;
}

interface ChallengeOverlayShellProps {
  locale: LocaleBundle;
  challengeId: ItemId;
  phase: MiniGamePhase;
  phaseALabel: string;
  phaseBLabel: string;
  closureLabel: string;
  onJumpPhase?: (phase: MiniGamePhase) => void;
  students: string[];
  activeStudentIndex: number;
  onSelectStudent: (index: number) => void;
  onNextStudent: () => void;
  promptToSpeak?: string;
  onRepeatPrompt?: () => void;
  onFixNow: () => void;
  onClose: () => void;
  frosted?: boolean;
  children: React.ReactNode;
}

export const ChallengeOverlayShell: React.FC<ChallengeOverlayShellProps> = ({
  locale,
  challengeId,
  phase,
  phaseALabel,
  phaseBLabel,
  closureLabel,
  onJumpPhase,
  students,
  activeStudentIndex,
  onSelectStudent,
  onNextStudent,
  promptToSpeak,
  onRepeatPrompt,
  onFixNow,
  onClose,
  frosted = false,
  children,
}) => {
  const challenge = locale.challenges[challengeId];
  const activeName = getActiveStudentName(
    students,
    activeStudentIndex,
    locale.onboarding.participantSingular
  );

  const phases: Array<{ id: MiniGamePhase; label: string }> = [
    { id: 'phaseA', label: phaseALabel },
    { id: 'phaseB', label: phaseBLabel },
    { id: 'closure', label: closureLabel },
  ];

  const quickFixLabel =
    locale.lang === 'es' ? '¡Arreglar!' : locale.lang === 'pt' ? 'Consertar!' : 'Fix Now';

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-label={challenge.panelTitle}
      data-testid={`minigame-panel-${challengeId}`}
      onClick={(e) => e.stopPropagation()}
      className={`pointer-events-auto fixed inset-x-2 top-2 bottom-[58px] z-[32] flex flex-col overflow-hidden rounded-[22px] border-2 bg-[#1c1528]/[0.97] shadow-[0_24px_64px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,248,225,0.16)] transition-colors duration-300 md:inset-x-auto md:top-[1vh] md:bottom-[54px] md:left-[1vw] md:w-[min(78vw,calc(100vw-205px))] md:rounded-[26px] ${
        frosted ? 'border-sky-300 ring-4 ring-sky-300/40' : 'border-amber-300/45'
      }`}
    >
      {/* Top Header: Title + Phase Stepper + Teacher Escape Controls */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-amber-200/15 bg-gradient-to-r from-[#281d3b] via-[#211833] to-[#281d3b] px-3 py-2 md:px-4 lg:flex-nowrap">
        <div className="flex min-w-0 flex-1 items-center gap-2 md:flex-initial md:gap-2.5">
          <span className="font-display flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-base font-bold text-[#1e1208] shadow-sm">
            {challengeId}
          </span>
          <div className="min-w-0">
            <h2 className="font-display truncate text-sm leading-tight font-bold text-amber-200 sm:text-base xl:text-xl">
              {challenge.title}
            </h2>
            <p className="truncate text-[11px] font-semibold text-amber-100/75">
              {challenge.panelSubtitle} · 7 min
            </p>
          </div>
        </div>

        {/* Quick Teacher Controls (stay right-aligned on row 1 on phones) */}
        <div className="order-2 flex shrink-0 items-center gap-1.5 lg:order-3">
          {promptToSpeak && onRepeatPrompt && (
            <button
              type="button"
              onClick={onRepeatPrompt}
              aria-label={locale.shell.repeatVoiceBtn}
              title={locale.shell.repeatVoiceBtn}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-sky-300/35 bg-sky-500/20 text-sky-200 transition-colors hover:bg-sky-500/35"
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onFixNow}
            title={challenge.fixButtonLabel}
            className="inline-flex h-8 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-emerald-300/40 bg-emerald-600/90 px-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-500"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{quickFixLabel}</span>
          </button>
          <button
            type="button"
            aria-label={locale.shell.closeBtn}
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/8 text-amber-100/80 transition-colors hover:bg-white/18 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Interactive Phase Stepper */}
        <div
          className="order-3 flex w-full shrink-0 items-center gap-1 overflow-x-auto pb-0.5 lg:order-2 lg:w-auto lg:pb-0"
          role="tablist"
          aria-label={challenge.panelSubtitle}
        >
          {phases.map((p) => {
            const active = phase === p.id;
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onJumpPhase?.(p.id)}
                className={`min-h-[32px] shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-2.5 py-1 text-xs font-bold transition-all ${
                  active
                    ? 'bg-amber-400 text-[#1e1208] shadow-sm'
                    : 'bg-white/8 text-amber-100/80 hover:bg-white/15 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Dynamic Classroom Participant Turn Strip (1..4 Pupils) */}
      <div
        data-testid="student-turn-strip"
        className="flex shrink-0 items-center justify-between gap-2 border-b border-amber-200/10 bg-[#151020]/95 px-3 py-1.5 md:px-4 md:py-2"
      >
        <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto md:gap-2">
          <span className="flex shrink-0 items-center gap-1 text-[11px] font-bold tracking-wide text-amber-300/90 uppercase md:gap-1.5 md:text-xs">
            <Users className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{locale.shell.pupilTurnLabel}:</span>
          </span>
          {students.map((_rawName, idx) => {
            const label = getActiveStudentName(
              students,
              idx,
              locale.onboarding.participantSingular
            );
            const isCurrent = idx === activeStudentIndex;
            return (
              <button
                key={idx}
                type="button"
                aria-pressed={isCurrent}
                onClick={() => onSelectStudent(idx)}
                className={`min-h-[32px] shrink-0 cursor-pointer rounded-xl border px-2.5 py-1 text-xs font-bold transition-all md:min-h-[34px] md:px-3.5 md:text-sm ${
                  isCurrent
                    ? 'border-teal-200 bg-teal-400 text-[#0c2126] shadow-[0_0_14px_rgba(45,212,191,0.5)]'
                    : 'border-white/10 bg-white/6 text-amber-100/80 hover:bg-white/14'
                }`}
              >
                {idx + 1}. {label}
              </button>
            );
          })}
        </div>
        {students.length > 1 && (
          <button
            type="button"
            onClick={onNextStudent}
            aria-label={`${locale.shell.nextPupilBtn} (${activeName})`}
            className="inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-amber-300/40 bg-amber-400/18 px-2.5 py-1 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-400/30 md:min-h-[34px] md:px-3.5 md:text-sm"
          >
            <span className="hidden sm:inline">{locale.shell.nextPupilBtn}</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Main Expanded Mini-Game Canvas */}
      <div className="relative flex flex-1 flex-col justify-start overflow-y-auto px-3.5 py-3 md:justify-center md:px-5 md:py-4 lg:px-7 lg:py-5">
        {children}
      </div>
    </section>
  );
};
