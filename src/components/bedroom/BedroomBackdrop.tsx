import './BedroomBackdrop.css';

interface BedroomBackdropProps {
  /** 'night' (scene 1) or 'day' (waking up late). Same room, different light. */
  time?: 'night' | 'day';
  /** Later that night (the ending): the phone lies dark on the nightstand; the flag leans against the wall. */
  later?: boolean;
  /** 'nightstand': centre the view a little to the right (for narrow screens, so the nightstand stays in view). */
  focus?: 'room' | 'nightstand';
}

/**
 * The bedroom behind the phone, seen from bed (first person).
 * Fills the whole browser window.
 *
 * Each <g data-part="…"> group is one piece of the room.
 * Colors come from the --room-* variables in BedroomBackdrop.css (night and day sets).
 *
 * The drawing spans x = -200…1000 (1200×600). The original room sits in the
 * middle (0…800); the bookshelf and door at the sides only show on wide
 * screens. Narrow screens crop the sides, so keep important things central.
 */
export default function BedroomBackdrop({ time = 'night', later = false, focus = 'room' }: BedroomBackdropProps) {
  const night = time === 'night';
  return (
    <svg
      className={`bedroom__backdrop bedroom__backdrop--${time}`}
      viewBox={focus === 'nightstand' ? '-40 0 1200 600' : '-200 0 1200 600'}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={
        later
          ? 'The same dark bedroom, later that night: the phone lies dark on the nightstand and the flag leans against the wall'
          : night
            ? 'A dark bedroom at night, seen from bed'
            : 'The same bedroom in morning daylight, seen from bed'
      }
    >
      <defs>
        {/* same hand-drawn wobble as the title flag */}
        <filter id="bedroom-wobble" x="-3%" y="-3%" width="106%" height="106%">
          <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="3" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <linearGradient id="bedroom-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--room-sky-top)" />
          <stop offset="1" stopColor="var(--room-sky-bottom)" />
        </linearGradient>
        <mask id="bedroom-moon">
          <circle cx="304" cy="112" r="21" fill="#fff" />
          <circle cx="314" cy="104" r="18" fill="#000" />
        </mask>
        {/* the flag's checks, muted by the dark */}
        <pattern id="bedroom-flag-checks" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="12" height="12" fill="var(--room-flag-b)" />
          <rect width="6" height="6" fill="var(--room-flag-a)" />
          <rect x="6" y="6" width="6" height="6" fill="var(--room-flag-a)" />
        </pattern>
        <radialGradient id="bedroom-vignette" cx="50%" cy="62%" r="70%">
          <stop offset="0.45" stopColor="#05060b" stopOpacity="0" />
          <stop offset="1" stopColor="#05060b" stopOpacity="0.6" />
        </radialGradient>
      </defs>

      <g filter="url(#bedroom-wobble)" stroke="var(--room-line)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <g data-part="wall-and-floor">
          <rect x="-220" y="-20" width="1240" height="640" fill="var(--room-wall)" stroke="none" />
          <path d="M-220 386 L 1020 372 L 1020 620 L -220 620 Z" fill="var(--room-floor)" />
        </g>

        <g data-part="bookshelf">
          <path d="M-176 150 L -46 146 L -42 394 L -180 398 Z" fill="var(--room-furniture)" />
          <path d="M-176 214 L -44 211 M -177 278 L -43 275 M -178 340 L -42 337" fill="none" />
          <g strokeWidth="2">
            <path d="M-166 212 L -166 174 L -154 174 L -154 212 Z" fill="var(--room-book-a)" />
            <path d="M-152 212 L -152 168 L -138 168 L -138 212 Z" fill="var(--room-book-b)" />
            <path d="M-136 212 L -130 180 L -120 182 L -126 212 Z" fill="var(--room-book-c)" />
            <path d="M-100 211 L -100 186 L -64 186 L -64 211 Z" fill="var(--room-book-b)" />
            <path d="M-170 276 L -170 240 L -156 240 L -156 276 Z" fill="var(--room-book-c)" />
            <path d="M-154 276 L -154 236 L -140 236 L -140 276 Z" fill="var(--room-book-a)" />
            <circle cx="-90" cy="258" r="17" fill="var(--room-poster)" />
            <path d="M-90 250 L -83 255 L -86 264 L -94 264 L -97 255 Z" fill="none" />
            <path d="M-172 338 L -172 306 L -110 306 L -110 338 Z" fill="var(--room-book-a)" />
            <path d="M-166 306 L -166 296 L -118 296 L -118 306 Z" fill="var(--room-book-c)" />
          </g>
        </g>

        <g data-part="door-and-jersey">
          <path d="M836 70 L 968 66 L 972 380 L 832 384 Z" fill="var(--room-furniture)" />
          <path d="M852 92 L 952 89 L 954 214 L 850 217 Z M 850 240 L 954 237 L 956 360 L 848 363 Z" fill="none" strokeWidth="2" opacity="0.6" />
          <circle cx="852" cy="230" r="5" fill="var(--room-line)" />
          {/* referee jersey on a hook, muted by the dark */}
          <path d="M902 96 C 902 88, 912 88, 912 96" fill="none" strokeWidth="2.5" />
          <path
            d="M884 104 L 930 102 L 956 122 L 946 140 L 934 132 L 936 196 L 880 198 L 882 134 L 870 142 L 860 124 Z"
            fill="var(--room-jersey)"
          />
          <path d="M898 104 C 902 114, 914 114, 918 103" fill="none" strokeWidth="2.5" />
          <path d="M884 150 L 934 148" fill="none" strokeWidth="2" opacity="0.5" />
        </g>

        <g data-part="window">
          <path d="M172 72 L 348 68 L 352 248 L 170 252 Z" fill="url(#bedroom-sky)" strokeWidth="4" />
          {night ? (
            <>
              <circle cx="304" cy="112" r="21" fill="var(--room-moon)" mask="url(#bedroom-moon)" stroke="none" />
              <g fill="var(--room-star)" stroke="none">
                <circle cx="200" cy="98" r="2" />
                <circle cx="236" cy="128" r="1.5" />
                <circle cx="214" cy="206" r="1.8" />
                <circle cx="326" cy="206" r="1.5" />
                <circle cx="284" cy="186" r="1.2" />
              </g>
            </>
          ) : (
            /* a soft morning cloud */
            <path
              d="M196 128 C 194 116, 210 110, 218 118 C 222 106, 244 106, 248 120 C 260 116, 268 128, 258 134 L 200 136 C 192 136, 190 130, 196 128 Z"
              fill="#ffffff"
              strokeWidth="2.5"
              opacity="0.95"
            />
          )}
          <path d="M261 70 L 262 250 M 171 161 L 351 157" fill="none" strokeWidth="4" />
          {/* light falling into the room: faint moonlight at night, warm sun in the morning */}
          <path
            d={night ? 'M352 248 L 560 400 L 420 410 L 170 252 Z' : 'M352 248 L 640 430 L 380 450 L 170 252 Z'}
            fill="var(--room-window-light)"
            stroke="none"
          />
        </g>

        <g data-part="curtains" fill="var(--room-curtain)">
          <path d="M128 54 L 392 51" fill="none" strokeWidth="5" />
          <path d="M136 56 C 150 140, 140 220, 150 304 L 198 298 C 186 220, 196 140, 190 56 Z" />
          <path d="M152 90 C 158 160, 154 230, 160 296 M 172 80 C 176 170, 172 230, 178 296" fill="none" strokeWidth="2" opacity="0.5" />
          <path d="M330 56 C 338 140, 328 220, 338 298 L 386 304 C 378 220, 386 140, 382 56 Z" />
          <path d="M350 82 C 354 170, 350 230, 356 296 M 368 90 C 372 160, 368 230, 372 298" fill="none" strokeWidth="2" opacity="0.5" />
        </g>

        <g data-part="poster" transform="rotate(2 551 175)">
          <path d="M502 112 L 598 108 L 602 238 L 500 242 Z" fill="var(--room-poster)" />
          <circle cx="551" cy="166" r="28" fill="none" stroke="var(--room-poster-line)" strokeWidth="2.5" />
          <path
            d="M551 156 L 561 163 L 557 175 L 545 175 L 541 163 Z M551 156 L 551 138 M561 163 L 577 157 M557 175 L 567 189 M545 175 L 535 189 M541 163 L 525 157"
            fill="none"
            stroke="var(--room-poster-line)"
            strokeWidth="2"
          />
          <path d="M520 214 L 582 212 M 530 226 L 572 225" fill="none" stroke="var(--room-poster-line)" strokeWidth="2" />
          <circle cx="551" cy="117" r="4" fill="var(--room-line)" stroke="none" />
        </g>

        <g data-part="nightstand-and-lamp">
          <path d="M628 300 L 762 296 L 760 392 L 632 396 Z" fill="var(--room-furniture)" />
          <path d="M640 340 L 750 337" fill="none" />
          <circle cx="695" cy="364" r="4" fill="var(--room-line)" />
          <path d="M694 286 L 695 300" fill="none" strokeWidth="5" />
          <path d="M668 238 L 722 236 L 734 286 L 656 288 Z" fill="var(--room-lamp)" />
        </g>

        {later && (
          <g data-part="phone-resting">
            {/* lying flat beside the lamp, screen off */}
            <path d="M636 291 L 680 289.5 L 686 296.5 L 640 298.5 Z" fill="#0b0d14" strokeWidth="2.5" />
            <path d="M646 293.4 L 668 292.6" fill="none" stroke="rgb(150 165 205 / 0.3)" strokeWidth="1.5" />
          </g>
        )}

        {later && (
          <g data-part="flag-leaning">
            {/* the assistant referee flag, leaning against the wall: pole, grip, the cloth hanging from the top */}
            <path d="M606 246 L 624 432" fill="none" stroke="#08090d" strokeWidth="5" />
            <path d="M616 350 L 622 349 L 630 424 L 623 425 Z" fill="#08090d" strokeWidth="2.5" />
            <path
              d="M607 250 C 594 256, 578 252, 562 259 C 560 278, 565 296, 559 314 C 576 309, 594 314, 612 307 Z"
              fill="url(#bedroom-flag-checks)"
              strokeWidth="2.5"
            />
          </g>
        )}

        <g data-part="bed-footboard">
          <path d="M30 424 L 770 414 L 772 456 L 28 464 Z" fill="var(--room-wood)" />
          <path d="M40 440 L 760 431" fill="none" strokeWidth="2" opacity="0.45" />
        </g>

        <g data-part="blanket">
          <path
            d="M-220 620 L -220 500 C -120 478, -20 456, 80 444 C 170 432, 210 428, 262 432 C 336 436, 384 360, 466 362 C 552 364, 604 418, 690 420 C 790 424, 900 446, 1020 472 L 1020 620 Z"
            fill="var(--room-blanket)"
          />
          {/* one muted mint stripe and a few folds */}
          <path
            d="M-220 548 C -80 520, 120 490, 300 486 C 380 488, 420 440, 478 438 C 560 436, 700 480, 1020 506"
            fill="none"
            stroke="var(--room-blanket-stripe)"
            strokeWidth="14"
          />
          <path d="M120 568 C 210 548, 290 548, 366 512 M 524 452 C 568 482, 618 512, 720 530 M 430 400 C 446 430, 452 456, 448 482" fill="none" stroke="var(--room-fold)" />
        </g>

        <g data-part="pillow">
          <path
            d="M40 478 C 54 438, 170 426, 268 446 C 314 456, 326 524, 296 566 C 214 590, 96 586, 50 560 C 28 538, 30 504, 40 478 Z"
            fill="var(--room-pillow)"
          />
          <path d="M84 470 C 120 494, 128 530, 110 556 M 236 452 C 220 480, 224 520, 250 548" fill="none" stroke="var(--room-fold)" />
        </g>
      </g>

      <rect className="bedroom__vignette" x="-200" width="1200" height="600" fill="url(#bedroom-vignette)" />
    </svg>
  );
}
