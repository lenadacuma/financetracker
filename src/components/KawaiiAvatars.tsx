import React from 'react';

export interface KawaiiAvatarDef {
  id: string;
  label: string;
  bg: string;
}

export const KAWAII_AVATARS: KawaiiAvatarDef[] = [
  { id: 'bunny', label: 'Mochi Bunny', bg: '#F3EDFA' },
  { id: 'bear', label: 'Butter Bear', bg: '#FBF1E4' },
  { id: 'kitty', label: 'Cloud Kitty', bg: '#FCEAF2' },
  { id: 'puppy', label: 'Latte Puppy', bg: '#F5EDE4' },
  { id: 'froggy', label: 'Matcha Frog', bg: '#E6F5EC' },
  { id: 'star', label: 'Twinkle Star', bg: '#F4EEFA' },
  { id: 'cloud', label: 'Dream Cloud', bg: '#E9F2FB' },
  { id: 'peach', label: 'Sweet Peach', bg: '#FDECE8' },
];

export const KawaiiAvatar: React.FC<{
  avatarId: string;
  size?: number;
  className?: string;
}> = ({ avatarId, size = 48, className = '' }) => {
  const def = KAWAII_AVATARS.find((a) => a.id === avatarId) ?? KAWAII_AVATARS[0];

  return (
    <div
      style={{ width: size, height: size, backgroundColor: def.bg }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-[#514466]/15 overflow-hidden select-none ${className}`}
      aria-label={def.label}
    >
      <svg viewBox="0 0 64 64" width={size} height={size} fill="none">
        {avatarId === 'bunny' && (
          <>
            <ellipse cx="23" cy="18" rx="5.5" ry="12" transform="rotate(-10 23 18)" fill="#FFFCFF" stroke="#514466" strokeWidth="2.5" />
            <ellipse cx="23" cy="19" rx="2.5" ry="7" transform="rotate(-10 23 19)" fill="#F7D9E8" />
            <ellipse cx="41" cy="18" rx="5.5" ry="12" transform="rotate(10 41 18)" fill="#FFFCFF" stroke="#514466" strokeWidth="2.5" />
            <ellipse cx="41" cy="19" rx="2.5" ry="7" transform="rotate(10 41 19)" fill="#F7D9E8" />
            <circle cx="32" cy="39" r="16" fill="#FFFCFF" stroke="#514466" strokeWidth="2.5" />
            <circle cx="26" cy="37" r="2.2" fill="#514466" />
            <circle cx="38" cy="37" r="2.2" fill="#514466" />
            <ellipse cx="21" cy="41" rx="3.2" ry="2" fill="#F7D9E8" />
            <ellipse cx="43" cy="41" rx="3.2" ry="2" fill="#F7D9E8" />
            <path d="M29.5 40.5C30.8 42.3 33.2 42.3 34.5 40.5" stroke="#514466" strokeWidth="2" strokeLinecap="round" />
            <path d="M32 23L37 20L39 25L32 27L25 25L27 20L32 23Z" fill="#C8B6E8" stroke="#514466" strokeWidth="1.8" strokeLinejoin="round" />
          </>
        )}
        {avatarId === 'bear' && (
          <>
            <circle cx="19" cy="24" r="7" fill="#E8C9A9" stroke="#514466" strokeWidth="2.5" />
            <circle cx="19" cy="24" r="3.5" fill="#F7D9E8" />
            <circle cx="45" cy="24" r="7" fill="#E8C9A9" stroke="#514466" strokeWidth="2.5" />
            <circle cx="45" cy="24" r="3.5" fill="#F7D9E8" />
            <circle cx="32" cy="37" r="16.5" fill="#E8C9A9" stroke="#514466" strokeWidth="2.5" />
            <ellipse cx="32" cy="42" rx="7" ry="5.5" fill="#FFF7EE" />
            <circle cx="25.5" cy="35" r="2.2" fill="#514466" />
            <circle cx="38.5" cy="35" r="2.2" fill="#514466" />
            <ellipse cx="32" cy="39.5" rx="2.4" ry="1.7" fill="#514466" />
            <ellipse cx="20.5" cy="40" rx="3" ry="1.8" fill="#F4B8CC" />
            <ellipse cx="43.5" cy="40" rx="3" ry="1.8" fill="#F4B8CC" />
          </>
        )}
        {avatarId === 'kitty' && (
          <>
            <path d="M17 31L18 16L29 24Z" fill="#FFFCFF" stroke="#514466" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M47 31L46 16L35 24Z" fill="#FFFCFF" stroke="#514466" strokeWidth="2.5" strokeLinejoin="round" />
            <ellipse cx="32" cy="38" rx="17" ry="14.5" fill="#FFFCFF" stroke="#514466" strokeWidth="2.5" />
            <circle cx="25.5" cy="37" r="2.2" fill="#514466" />
            <circle cx="38.5" cy="37" r="2.2" fill="#514466" />
            <ellipse cx="21" cy="41" rx="3" ry="1.8" fill="#F7D9E8" />
            <ellipse cx="43" cy="41" rx="3" ry="1.8" fill="#F7D9E8" />
            <path d="M30 40.5C31 42 33 42 34 40.5" stroke="#514466" strokeWidth="2" strokeLinecap="round" />
            <path d="M13 36H19M13 40H19M45 36H51M45 40H51" stroke="#514466" strokeWidth="1.8" strokeLinecap="round" />
          </>
        )}
        {avatarId === 'puppy' && (
          <>
            <ellipse cx="16" cy="36" rx="6" ry="12" transform="rotate(14 16 36)" fill="#D9B79B" stroke="#514466" strokeWidth="2.5" />
            <ellipse cx="48" cy="36" rx="6" ry="12" transform="rotate(-14 48 36)" fill="#D9B79B" stroke="#514466" strokeWidth="2.5" />
            <circle cx="32" cy="36" r="15.5" fill="#FFF9F2" stroke="#514466" strokeWidth="2.5" />
            <circle cx="26" cy="35" r="2.2" fill="#514466" />
            <circle cx="38" cy="35" r="2.2" fill="#514466" />
            <ellipse cx="32" cy="39" rx="2.6" ry="1.8" fill="#514466" />
            <path d="M29.5 42C31 43.8 33 43.8 34.5 42" stroke="#514466" strokeWidth="1.8" strokeLinecap="round" />
            <ellipse cx="22" cy="39.5" rx="2.8" ry="1.7" fill="#F7D9E8" />
            <ellipse cx="42" cy="39.5" rx="2.8" ry="1.7" fill="#F7D9E8" />
          </>
        )}
        {avatarId === 'froggy' && (
          <>
            <circle cx="22" cy="24" r="7" fill="#BCE3CE" stroke="#514466" strokeWidth="2.5" />
            <circle cx="42" cy="24" r="7" fill="#BCE3CE" stroke="#514466" strokeWidth="2.5" />
            <ellipse cx="32" cy="39" rx="18" ry="13.5" fill="#BCE3CE" stroke="#514466" strokeWidth="2.5" />
            <circle cx="22" cy="24" r="2.3" fill="#514466" />
            <circle cx="42" cy="24" r="2.3" fill="#514466" />
            <ellipse cx="21" cy="39" rx="3.2" ry="2" fill="#F7D9E8" />
            <ellipse cx="43" cy="39" rx="3.2" ry="2" fill="#F7D9E8" />
            <path d="M27 38.5C29.5 41.5 34.5 41.5 37 38.5" stroke="#514466" strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}
        {avatarId === 'star' && (
          <>
            <path
              d="M32 11L38.2 23.5L52 25.5L42 35.2L44.4 49L32 42.5L19.6 49L22 35.2L12 25.5L25.8 23.5L32 11Z"
              fill="#FBE4A8"
              stroke="#514466"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <circle cx="27" cy="32" r="2" fill="#514466" />
            <circle cx="37" cy="32" r="2" fill="#514466" />
            <ellipse cx="23.5" cy="35.5" rx="2.5" ry="1.5" fill="#F4B8CC" />
            <ellipse cx="40.5" cy="35.5" rx="2.5" ry="1.5" fill="#F4B8CC" />
            <path d="M29.5 35.5C30.8 37.2 33.2 37.2 34.5 35.5" stroke="#514466" strokeWidth="1.9" strokeLinecap="round" />
          </>
        )}
        {avatarId === 'cloud' && (
          <>
            <path
              d="M19 46H45C50 46 53 42.5 53 38C53 33.8 50 30.6 46 30.2C45 23.8 39.5 19 32.8 19C27 19 22 22.8 20.5 28.2C15.5 28.8 12 32.5 12 37.5C12 42.5 15 46 19 46Z"
              fill="#FFFCFF"
              stroke="#514466"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <circle cx="26.5" cy="35.5" r="2" fill="#514466" />
            <circle cx="37.5" cy="35.5" r="2" fill="#514466" />
            <ellipse cx="22.5" cy="38.5" rx="2.7" ry="1.6" fill="#F7D9E8" />
            <ellipse cx="41.5" cy="38.5" rx="2.7" ry="1.6" fill="#F7D9E8" />
            <path d="M29.5 38.5C30.8 40.2 33.2 40.2 34.5 38.5" stroke="#514466" strokeWidth="1.9" strokeLinecap="round" />
          </>
        )}
        {avatarId === 'peach' && (
          <>
            <path d="M32 22C25 16 14 21 15 34C16 44 26 50 32 52C38 50 48 44 49 34C50 21 39 16 32 22Z" fill="#F9C5BE" stroke="#514466" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M32 21C35 14 42 13 44 17C40 20 36 21 32 21Z" fill="#A9DABF" stroke="#514466" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="26.5" cy="35" r="2.1" fill="#514466" />
            <circle cx="37.5" cy="35" r="2.1" fill="#514466" />
            <ellipse cx="22.5" cy="38.5" rx="2.7" ry="1.6" fill="#F49CB5" />
            <ellipse cx="41.5" cy="38.5" rx="2.7" ry="1.6" fill="#F49CB5" />
            <path d="M29.5 38.5C30.8 40.2 33.2 40.2 34.5 38.5" stroke="#514466" strokeWidth="1.9" strokeLinecap="round" />
          </>
        )}
      </svg>
    </div>
  );
};
