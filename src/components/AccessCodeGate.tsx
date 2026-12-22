import React, { useEffect, useState } from 'react';
import { KeyRound, LockOpen, Sparkles } from 'lucide-react';
import { loadMattedCharacterImage } from '../utils/fluffMatte';
import { FLUFF_ORIGINAL_SRC } from './FluffCharacter';

interface AccessCodeGateProps {
  onSubmitCode: (code: string) => boolean;
}

export const AccessCodeGate: React.FC<AccessCodeGateProps> = ({ onSubmitCode }) => {
  const [mattedSrc, setMattedSrc] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [errorVisible, setErrorVisible] = useState(false);

  useEffect(() => {
    let active = true;
    loadMattedCharacterImage(FLUFF_ORIGINAL_SRC).then((url) => {
      if (active) setMattedSrc(url);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onSubmitCode(code);
    if (!ok) {
      setErrorVisible(true);
    }
  };

  return (
    <div
      role="main"
      data-testid="access-code-gate"
      className="fixed inset-0 z-[60] flex flex-col items-center overflow-y-auto px-4 py-6"
      style={{
        background:
          'radial-gradient(circle at 50% 25%, #2a1d4f 0%, #110b1f 68%, #090612 100%)',
      }}
    >
      <div className="my-auto w-full max-w-[460px] rounded-[28px] border-2 border-amber-300/35 bg-[#1b142d]/98 p-6 text-center shadow-[0_28px_72px_rgba(0,0,0,0.78)] sm:p-8">
        <div className="mx-auto mb-4 flex h-[104px] w-[104px] items-end justify-center overflow-hidden rounded-full border-4 border-amber-300/85 bg-[radial-gradient(circle_at_50%_35%,#38bdf8_0%,#1d4ed8_62%,#1e1b4b_100%)] shadow-[0_14px_38px_rgba(251,191,36,0.3)]">
          <img
            src={mattedSrc ?? FLUFF_ORIGINAL_SRC}
            alt="Fluff"
            referrerPolicy="no-referrer"
            className="h-[98px] w-auto translate-y-1 object-contain"
            style={{ opacity: mattedSrc ? 1 : 0, transition: 'opacity 0.25s ease' }}
          />
        </div>

        <p className="mb-1.5 inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-[0.2em] text-amber-300 uppercase">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Fluff’s Magic Snow Globe · Kit Digital</span>
        </p>

        <h1 className="font-display text-2xl leading-tight font-bold text-white sm:text-3xl">
          Código de Acceso
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-amber-100/85 sm:text-sm">
          Ingresa el código incluido en tu PDF <strong className="text-amber-200">Acceso_al_Juego_Fluff.pdf</strong> · Digite seu código do Kit · Enter your Digital Kit code.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3">
          <div className="relative">
            <KeyRound
              className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-amber-300/80"
              aria-hidden="true"
            />
            <input
              type="text"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                if (errorVisible) setErrorVisible(false);
              }}
              data-testid="access-code-input"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              maxLength={24}
              placeholder="XXXX-2026"
              aria-label="Código de acceso del Kit Digital"
              className={`font-display min-h-[54px] w-full rounded-2xl border-2 bg-white/10 pr-4 pl-11 text-center text-xl font-bold tracking-[0.14em] text-white uppercase placeholder-amber-100/40 focus:outline-none ${
                errorVisible
                  ? 'border-rose-400 focus:border-rose-300'
                  : 'border-amber-200/30 focus:border-amber-300'
              }`}
            />
          </div>

          {errorVisible && (
            <p
              role="alert"
              data-testid="access-code-error"
              className="rounded-xl border border-rose-400/40 bg-rose-500/18 px-3 py-2 text-xs font-bold text-rose-200"
            >
              Código incorrecto · Código inválido · Incorrect code. Revisa tu archivo PDF.
            </p>
          )}

          <button
            type="submit"
            data-testid="unlock-access-btn"
            className="font-display inline-flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-amber-200 bg-amber-400 px-6 py-3 text-lg font-bold text-[#1e1208] shadow-[0_14px_34px_rgba(251,191,36,0.38)] transition-transform hover:scale-[1.02] hover:bg-amber-300 active:scale-[0.98]"
          >
            <LockOpen className="h-5 w-5" aria-hidden="true" />
            <span>Entrar al Juego · Entrar · Enter</span>
          </button>
        </form>

        <p className="mt-4 text-[11px] leading-relaxed text-amber-100/60">
          Solo se pide una vez en este dispositivo · Solicitado apenas uma vez · Only asked once on this device.
        </p>
      </div>
    </div>
  );
};
