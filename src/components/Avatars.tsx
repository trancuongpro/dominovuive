import React from 'react';

export type AvatarGender = 'Nam' | 'Nữ';
export type AvatarAgeGroup = 'Trẻ' | 'Trung niên' | 'Cao tuổi';

export interface AvatarMeta {
  id: number;
  gender: AvatarGender;
  ageGroup: AvatarAgeGroup;
  label: string;
}

const SKIN_TONES = ['#FCE0C8', '#F4C9A5', '#E5B28A', '#D99E73', '#FAD6B8'];
const BG_PALETTES: Array<[string, string]> = [
  ['#1E293B', '#0F172A'],
  ['#312E81', '#1E1B4B'],
  ['#064E3B', '#022C22'],
  ['#7C2D12', '#431407'],
  ['#581C87', '#3B0764'],
  ['#134E4A', '#042F2E'],
  ['#831843', '#500724'],
  ['#1E3A8A', '#172554'],
  ['#713F12', '#422006'],
  ['#374151', '#111827'],
];
const SHIRT_COLORS = [
  '#DC2626',
  '#2563EB',
  '#059669',
  '#D97706',
  '#7C3AED',
  '#DB2777',
  '#0D9488',
  '#475569',
  '#B45309',
  '#1D4ED8',
];
const YOUNG_HAIR = ['#18181B', '#27272A', '#3F271E', '#4A2C1D', '#1E293B'];
const MID_HAIR = ['#1F2937', '#2E231D', '#3B3B44', '#4B5563', '#27272A'];
const ELDER_HAIR = ['#E2E8F0', '#CBD5E1', '#94A3B8', '#F1F5F9', '#D1D5DB'];

export const AVATAR_METADATA: AvatarMeta[] = Array.from({ length: 50 }, (_, id) => {
  const gender: AvatarGender = id % 2 === 0 ? 'Nam' : 'Nữ';
  let ageGroup: AvatarAgeGroup;
  if (id < 18) ageGroup = 'Trẻ';
  else if (id < 34) ageGroup = 'Trung niên';
  else ageGroup = 'Cao tuổi';

  const titlePrefix =
    ageGroup === 'Trẻ'
      ? gender === 'Nam'
        ? 'Thanh niên'
        : 'Thiếu nữ'
      : ageGroup === 'Trung niên'
      ? gender === 'Nam'
        ? 'Quý ông'
        : 'Quý bà'
      : gender === 'Nam'
      ? 'Bác trai'
      : 'Bác gái';

  return {
    id,
    gender,
    ageGroup,
    label: `${titlePrefix} #${id + 1}`,
  };
});

interface AvatarPortraitProps {
  avatarId: number;
  size?: number;
  className?: string;
}

export const AvatarPortrait: React.FC<AvatarPortraitProps> = ({
  avatarId,
  size = 48,
  className = '',
}) => {
  const id = ((avatarId % 50) + 50) % 50;
  const meta = AVATAR_METADATA[id];
  const isMale = meta.gender === 'Nam';
  const isYoung = meta.ageGroup === 'Trẻ';
  const isElder = meta.ageGroup === 'Cao tuổi';

  const skin = SKIN_TONES[(id * 3) % SKIN_TONES.length];
  const [bgTop, bgBot] = BG_PALETTES[id % BG_PALETTES.length];
  const shirt = SHIRT_COLORS[(id * 7 + 3) % SHIRT_COLORS.length];

  const hairPalette = isYoung ? YOUNG_HAIR : isElder ? ELDER_HAIR : MID_HAIR;
  const hairColor = hairPalette[(id * 5) % hairPalette.length];

  const hasGlasses = id % 5 === 1 || (isElder && id % 3 === 0);
  const hasMustache = isMale && !isYoung && (id % 4 === 0 || (isElder && id % 2 === 0));
  const hasBeard = isMale && isElder && id % 3 === 1;
  const hasHat = id % 11 === 4 || id % 13 === 7;
  const hasEarrings = !isMale && (id % 3 === 1 || id % 4 === 2);
  const smileType = id % 3; // 0: grin, 1: warm smile, 2: smirk
  const hairVariant = Math.floor(id / 2) % 5;

  const gradId = `av-bg-${id}-${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`rounded-full shrink-0 select-none ${className}`}
      aria-label={meta.label}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="80" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={bgTop} />
          <stop offset="100%" stopColor={bgBot} />
        </linearGradient>
      </defs>

      {/* Background */}
      <circle cx="40" cy="40" r="40" fill={`url(#${gradId})`} />
      <circle cx="40" cy="40" r="38.5" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" />

      {/* Back Hair for women */}
      {!isMale && (
        <>
          {hairVariant === 0 && (
            <path d="M18 38C18 22 27 14 40 14C53 14 62 22 62 38V62C62 64 56 66 40 66C24 66 18 64 18 62V38Z" fill={hairColor} />
          )}
          {hairVariant === 1 && (
            <path d="M19 36C19 20 28 14 40 14C52 14 61 20 61 36L63 54C56 58 24 58 17 54L19 36Z" fill={hairColor} />
          )}
          {hairVariant === 2 && (
            <>
              <circle cx="40" cy="14" r="9" fill={hairColor} />
              <circle cx="40" cy="14" r="9.5" stroke="#F59E0B" strokeWidth="1.2" strokeDasharray="3 3" />
            </>
          )}
          {hairVariant === 3 && (
            <path d="M17 37C17 21 27 14 40 14C53 14 63 21 63 37C63 45 59 50 56 52H24C21 50 17 45 17 37Z" fill={hairColor} />
          )}
          {hairVariant === 4 && (
            <>
              <circle cx="20" cy="44" r="8" fill={hairColor} />
              <circle cx="60" cy="44" r="8" fill={hairColor} />
            </>
          )}
        </>
      )}

      {/* Shoulders & Attire */}
      <path d="M14 78C16 61 25 56 40 56C55 56 64 61 66 78H14Z" fill={shirt} />
      <path d="M33 56L40 65L47 56" fill="rgba(255,255,255,0.22)" />
      {isMale && !isYoung && (
        <path d="M38.5 62L40 76L41.5 62L40 59Z" fill="#F59E0B" opacity="0.85" />
      )}

      {/* Neck */}
      <rect x="34" y="48" width="12" height="11" rx="5" fill={skin} />
      <path d="M34 51C36.5 53 43.5 53 46 51" fill="rgba(0,0,0,0.12)" />

      {/* Ears */}
      <circle cx="23" cy="39" r="4" fill={skin} />
      <circle cx="57" cy="39" r="4" fill={skin} />
      {hasEarrings && (
        <>
          <circle cx="22.5" cy="43.5" r="2" fill="#FBBF24" />
          <circle cx="57.5" cy="43.5" r="2" fill="#FBBF24" />
        </>
      )}

      {/* Face */}
      <rect x="24" y="21" width="32" height="33" rx="16" fill={skin} />

      {/* Rosy cheeks for youth / women */}
      {(isYoung || !isMale) && (
        <>
          <ellipse cx="29.5" cy="41.5" rx="3" ry="1.8" fill="#F43F5E" opacity="0.22" />
          <ellipse cx="50.5" cy="41.5" rx="3" ry="1.8" fill="#F43F5E" opacity="0.22" />
        </>
      )}

      {/* Subtle age lines for middle-aged & elderly */}
      {!isYoung && (
        <>
          <path d="M32 25.5C35 24.7 45 24.7 48 25.5" stroke="rgba(120,65,35,0.24)" strokeWidth="1" strokeLinecap="round" />
          {isElder && (
            <>
              <path d="M28 42C29.5 44.5 30 46 31 47.5" stroke="rgba(120,65,35,0.25)" strokeWidth="1" strokeLinecap="round" />
              <path d="M52 42C50.5 44.5 50 46 49 47.5" stroke="rgba(120,65,35,0.25)" strokeWidth="1" strokeLinecap="round" />
            </>
          )}
        </>
      )}

      {/* Eyes */}
      <circle cx="33.5" cy="36.5" r="2.2" fill="#111827" />
      <circle cx="46.5" cy="36.5" r="2.2" fill="#111827" />
      <circle cx="34.2" cy="35.8" r="0.7" fill="#FFFFFF" />
      <circle cx="47.2" cy="35.8" r="0.7" fill="#FFFFFF" />

      {/* Eyebrows */}
      <path
        d={isMale ? 'M29.5 32C31.5 30.8 35.5 31 37 32' : 'M30 32.3C32 31.2 35.2 31.4 36.8 32.3'}
        stroke={hairColor}
        strokeWidth={isMale ? '2' : '1.4'}
        strokeLinecap="round"
      />
      <path
        d={isMale ? 'M43 32C44.5 31 48.5 30.8 50.5 32' : 'M43.2 32.3C44.8 31.4 48 31.2 50 32.3'}
        stroke={hairColor}
        strokeWidth={isMale ? '2' : '1.4'}
        strokeLinecap="round"
      />

      {/* Nose */}
      <path d="M40 37.5V41.5L42 42.2" stroke="rgba(120,65,35,0.35)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />

      {/* Glasses */}
      {hasGlasses && (
        <g stroke="#F59E0B" strokeWidth="1.5" fill="rgba(255,255,255,0.1)">
          <rect x="28" y="33.2" width="10.5" height="7" rx="2.5" />
          <rect x="41.5" y="33.2" width="10.5" height="7" rx="2.5" />
          <line x1="38.5" y1="36.2" x2="41.5" y2="36.2" />
        </g>
      )}

      {/* Beard / Mustache */}
      {hasBeard && (
        <path d="M27 45C27 52 33 56.5 40 56.5C47 56.5 53 52 53 45C50 48.5 45.5 50.5 40 50.5C34.5 50.5 30 48.5 27 45Z" fill={hairColor} opacity="0.92" />
      )}
      {hasMustache && (
        <path d="M33.5 44.5C36 42.8 40 43.8 40 44.5C40 43.8 44 42.8 46.5 44.5" stroke={hairColor} strokeWidth="2.3" strokeLinecap="round" />
      )}

      {/* Mouth */}
      {smileType === 0 && (
        <path d="M35 46.5C36.8 49 43.2 49 45 46.5Z" fill="#FFFFFF" stroke="#9F1239" strokeWidth="1.1" strokeLinejoin="round" />
      )}
      {smileType === 1 && (
        <path d="M35.5 46.8C37.5 48.8 42.5 48.8 44.5 46.8" stroke={!isMale ? '#BE123C' : '#7C2D12'} strokeWidth="1.7" strokeLinecap="round" />
      )}
      {smileType === 2 && (
        <path d="M36 47.2C38.5 48.5 42.5 47.6 44.5 46.2" stroke={!isMale ? '#BE123C' : '#7C2D12'} strokeWidth="1.6" strokeLinecap="round" />
      )}

      {/* Front Hair */}
      {isMale ? (
        <>
          {hairVariant === 0 && (
            <path d="M23 32C22 21 30 15 40 15C50 15 58 21 57 32C53 25 46 23 40 23C34 23 27 25 23 32Z" fill={hairColor} />
          )}
          {hairVariant === 1 && (
            <path d="M23 31C23 19 31 13 41 14C51 15 57 21 57 31C52 24 41 21 29 25L23 31Z" fill={hairColor} />
          )}
          {hairVariant === 2 && (
            <path d="M23 32C22 23 27 16 40 16C53 16 58 23 57 32L54 24L47 21L40 25L33 21L26 24Z" fill={hairColor} />
          )}
          {hairVariant === 3 && (
            // Elder gentleman thinning side hair
            isElder ? (
              <>
                <path d="M23 33C23 27 25 24 27 23V31Z" fill={hairColor} />
                <path d="M57 33C57 27 55 24 53 23V31Z" fill={hairColor} />
              </>
            ) : (
              <path d="M24 31C24 20 32 16 40 16C48 16 56 20 56 31C51 26 44 25 40 25C36 25 29 26 24 31Z" fill={hairColor} />
            )
          )}
          {hairVariant === 4 && (
            <path d="M22 31C23 18 33 14 44 15C52 16 57 22 57 31C51 24 38 22 22 31Z" fill={hairColor} />
          )}
        </>
      ) : (
        <>
          <path d="M23 33C23 20 31 15 40 15C49 15 57 20 57 33C53 26 45 23 40 26C35 23 27 26 23 33Z" fill={hairColor} />
          {hairVariant % 2 === 0 && (
            <circle cx="52" cy="24" r="2.2" fill="#F59E0B" />
          )}
        </>
      )}

      {/* Optional Stylish Hat / Beret / Nón */}
      {hasHat && (
        <g>
          <path d="M20 25C24 14 56 14 60 25H20Z" fill="#B45309" />
          <path d="M16 25H64C64 27 54 28 40 28C26 28 16 27 16 25Z" fill="#F59E0B" />
        </g>
      )}
    </svg>
  );
};
