/**
 * The dark bedroom behind the phone, seen from bed (first person).
 *
 * Each <g data-part="…"> group is one piece of the room, so any piece can be
 * replaced with your own drawing later: export it as SVG and paste it in,
 * or swap the group for <image href={importedUrl} ... /> using an image
 * imported from src/assets/.
 *
 * Colors come from the --night-* variables in NightBeforeScreen.css.
 * The drawing is 800×600 and is cropped at the sides on narrow screens,
 * so keep important things near the middle.
 */
export default function BedroomBackdrop() {
  return (
    <svg
      className="bedroom__backdrop"
      viewBox="0 0 800 600"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="A dark bedroom at night, seen from bed"
    >
      <defs>
        {/* same hand-drawn wobble as the title flag */}
        <filter id="bedroom-wobble" x="-2%" y="-2%" width="104%" height="104%">
          <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="3" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <linearGradient id="bedroom-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--night-sky-top)" />
          <stop offset="1" stopColor="var(--night-sky-bottom)" />
        </linearGradient>
        <mask id="bedroom-moon">
          <circle cx="304" cy="112" r="21" fill="#fff" />
          <circle cx="314" cy="104" r="18" fill="#000" />
        </mask>
        <radialGradient id="bedroom-vignette" cx="50%" cy="62%" r="70%">
          <stop offset="0.45" stopColor="#05060b" stopOpacity="0" />
          <stop offset="1" stopColor="#05060b" stopOpacity="0.6" />
        </radialGradient>
      </defs>

      <g filter="url(#bedroom-wobble)" stroke="var(--night-line)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <g data-part="wall-and-floor">
          <rect x="-20" y="-20" width="840" height="640" fill="var(--night-wall)" stroke="none" />
          <path d="M-20 384 L 820 374 L 820 620 L -20 620 Z" fill="var(--night-floor)" />
        </g>

        <g data-part="window">
          <path d="M172 72 L 348 68 L 352 248 L 170 252 Z" fill="url(#bedroom-sky)" strokeWidth="4" />
          <circle cx="304" cy="112" r="21" fill="var(--night-moon)" mask="url(#bedroom-moon)" stroke="none" />
          <g fill="var(--night-star)" stroke="none">
            <circle cx="200" cy="98" r="2" />
            <circle cx="236" cy="128" r="1.5" />
            <circle cx="214" cy="206" r="1.8" />
            <circle cx="326" cy="206" r="1.5" />
            <circle cx="284" cy="186" r="1.2" />
          </g>
          <path d="M261 70 L 262 250 M 171 161 L 351 157" fill="none" strokeWidth="4" />
          {/* faint moonlight falling into the room */}
          <path d="M352 248 L 560 400 L 420 410 L 170 252 Z" fill="var(--night-moonlight)" stroke="none" />
        </g>

        <g data-part="curtains" fill="var(--night-curtain)">
          <path d="M128 54 L 392 51" fill="none" strokeWidth="5" />
          <path d="M136 56 C 150 140, 140 220, 150 304 L 198 298 C 186 220, 196 140, 190 56 Z" />
          <path d="M152 90 C 158 160, 154 230, 160 296 M 172 80 C 176 170, 172 230, 178 296" fill="none" strokeWidth="2" opacity="0.5" />
          <path d="M330 56 C 338 140, 328 220, 338 298 L 386 304 C 378 220, 386 140, 382 56 Z" />
          <path d="M350 82 C 354 170, 350 230, 356 296 M 368 90 C 372 160, 368 230, 372 298" fill="none" strokeWidth="2" opacity="0.5" />
        </g>

        <g data-part="poster" transform="rotate(2 551 175)">
          <path d="M502 112 L 598 108 L 602 238 L 500 242 Z" fill="var(--night-poster)" />
          <circle cx="551" cy="166" r="28" fill="none" stroke="var(--night-poster-line)" strokeWidth="2.5" />
          <path
            d="M551 156 L 561 163 L 557 175 L 545 175 L 541 163 Z M551 156 L 551 138 M561 163 L 577 157 M557 175 L 567 189 M545 175 L 535 189 M541 163 L 525 157"
            fill="none"
            stroke="var(--night-poster-line)"
            strokeWidth="2"
          />
          <path d="M520 214 L 582 212 M 530 226 L 572 225" fill="none" stroke="var(--night-poster-line)" strokeWidth="2" />
          <circle cx="551" cy="117" r="4" fill="var(--night-line)" stroke="none" />
        </g>

        <g data-part="nightstand-and-lamp">
          <path d="M628 300 L 762 296 L 760 392 L 632 396 Z" fill="var(--night-furniture)" />
          <path d="M640 340 L 750 337" fill="none" />
          <circle cx="695" cy="364" r="4" fill="var(--night-line)" />
          <path d="M694 286 L 695 300" fill="none" strokeWidth="5" />
          <path d="M668 238 L 722 236 L 734 286 L 656 288 Z" fill="var(--night-lamp)" />
        </g>

        <g data-part="bed-footboard">
          <path d="M30 424 L 770 414 L 772 456 L 28 464 Z" fill="var(--night-wood)" />
          <path d="M40 440 L 760 431" fill="none" strokeWidth="2" opacity="0.45" />
        </g>

        <g data-part="blanket">
          <path
            d="M-20 620 L -20 470 C 80 440, 170 428, 262 432 C 336 436, 384 360, 466 362 C 552 364, 604 418, 690 420 C 740 422, 790 432, 820 442 L 820 620 Z"
            fill="var(--night-blanket)"
          />
          {/* one muted mint stripe and a few folds */}
          <path
            d="M-20 520 C 90 492, 200 484, 300 486 C 380 488, 420 440, 478 438 C 560 436, 640 478, 820 490"
            fill="none"
            stroke="var(--night-blanket-stripe)"
            strokeWidth="14"
          />
          <path d="M120 568 C 210 548, 290 548, 366 512 M 524 452 C 568 482, 618 512, 720 530 M 430 400 C 446 430, 452 456, 448 482" fill="none" stroke="var(--night-fold)" />
        </g>

        <g data-part="pillow">
          <path
            d="M40 478 C 54 438, 170 426, 268 446 C 314 456, 326 524, 296 566 C 214 590, 96 586, 50 560 C 28 538, 30 504, 40 478 Z"
            fill="var(--night-pillow)"
          />
          <path d="M84 470 C 120 494, 128 530, 110 556 M 236 452 C 220 480, 224 520, 250 548" fill="none" stroke="var(--night-fold)" />
        </g>
      </g>

      <rect width="800" height="600" fill="url(#bedroom-vignette)" />
    </svg>
  );
}
