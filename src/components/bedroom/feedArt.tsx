import type { ReactNode } from 'react';
import type { AvatarKey, PostArtKey } from '../../story/scenes/nightBefore.feed';

/*
 * Illustrations and icons for the phone's social feed.
 * Small inline SVGs: no image files to load, crisp at any size.
 * No element ids are used, because every post appears twice in the looping feed.
 */

const INK = '#1d1d1b';

/* ---------- profile pictures (viewBox 0 0 40 40) ---------- */

function Person({ bg, skin, hair, shirt }: { bg: string; skin: string; hair: string; shirt: string }) {
  return (
    <>
      <rect width="40" height="40" fill={bg} />
      <path d="M8 40 C 9 30, 31 30, 32 40 Z" fill={shirt} />
      <circle cx="20" cy="18" r="7.5" fill={skin} />
      <path d="M12.5 17 C 12 9, 28 9, 27.5 17 C 25 13, 16 13, 12.5 17 Z" fill={hair} />
    </>
  );
}

const AVATARS: Record<AvatarKey, ReactNode> = {
  you: <Person bg="#a9d6f5" skin="#e8b98f" hair="#3a2a22" shirt="#ffe08a" />,
  jules: <Person bg="#f4a38c" skin="#c98e64" hair="#2b1d18" shirt="#6b4a8a" />,
  milo: <Person bg="#ffd45c" skin="#f1c7a0" hair="#8a5a2b" shirt="#d9553e" />,
  ocean: (
    <>
      <rect width="40" height="40" fill="#5fb3c9" />
      <circle cx="28" cy="13" r="5" fill="#ffe08a" />
      <path d="M0 26 C 7 21, 13 31, 20 26 S 33 21, 40 26 V40 H0 Z" fill="#2f7f9e" />
    </>
  ),
  kickoff: (
    <>
      <rect width="40" height="40" fill="#5f9e5a" />
      <circle cx="20" cy="20" r="11" fill="#fff" stroke={INK} strokeWidth="1.5" />
      <path d="M20 15 L 24.5 18.5 L 23 23.5 L 17 23.5 L 15.5 18.5 Z" fill={INK} />
    </>
  ),
  whiskers: (
    <>
      <rect width="40" height="40" fill="#b9a5e0" />
      <path d="M10 30 C 10 18, 30 18, 30 30 Z M 11 22 L 12 12 L 18 18 Z M 29 22 L 28 12 L 22 18 Z" fill="#3a3346" />
      <circle cx="16.5" cy="24" r="1.6" fill="#ffd45c" />
      <circle cx="23.5" cy="24" r="1.6" fill="#ffd45c" />
    </>
  ),
  latte: (
    <>
      <rect width="40" height="40" fill="#c99a72" />
      <circle cx="20" cy="21" r="11" fill="#f6f1ea" />
      <circle cx="20" cy="21" r="8" fill="#9a6a47" />
      <path d="M20 25 C 14 20, 16 16, 20 19 C 24 16, 26 20, 20 25 Z" fill="#f3e6d3" />
    </>
  ),
};

export function Avatar({ which }: { which: AvatarKey }) {
  return (
    <svg className="feed-avatar__img" viewBox="0 0 40 40" aria-hidden="true">
      {AVATARS[which]}
    </svg>
  );
}

/* ---------- post illustrations (viewBox 0 0 100 100, square) ---------- */

const ART: Record<PostArtKey, ReactNode> = {
  sunset: (
    <>
      <rect width="100" height="100" fill="#f7b267" />
      <rect y="0" width="100" height="22" fill="#e07a8b" />
      <rect y="22" width="100" height="18" fill="#f08f7f" />
      <circle cx="50" cy="62" r="17" fill="#ffe08a" stroke={INK} strokeWidth="1.2" />
      <path d="M0 68 C 18 56, 32 66, 50 64 C 68 62, 82 54, 100 62 V100 H0 Z" fill="#8a5a9e" stroke={INK} strokeWidth="1.2" />
      <path d="M0 82 C 22 72, 44 84, 64 78 C 80 74, 90 76, 100 79 V100 H0 Z" fill="#5d3f78" stroke={INK} strokeWidth="1.2" />
      <path d="M16 30 q4 -3 8 0 q4 -3 8 0 M 66 24 q3 -2 6 0 q3 -2 6 0" fill="none" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
    </>
  ),
  pizza: (
    <>
      <rect width="100" height="100" fill="#f2b155" />
      <path d="M0 70 L 100 62 L 100 100 L 0 100 Z" fill="#c98543" />
      <circle cx="50" cy="56" r="34" fill="#f7efe3" stroke={INK} strokeWidth="1.2" />
      <path d="M26 40 C 40 32, 62 32, 76 40 L 52 82 Z" fill="#f6c453" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M26 40 C 40 32, 62 32, 76 40 L 74 45 C 60 38, 42 38, 28 45 Z" fill="#d98b3a" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="44" cy="50" r="4.5" fill="#c8553d" stroke={INK} strokeWidth="1" />
      <circle cx="58" cy="52" r="4" fill="#c8553d" stroke={INK} strokeWidth="1" />
      <circle cx="51" cy="65" r="3.5" fill="#c8553d" stroke={INK} strokeWidth="1" />
      <path d="M38 58 l3 2 M 62 44 l2 3 M 54 72 l2 -2" stroke="#5f9e5a" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  cat: (
    <>
      <rect width="100" height="100" fill="#34436b" />
      <path d="M14 10 L 86 8 L 88 70 L 12 72 Z" fill="#4a5f8f" stroke={INK} strokeWidth="1.4" />
      <path d="M50 9 L 50 71 M 13 40 L 87 39" stroke={INK} strokeWidth="1.4" />
      <circle cx="70" cy="24" r="7" fill="#f3e9b5" />
      <path d="M0 72 L 100 70 L 100 100 L 0 100 Z" fill="#6b5a4e" stroke={INK} strokeWidth="1.2" />
      <path d="M30 74 C 28 58, 34 48, 44 46 C 54 44, 62 52, 62 64 C 62 70, 60 74, 58 74 Z" fill="#1f2130" />
      <circle cx="47" cy="40" r="11" fill="#1f2130" />
      <path d="M38 34 L 38 23 L 45 30 Z M 56 34 L 56 23 L 49 30 Z" fill="#1f2130" />
      <path d="M60 72 C 72 72, 76 62, 70 56" fill="none" stroke="#1f2130" strokeWidth="4" strokeLinecap="round" />
      <circle cx="43" cy="40" r="1.8" fill="#ffd45c" />
      <circle cx="51" cy="40" r="1.8" fill="#ffd45c" />
    </>
  ),
  soccer: (
    <>
      <rect width="100" height="100" fill="#5f9e5a" />
      <path d="M0 0 L 30 0 L 0 30 Z M 0 50 L 50 0 L 70 0 L 0 70 Z M 0 90 L 90 0 L 100 0 L 100 10 L 10 100 L 0 100 Z M 50 100 L 100 50 L 100 70 L 70 100 Z" fill="#6aab63" />
      <path d="M-5 78 C 30 66, 70 66, 105 78" fill="none" stroke="#f4f4ee" strokeWidth="2" opacity="0.8" />
      <ellipse cx="54" cy="72" rx="18" ry="4" fill="#2f5a2c" opacity="0.6" />
      <circle cx="50" cy="52" r="18" fill="#fbfbf6" stroke={INK} strokeWidth="1.5" />
      <path d="M50 44 L 57 49 L 54.5 57 L 45.5 57 L 43 49 Z" fill={INK} />
      <path d="M50 44 L 50 35 M 57 49 L 66 46 M 54.5 57 L 60 65 M 45.5 57 L 40 65 M 43 49 L 34 46" stroke={INK} strokeWidth="1.3" />
    </>
  ),
  latte: (
    <>
      <rect width="100" height="100" fill="#8a6a52" />
      <path d="M0 30 L 100 26 M 0 64 L 100 60" stroke="#7a5c46" strokeWidth="3" />
      <circle cx="50" cy="52" r="36" fill="#efe6da" stroke={INK} strokeWidth="1.2" />
      <path d="M84 46 C 96 44, 96 60, 84 58" fill="none" stroke={INK} strokeWidth="5" />
      <path d="M84 46 C 96 44, 96 60, 84 58" fill="none" stroke="#f6f1ea" strokeWidth="3" />
      <circle cx="50" cy="52" r="27" fill="#f6f1ea" stroke={INK} strokeWidth="1.2" />
      <circle cx="50" cy="52" r="22" fill="#a8744f" />
      <path d="M50 66 C 34 54, 40 40, 50 49 C 60 40, 66 54, 50 66 Z" fill="#f3e6d3" />
    </>
  ),
  waves: (
    <>
      <rect width="100" height="100" fill="#9fd3e6" />
      <circle cx="76" cy="22" r="9" fill="#ffe08a" stroke={INK} strokeWidth="1.2" />
      <path d="M0 44 L 100 42 L 100 100 L 0 100 Z" fill="#3a8fb0" stroke={INK} strokeWidth="1.2" />
      <path d="M0 56 C 12 50, 22 60, 34 54 S 56 50, 68 56 S 90 60, 100 54 V100 H0 Z" fill="#4aa3c0" />
      <path d="M0 74 C 14 68, 26 78, 40 72 S 64 66, 78 72 S 94 76, 100 72 V100 H0 Z" fill="#e8d3a5" stroke={INK} strokeWidth="1.2" />
      <path d="M0 74 C 14 68, 26 78, 40 72 S 64 66, 78 72 S 94 76, 100 72" fill="none" stroke="#fff" strokeWidth="2.5" opacity="0.85" />
      <path d="M14 30 q4 -3 8 0 q4 -3 8 0" fill="none" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
    </>
  ),
};

export function PostArt({ which }: { which: PostArtKey }) {
  return (
    <svg className="feed-post__art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {ART[which]}
    </svg>
  );
}

/* ---------- interface icons (viewBox 0 0 24 24, drawn with currentColor) ---------- */

const ICONS = {
  heart: <path d="M12 20 C 5 15, 3 11.5, 3 8.5 C 3 5.8, 5 4, 7.4 4 C 9.4 4, 11 5.2, 12 7 C 13 5.2, 14.6 4, 16.6 4 C 19 4, 21 5.8, 21 8.5 C 21 11.5, 19 15, 12 20 Z" />,
  comment: <path d="M20.5 11.5 C 20.5 16, 16.6 19.5, 12 19.5 C 10.6 19.5, 9.3 19.2, 8.2 18.7 L 3.5 20 L 4.8 16 C 4 14.7, 3.5 13.2, 3.5 11.5 C 3.5 7, 7.4 3.5, 12 3.5 C 16.6 3.5, 20.5 7, 20.5 11.5 Z" />,
  share: <path d="M21 3.5 L 10.5 13.5 M 21 3.5 L 14.5 20.5 L 10.5 13.5 L 3 9.8 Z" />,
  bookmark: <path d="M6 3.5 H 18 V 20.5 L 12 15.8 L 6 20.5 Z" />,
  more: (
    <>
      <circle cx="5.5" cy="12" r="1.3" fill="currentColor" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" />
      <circle cx="18.5" cy="12" r="1.3" fill="currentColor" />
    </>
  ),
  home: <path d="M3.5 11 L 12 3.8 L 20.5 11 V 20 H 14.5 V 14.5 H 9.5 V 20 H 3.5 Z" fill="currentColor" />,
  search: <path d="M10.5 17.5 C 14.4 17.5, 17.5 14.4, 17.5 10.5 C 17.5 6.6, 14.4 3.5, 10.5 3.5 C 6.6 3.5, 3.5 6.6, 3.5 10.5 C 3.5 14.4, 6.6 17.5, 10.5 17.5 Z M 15.5 15.5 L 20.5 20.5" />,
  create: <path d="M7 3.5 H 17 C 19 3.5, 20.5 5, 20.5 7 V 17 C 20.5 19, 19 20.5, 17 20.5 H 7 C 5 20.5, 3.5 19, 3.5 17 V 7 C 3.5 5, 5 3.5, 7 3.5 Z M 12 8 V 16 M 8 12 H 16" />,
  reels: <path d="M7 3.5 H 17 C 19 3.5, 20.5 5, 20.5 7 V 17 C 20.5 19, 19 20.5, 17 20.5 H 7 C 5 20.5, 3.5 19, 3.5 17 V 7 C 3.5 5, 5 3.5, 7 3.5 Z M 3.5 8.5 H 20.5 M 9 3.8 L 11.5 8.5 M 14.5 3.8 L 17 8.5 M 10.5 11.5 L 15 14.3 L 10.5 17 Z" />,
  bell: <path d="M6 16 C 7 14, 7 12, 7 10 C 7 7, 9 5, 12 5 C 15 5, 17 7, 17 10 C 17 12, 17 14, 18 16 Z M10 18.5 C 10.5 19.8, 13.5 19.8, 14 18.5" />,
};

export type IconName = keyof typeof ICONS;

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      className={['ui-icon', className].filter(Boolean).join(' ')}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}
