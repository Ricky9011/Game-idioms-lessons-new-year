import React, { useEffect, useState } from 'react';
import { Award, Check, Download, Printer, Sparkles, X } from 'lucide-react';
import { formatWinnerDisplayName } from '../game/globeState';
import type { LocaleBundle } from '../i18n/types';
import { downloadDiplomaPng, renderDiplomaDataUrl } from '../utils/diplomaCanvas';

interface StudentMedalsModalProps {
  open: boolean;
  locale: LocaleBundle;
  students: string[];
  awardedIndices: number[];
  onChangeStudent: (index: number, value: string) => void;
  onAwardStudent: (index: number) => void;
  onClose: () => void;
}

export const StudentMedalsModal: React.FC<StudentMedalsModalProps> = ({
  open,
  locale,
  students,
  awardedIndices,
  onChangeStudent,
  onAwardStudent,
  onClose,
}) => {
  if (!open) return null;
  const d = locale.diploma;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="medals-modal-title"
      data-testid="medals-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d070a]/84 p-4 print:hidden"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] rounded-[26px] border-2 border-amber-200/30 bg-[#1e1526] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2 flex items-center justify-between gap-4">
          <h2
            id="medals-modal-title"
            className="font-display flex items-center gap-2 text-2xl font-bold text-amber-300"
          >
            <Award className="h-6 w-6" aria-hidden="true" />
            <span>{d.rosterModalTitle}</span>
          </h2>
          <button
            type="button"
            aria-label={d.closeBtn}
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-amber-100/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-5 text-sm leading-relaxed text-amber-100/85">{d.rosterModalSubtitle}</p>

        <div className="mb-6 space-y-3">
          {students.map((name, idx) => {
            const wasAwarded = awardedIndices.includes(idx);
            return (
              <div key={idx} className="flex items-center gap-2.5">
                <span className="font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-sm font-bold text-amber-200 tabular-nums">
                  {idx + 1}
                </span>
                <input
                  id={`student-name-${idx}`}
                  type="text"
                  maxLength={28}
                  value={name}
                  placeholder={locale.onboarding.namePlaceholder(idx)}
                  onChange={(e) => onChangeStudent(idx, e.target.value)}
                  className="min-h-[44px] flex-1 rounded-xl border border-amber-200/25 bg-white/8 px-3.5 py-2 text-sm font-bold text-white placeholder-amber-100/40 focus:border-amber-300 focus:outline-none"
                />
                <button
                  type="button"
                  data-testid={`award-diploma-btn-${idx}`}
                  onClick={() => onAwardStudent(idx)}
                  className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold transition-colors focus-visible:ring-2 focus-visible:ring-amber-200 focus-visible:outline-none ${
                    wasAwarded
                      ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                      : 'bg-amber-400 text-[#1f1208] hover:bg-amber-300'
                  }`}
                >
                  {wasAwarded ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Award className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{d.awardDiplomaBtn}</span>
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] cursor-pointer rounded-xl border border-amber-200/20 bg-white/10 px-5 py-2 text-sm font-bold text-amber-50 transition-colors hover:bg-white/18"
          >
            {d.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
};

interface MedalCelebrationOverlayProps {
  winnerName: string | null;
  locale: LocaleBundle;
  nextPupilName?: string | null;
  onNextPupil?: () => void;
  onClose: () => void;
}

export const MedalCelebrationOverlay: React.FC<MedalCelebrationOverlayProps> = ({
  winnerName,
  locale,
  nextPupilName,
  onNextPupil,
  onClose,
}) => {
  const [diplomaUrl, setDiplomaUrl] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState(false);

  const cleanName = winnerName ? formatWinnerDisplayName(winnerName) : null;

  useEffect(() => {
    if (!cleanName) {
      setDiplomaUrl(null);
      return;
    }
    let active = true;
    setDownloaded(false);
    renderDiplomaDataUrl({ studentName: cleanName, locale }).then((url) => {
      if (active) setDiplomaUrl(url);
    });
    return () => {
      active = false;
    };
  }, [cleanName, locale]);

  if (!cleanName) return null;

  const d = locale.diploma;

  const handleDownload = () => {
    if (!diplomaUrl) return;
    downloadDiplomaPng(diplomaUrl, cleanName);
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2600);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${d.certificateTitle} — ${cleanName}`}
      data-testid="medal-celebration-overlay"
      className="diploma-print-root fixed inset-0 z-50 flex flex-col items-center overflow-y-auto bg-[#0b0714]/92 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="animate-bubble-pop my-auto flex w-full max-w-[820px] flex-col items-center gap-3 rounded-[24px] border-2 border-amber-300/45 bg-[#1b142c] p-3.5 shadow-[0_28px_72px_rgba(0,0,0,0.8)] sm:gap-3.5 sm:rounded-[28px] sm:p-5 print:max-w-none print:border-0 print:bg-white print:p-0 print:shadow-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* High-Resolution Printable & Downloadable 1-Year Study Diploma Preview */}
        <div className="diploma-print-card relative flex w-full justify-center overflow-hidden rounded-2xl border-2 border-amber-300/60 bg-[#120d26] shadow-2xl print:rounded-none print:border-0 print:shadow-none">
          {diplomaUrl ? (
            <img
              src={diplomaUrl}
              data-testid="diploma-preview-img"
              alt={`${d.certificateTitle} - ${cleanName}`}
              className="block max-h-[58vh] w-auto object-contain print:max-h-none print:w-full"
            />
          ) : (
            <div className="flex aspect-[1600/1130] max-h-[58vh] w-full flex-col items-center justify-center gap-3 p-8 text-center">
              <Sparkles className="h-10 w-10 animate-spin text-amber-300" aria-hidden="true" />
              <p className="font-display text-2xl font-bold text-amber-100">{d.downloadingBtn}</p>
            </div>
          )}
        </div>

        {/* Closing Phrase Banner (Hidden when printing) */}
        <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/20 bg-white/6 px-5 py-3 print:hidden">
          <div>
            <p className="text-xs font-extrabold tracking-wider text-amber-300 uppercase">
              {d.closingPhrasePrompt}
            </p>
            <p
              data-testid="medal-winner-name"
              className="font-display text-lg font-bold text-white sm:text-2xl"
            >
              {cleanName}: {d.closingPhrase}
            </p>
          </div>
          {downloaded && (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/25 px-3 py-1.5 text-xs font-bold text-emerald-200">
              <Check className="h-4 w-4" aria-hidden="true" />
              {d.downloadedToast}
            </span>
          )}
        </div>

        {/* Action Buttons: Download PNG, Print, Next Participant, Close (Hidden when printing) */}
        <div className="flex w-full flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-testid="download-diploma-btn"
              disabled={!diplomaUrl}
              onClick={handleDownload}
              className="font-display inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-2xl bg-amber-400 px-5 py-2.5 text-base font-bold text-[#1e1208] shadow-md transition-transform hover:scale-[1.03] hover:bg-amber-300 disabled:opacity-50"
            >
              <Download className="h-5 w-5" aria-hidden="true" />
              <span>{d.downloadPhotoBtn}</span>
            </button>

            <button
              type="button"
              data-testid="print-diploma-btn"
              disabled={!diplomaUrl}
              onClick={handlePrint}
              className="font-display inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-2xl border-2 border-sky-300/50 bg-sky-600 px-5 py-2.5 text-base font-bold text-white shadow-md transition-transform hover:scale-[1.03] hover:bg-sky-500 disabled:opacity-50"
            >
              <Printer className="h-5 w-5" aria-hidden="true" />
              <span>{d.printBtn}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {nextPupilName && onNextPupil && (
              <button
                type="button"
                data-testid="next-diploma-btn"
                onClick={onNextPupil}
                className="font-display min-h-[48px] cursor-pointer rounded-2xl bg-emerald-600 px-5 py-2.5 text-base font-bold text-white shadow-md transition-transform hover:scale-[1.03] hover:bg-emerald-500"
              >
                {d.nextStudentBtn(nextPupilName)}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="font-display min-h-[48px] cursor-pointer rounded-2xl border border-amber-200/25 bg-white/10 px-5 py-2.5 text-base font-bold text-amber-100 hover:bg-white/18"
            >
              {nextPupilName ? d.closeBtn : d.allAwardedDoneBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
