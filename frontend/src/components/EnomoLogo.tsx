import React from 'react';

interface EnomoLogoProps {
  size?: number;
  showText?: boolean;
  subtitle?: string;
}

export const EnomoLogo: React.FC<EnomoLogoProps> = ({
  size = 36,
  showText = true,
  subtitle = 'Spot FX & CFDs',
}) => {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="enomoBg" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1d4ed8" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id="enomoAccent" x1="10" y1="28" x2="32" y2="10" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0ecb81" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill="url(#enomoBg)" />
        <rect
          x="0.75"
          y="0.75"
          width="38.5"
          height="38.5"
          rx="9.25"
          stroke="#3b82f6"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
        <path
          d="M10 12H23.5M10 20H20M10 28H24.5"
          stroke="#ffffff"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path d="M10 12V28" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
        <path
          d="M21 25L26 19.5L29 22L33 13"
          stroke="url(#enomoAccent)"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="33" cy="13" r="2.2" fill="#0ecb81" />
      </svg>

      {showText && (
        <div className="text-left">
          <div className="text-sm sm:text-base font-bold text-white tracking-tight leading-none">
            Enomo <span className="text-[#0ecb81]">Forex</span>
          </div>
          {subtitle && <div className="text-[10px] text-slate-400 mt-0.5">{subtitle}</div>}
        </div>
      )}
    </div>
  );
};
