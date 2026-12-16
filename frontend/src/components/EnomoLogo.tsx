import React from 'react';

interface EnomoLogoProps {
  size?: number;
  showText?: boolean;
  subtitle?: string;
  variant?: 'trader' | 'admin' | 'manager';
}

export const EnomoLogo: React.FC<EnomoLogoProps> = ({
  size = 36,
  showText = true,
  subtitle = 'Spot FX & CFDs',
  variant = 'trader',
}) => {
  const palette =
    variant === 'admin'
      ? {
          bg1: '#065f46',
          bg2: '#0f172a',
          stroke: '#10b981',
          accent1: '#34d399',
          accent2: '#f59e0b',
          dot: '#f59e0b',
          titleSuffix: 'Admin',
          titleColor: 'text-emerald-400',
        }
      : variant === 'manager'
      ? {
          bg1: '#0369a1',
          bg2: '#0f172a',
          stroke: '#38bdf8',
          accent1: '#38bdf8',
          accent2: '#818cf8',
          dot: '#38bdf8',
          titleSuffix: 'Desk',
          titleColor: 'text-sky-400',
        }
      : {
          bg1: '#1d4ed8',
          bg2: '#0f172a',
          stroke: '#3b82f6',
          accent1: '#38bdf8',
          accent2: '#0ecb81',
          dot: '#0ecb81',
          titleSuffix: 'Forex',
          titleColor: 'text-[#0ecb81]',
        };

  const gradId = `enomoBg_${variant}`;
  const accId = `enomoAccent_${variant}`;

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
          <linearGradient id={gradId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.bg1} />
            <stop offset="100%" stopColor={palette.bg2} />
          </linearGradient>
          <linearGradient id={accId} x1="10" y1="28" x2="32" y2="10" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.accent1} />
            <stop offset="100%" stopColor={palette.accent2} />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill={`url(#${gradId})`} />
        <rect
          x="0.75"
          y="0.75"
          width="38.5"
          height="38.5"
          rx="9.25"
          stroke={palette.stroke}
          strokeOpacity="0.45"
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
          stroke={`url(#${accId})`}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="33" cy="13" r="2.2" fill={palette.dot} />
      </svg>

      {showText && (
        <div className="text-left">
          <div className="text-sm sm:text-base font-bold text-white tracking-tight leading-none">
            Enomo <span className={palette.titleColor}>{palette.titleSuffix}</span>
          </div>
          {subtitle && <div className="text-[10px] text-slate-400 mt-0.5">{subtitle}</div>}
        </div>
      )}
    </div>
  );
};
