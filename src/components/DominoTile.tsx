import React from 'react';

interface DominoTileProps {
  a?: number;
  b?: number;
  faceDown?: boolean;
  orientation?: 'vertical' | 'horizontal';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  playable?: boolean;
  selected?: boolean;
  disabled?: boolean;
  isAnchor?: boolean;
  onClick?: () => void;
  className?: string;
}

// Normalized 3x3 coordinates (0..100 inside half-face)
const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  0: [],
  1: [[50, 50]],
  2: [
    [26, 26],
    [74, 74],
  ],
  3: [
    [25, 25],
    [50, 50],
    [75, 75],
  ],
  4: [
    [26, 26],
    [74, 26],
    [26, 74],
    [74, 74],
  ],
  5: [
    [25, 25],
    [75, 25],
    [50, 50],
    [25, 75],
    [75, 75],
  ],
  6: [
    [26, 22],
    [74, 22],
    [26, 50],
    [74, 50],
    [26, 78],
    [74, 78],
  ],
};

// Standard Vietnamese & International black & red pips: 1 and 4 are vibrant red; 2, 3, 5, 6 are deep matte black
function getPipColor(value: number): string {
  if (value === 1 || value === 4) return '#DC2626';
  return '#111827';
}

const SIZE_DIMENSIONS: Record<'xs' | 'sm' | 'md' | 'lg', { short: number; long: number }> = {
  xs: { short: 22, long: 42 },
  sm: { short: 32, long: 62 },
  md: { short: 38, long: 74 },
  lg: { short: 46, long: 88 },
};

const PipHalf: React.FC<{ value: number; isBig?: boolean }> = ({ value, isBig }) => {
  const pips = PIP_POSITIONS[value] || [];
  const color = getPipColor(value);
  const radius = value === 1 ? (isBig ? 14 : 13) : 9.6;

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full block" aria-hidden="true">
      {pips.map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r={radius} fill={color} />
      ))}
    </svg>
  );
};

export const DominoTile: React.FC<DominoTileProps> = ({
  a = 0,
  b = 0,
  faceDown = false,
  orientation = 'vertical',
  size = 'md',
  playable = false,
  selected = false,
  disabled = false,
  isAnchor = false,
  onClick,
  className = '',
}) => {
  const dims = SIZE_DIMENSIONS[size];
  const width = orientation === 'vertical' ? dims.short : dims.long;
  const height = orientation === 'vertical' ? dims.long : dims.short;

  const interactiveClasses = onClick
    ? playable
      ? 'cursor-pointer hover:-translate-y-1.5 active:scale-95 transition-all duration-150'
      : 'cursor-not-allowed'
    : '';

  const ringClasses = selected
    ? 'ring-2 ring-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.6)] -translate-y-2'
    : playable && onClick
    ? 'ring-1 ring-emerald-400/80 shadow-[0_6px_16px_rgba(16,185,129,0.28)]'
    : isAnchor
    ? 'ring-1 ring-amber-400/70 shadow-[0_4px_14px_rgba(245,158,11,0.28)]'
    : 'shadow-[0_4px_10px_rgba(0,0,0,0.6)]';

  const dimClass = disabled && !playable ? 'opacity-50 saturate-75' : '';

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      disabled={onClick ? disabled && !playable : undefined}
      style={{ width: `${width}px`, height: `${height}px` }}
      aria-label={faceDown ? 'Quân cờ úp' : `Quân Domino ${a} - ${b}`}
      className={`relative rounded-[7px] p-[2.5px] select-none shrink-0 flex items-center justify-center ${interactiveClasses} ${ringClasses} ${dimClass} ${className}`}
    >
      {/* Matte Black Outer Body */}
      <div
        className="w-full h-full rounded-[6px] overflow-hidden flex items-center justify-center relative"
        style={{
          background: 'linear-gradient(145deg, #24262d 0%, #141519 60%, #0d0e11 100%)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.14), inset 0 -1.5px 0 rgba(0,0,0,0.8)',
        }}
      >
        {faceDown ? (
          /* Matte Black Back with Golden-White Crescent Moon Emblem */
          <div className="w-full h-full flex items-center justify-center p-1">
            <div className="w-full h-full rounded-[4px] border border-amber-200/20 flex items-center justify-center bg-[#121318]">
              <svg
                viewBox="0 0 36 36"
                className="w-[62%] h-[62%]"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="moon-gold-white" x1="6" y1="6" x2="30" y2="30" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FFFBEB" />
                    <stop offset="55%" stopColor="#FDE68A" />
                    <stop offset="100%" stopColor="#F59E0B" />
                  </linearGradient>
                </defs>
                {/* Golden-white crescent moon */}
                <path
                  d="M22.5 7.2C16.2 7.2 11.2 12.2 11.2 18.5C11.2 24.8 16.2 29.8 22.5 29.8C24.4 29.8 26.2 29.3 27.8 28.5C22.4 28 18.2 23.7 18.2 18.5C18.2 13.3 22.4 9 27.8 8.5C26.2 7.7 24.4 7.2 22.5 7.2Z"
                  fill="url(#moon-gold-white)"
                />
                {/* Tiny companion star */}
                <path
                  d="M25.5 14.5L26.2 16.2L28 16.9L26.2 17.6L25.5 19.3L24.8 17.6L23 16.9L24.8 16.2L25.5 14.5Z"
                  fill="#FEF9C3"
                />
              </svg>
            </div>
          </div>
        ) : (
          /* Crisp White Front Face inside Matte Black Frame */
          <div
            className={`w-[calc(100%-4px)] h-[calc(100%-4px)] rounded-[4px] bg-[#FAF9F5] flex ${
              orientation === 'vertical' ? 'flex-col' : 'flex-row'
            } items-center justify-between overflow-hidden`}
            style={{
              boxShadow: 'inset 0 0 2px rgba(0,0,0,0.2)',
            }}
          >
            <div className="flex-1 w-full h-full p-[2px] flex items-center justify-center">
              <PipHalf value={a} isBig={size === 'lg'} />
            </div>

            {/* Matte Black Divider Line */}
            <div
              className={
                orientation === 'vertical'
                  ? 'w-[78%] h-[1.5px] bg-[#1f2026] shrink-0 rounded-full'
                  : 'h-[78%] w-[1.5px] bg-[#1f2026] shrink-0 rounded-full'
              }
            />

            <div className="flex-1 w-full h-full p-[2px] flex items-center justify-center">
              <PipHalf value={b} isBig={size === 'lg'} />
            </div>
          </div>
        )}
      </div>
    </Tag>
  );
};
