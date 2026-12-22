import React from 'react';
import { HelpCircle, X } from 'lucide-react';
import type { LocaleBundle } from '../i18n/types';
import { ITEM_IDS } from '../types/snowGlobe';

interface TeacherHelpModalProps {
  open: boolean;
  locale: LocaleBundle;
  onClose: () => void;
}

export const TeacherHelpModal: React.FC<TeacherHelpModalProps> = ({ open, locale, onClose }) => {
  if (!open) return null;
  const g = locale.guideModal;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
      data-testid="help-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d070a]/82 p-4 print:hidden"
      onClick={onClose}
    >
      <div
        className="max-h-[88vh] w-full max-w-[600px] overflow-y-auto rounded-[24px] border border-amber-200/25 bg-[#1e1513] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2 flex items-center justify-between gap-4">
          <h2
            id="help-modal-title"
            className="font-display flex items-center gap-2 text-2xl font-bold text-amber-300"
          >
            <HelpCircle className="h-6 w-6" aria-hidden="true" />
            <span>{g.title}</span>
          </h2>
          <button
            type="button"
            aria-label={g.closeBtn}
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-amber-100/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 text-sm text-amber-100/80">{g.subtitle}</p>

        {/* 60-Minute Schedule */}
        <h3 className="mb-2 text-xs font-extrabold tracking-wider text-amber-300 uppercase">
          {g.sessionPlanTitle}
        </h3>
        <div className="mb-4 space-y-2">
          {g.blocks.map((block) => (
            <div
              key={block.time}
              className="rounded-xl border border-amber-200/15 bg-white/5 px-3.5 py-2.5 text-xs text-amber-100/90"
            >
              <strong className="text-amber-200">
                {block.time} · {block.title}:
              </strong>{' '}
              {block.detail}
            </div>
          ))}
        </div>

        {/* 6 Challenges Overview */}
        <h3 className="mb-2 text-xs font-extrabold tracking-wider text-amber-300 uppercase">
          {g.challengesHeader}
        </h3>
        <ol className="mb-4 space-y-1.5 text-sm text-amber-100/90">
          {ITEM_IDS.map((id) => {
            const c = locale.challenges[id];
            return (
              <li key={id} className="flex items-baseline justify-between gap-3">
                <span>
                  <strong className="font-mono text-amber-300 tabular-nums">{id}.</strong>{' '}
                  <strong className="text-white">{c.title}</strong>{' '}
                  <span className="text-xs text-amber-200/65">(7 min)</span>
                </span>
                <span className="text-xs text-amber-200/75">{c.topic}</span>
              </li>
            );
          })}
        </ol>

        {/* Dual Edition URL Tip */}
        <div className="mb-5 rounded-xl border border-sky-300/25 bg-sky-500/10 px-3.5 py-2.5 text-xs text-sky-100/90">
          <strong className="text-sky-200">{g.editionTipTitle}:</strong> {g.editionTipBody}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="font-display min-h-[42px] cursor-pointer rounded-xl bg-amber-400 px-6 py-2 text-sm font-bold text-[#1f1208] transition-colors hover:bg-amber-300"
          >
            {g.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
