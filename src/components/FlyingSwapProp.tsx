import React from 'react';

export interface FlightState {
  active: boolean;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  key: number;
}

interface FlyingSwapPropProps {
  flight: FlightState | null;
}

export const FlyingSwapProp: React.FC<FlyingSwapPropProps> = ({ flight }) => {
  const [launched, setLaunched] = React.useState(false);

  React.useEffect(() => {
    if (!flight || !flight.active) {
      setLaunched(false);
      return;
    }
    setLaunched(false);
    const id1 = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setLaunched(true);
      });
    });
    return () => window.cancelAnimationFrame(id1);
  }, [flight]);

  if (!flight || !flight.active) return null;

  return (
    <svg
      key={flight.key}
      aria-hidden="true"
      viewBox="0 0 110 110"
      className="pointer-events-none fixed z-50 h-[92px] w-[92px]"
      style={{
        left: `${launched ? flight.endX : flight.startX}px`,
        top: `${launched ? flight.endY : flight.startY}px`,
        transform: launched ? 'scale(0.62) rotate(360deg)' : 'scale(1.05) rotate(0deg)',
        opacity: launched ? 0.92 : 1,
        transition:
          'left 0.68s cubic-bezier(0.34, 1.38, 0.64, 1), top 0.68s cubic-bezier(0.34, 1.38, 0.64, 1), transform 0.68s ease-out',
        filter: 'drop-shadow(0 10px 18px rgba(0, 0, 0, 0.5))',
      }}
    >
      <rect x="20" y="34" width="58" height="9" rx="4" fill="#0f172a" />
      <rect x="29" y="6" width="40" height="30" rx="4" fill="#1e293b" />
      <rect x="29" y="27" width="40" height="6.5" fill="#ef4444" />
      <path
        d="M 24 64 Q 56 68 92 78 Q 56 85 24 82 Z"
        fill="#f97316"
        stroke="#c2410c"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
};
