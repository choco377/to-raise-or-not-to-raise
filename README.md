# To Raise or Not to Raise?

An interactive personal narrative about being a soccer assistant referee, built for Honors 345.
Right now this is just the foundation: a title screen and a placeholder "story starts here" screen.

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
| Which screen is showing (simple screen state) | `src/App.tsx` |
| List of screen ids | `src/screens/types.ts` |
| Screen id → component map | `src/screens/index.ts` |
| Title screen | `src/screens/TitleScreen.tsx` + `TitleScreen.css` |
| Placeholder scene | `src/screens/StoryStartScreen.tsx` + `StoryStartScreen.css` |
| Flag illustration (replaceable) | `src/components/RefereeFlag.tsx` |
| Shared styles: colors, fonts, paper, buttons, focus, reduced motion | `src/styles/global.css` |
| Fonts and paper texture | `src/assets/` |

### Adding a screen later

1. Add an id to `ScreenId` in `src/screens/types.ts`.
2. Create the component in `src/screens/` (it receives `goTo(screenId)`).
3. Register it in `SCREENS` in `src/screens/index.ts`.

Give each screen's main heading `data-screen-heading tabIndex={-1}` so keyboard and
screen-reader focus moves to it after navigation.

### Replacing the flag with your own art

Put your image in `src/assets/` and follow the comment at the top of
`src/components/RefereeFlag.tsx`. Import images from `src/assets/` instead of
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
