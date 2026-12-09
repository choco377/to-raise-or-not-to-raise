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
| Scene wording (edit text here) | `src/story/scenes/` |
| List of screen ids / screen props | `src/screens/types.ts` |
| Screen id → component map | `src/screens/index.ts` |
| Title screen | `src/screens/TitleScreen.tsx` + `.css` |
| Scene 1, the night before (sequence, timing, choices) | `src/screens/NightBeforeScreen.tsx` + `.css` |
| Temporary "The next morning…" stop | `src/screens/NextMorningScreen.tsx` + `.css` |
| Bedroom drawing (each room piece is its own group) | `src/components/bedroom/BedroomBackdrop.tsx` |
| Phone (real text, notification, scrolling feed) | `src/components/bedroom/Phone.tsx` + `.css` |
| Title flag illustration (replaceable) | `src/components/RefereeFlag.tsx` |
| Shared styles: colors, fonts, paper, buttons, focus, fades, reduced motion | `src/styles/global.css` |
| Fonts and paper texture | `src/assets/` |

## How the story works so far

1. **Begin** starts a new game: choices are cleared and scene 1 opens.
2. **Scene 1 (the night before):** the phone shows 10:30 PM, then the soccer reminder,
   then two choices. The choice is saved as `game.nightBefore`:
   - `'sleep'` – will lead to arriving at the soccer field
   - `'scroll'` – will lead to waking up late
3. Both currently end at a temporary **"The next morning…"** screen, which can read
   `game.nightBefore` when the morning scenes are built.

Pacing (pauses, dim and fade lengths) is the `TIMING` list at the top of
`NightBeforeScreen.tsx`. "Back to title" is always available; leaving mid-scene
cancels any pending timers.

### Adding a screen later

1. Add an id to `ScreenId` in `src/screens/types.ts`.
2. Put its wording in a new file in `src/story/scenes/`.
3. Create the component in `src/screens/`. It receives `goTo`, `game`, `updateGame` and `newGame`.
4. Register it in `SCREENS` in `src/screens/index.ts`.
5. If it has a choice, add a field for it to `GameState` in `src/story/gameState.ts`.

Give each screen's main heading `data-screen-heading tabIndex={-1}` so keyboard and
screen-reader focus moves to it after navigation.

### Replacing drawings with your own art

Put your image in `src/assets/` and follow the comment at the top of
`src/components/RefereeFlag.tsx` (title flag) or
`src/components/bedroom/BedroomBackdrop.tsx` (bedroom pieces). Import images from `src/assets/` instead of
writing `/image.png` paths, so they keep working on GitHub Pages.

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
