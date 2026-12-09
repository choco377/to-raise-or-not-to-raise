# To Raise or Not to Raise?

An interactive personal narrative about being a soccer assistant referee, built for Honors 345.
So far: the title screen and scene 1 (the night before), ending at a temporary "The next morning…" screen.

## Run it locally

You need [Node.js](https://nodejs.org/) 18 or newer.

```bash
npm install      # once
npm run dev      # start a local preview, then open the URL it prints
npm run build    # make the production site in dist/
npm run preview  # preview the production build
```

## Where things live

| What | Where |
| --- | --- |
| Which screen is showing + the player's choices | `src/App.tsx` |
| What the game remembers (choices) | `src/story/gameState.ts` |
| Scene wording (edit text here) | `src/story/scenes/nightBefore.ts` |
| Scene 1 timings (all pauses, fades, feed speed) | `src/story/scenes/nightBefore.timing.ts` |
| Phone feed content (made-up accounts, captions) | `src/story/scenes/nightBefore.feed.ts` |
| List of screen ids / screen props | `src/screens/types.ts` |
| Screen id → component map | `src/screens/index.ts` |
| Title screen | `src/screens/TitleScreen.tsx` + `.css` |
| Scene 1, the night before (full-screen layout, sequence, choices) | `src/screens/NightBeforeScreen.tsx` + `.css` |
| Temporary "The next morning…" stop | `src/screens/NextMorningScreen.tsx` + `.css` |
| Bedroom drawing (each room piece is its own group) | `src/components/bedroom/BedroomBackdrop.tsx` |
| Phone (status bar, app bars, reminder) | `src/components/bedroom/Phone.tsx` + `.css` |
| Scrolling feed (flick-and-glide animation) | `src/components/bedroom/Feed.tsx` |
| Feed illustrations, profile pictures, icons | `src/components/bedroom/feedArt.tsx` |
| Title flag illustration | `src/components/RefereeFlag.tsx` |
| Shared styles: colors, fonts, paper, buttons, focus, fades, reduced motion | `src/styles/global.css` |
| Clock time helpers (e.g. 11:59 PM → 12:00 AM) | `src/utils/clock.ts` |
| Fonts and paper texture | `src/assets/` |

## How the story works so far

1. **Begin** starts a new game: choices are cleared and scene 1 opens.
2. **Scene 1 (the night before)** fills the whole window. It opens with a short cutscene:
   fade in from black, the phone's feed scrolls on its own, the soccer reminder slides
   down over it, the feed glides to a stop, and after a moment to read, the two choices
   fade in at the bottom. The choice is saved as `game.nightBefore`:
   - `'sleep'` – will lead to arriving at the soccer field
   - `'scroll'` – will lead to waking up late. Choosing it plays a short timelapse with no
     further clicks: the feed speeds up, the phone clock races from 10:30 PM past midnight
     to 3:07 AM, the room fades into darkness while the phone stays lit, "This action will
     have consequences…" fades in, and the scene fades to black.
3. Both currently end at a temporary **"The next morning…"** screen, which can read
   `game.nightBefore` when the morning scenes are built.

All pacing is in `src/story/scenes/nightBefore.timing.ts`. "Back to title" is always
available; leaving mid-scene cancels pending timers and stops the feed animation.
With reduced motion turned on, the feed stays still and things fade instead of moving,
with the same reading time.

### Adding a screen later

1. Add an id to `ScreenId` in `src/screens/types.ts`.
2. Put its wording in a new file in `src/story/scenes/`.
3. Create the component in `src/screens/`. It receives `goTo`, `game`, `updateGame` and `newGame`.
4. Register it in `SCREENS` in `src/screens/index.ts`.
5. If it has a choice, add a field for it to `GameState` in `src/story/gameState.ts`.

Give each screen's main heading `data-screen-heading tabIndex={-1}` so keyboard and
screen-reader focus moves to it after navigation.

### Artwork

All artwork is drawn in code (inline SVG and CSS): the title flag, the bedroom, the
phone and the feed's posts. There are no image files to load, and everything stays
sharp at any screen size. Fonts and the paper texture are in `src/assets/`.

## Deployment

The site is hosted on GitHub Pages. `.github/workflows/deploy.yml` builds the site and
publishes `dist/` every time you push to the `main` branch. You can follow each run
in the repository's **Actions** tab.

`vite.config.ts` uses `base: './'`, so every file path is relative and the site works
from a repository subfolder like `https://<user>.github.io/<repo>/`.

There is no backend, database, analytics, or account system.

## Credits

Fonts: Permanent Marker (Apache 2.0) and Patrick Hand (SIL OFL 1.1), bundled locally.
License files are in `src/assets/fonts/`.
