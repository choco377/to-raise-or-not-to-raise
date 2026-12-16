# To Raise or Not to Raise?

An interactive personal narrative about being a soccer assistant referee, built for Honors 345.
So far: the title screen, scene 1 (the night before), and the morning after: waking up late (a dead end) or arriving at the soccer field.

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
| "The next morning…" card (routes by the bedtime choice) | `src/screens/NextMorningScreen.tsx` + `.css` |
| Waking up late (dead end, Try again) | `src/screens/WokeLateScreen.tsx` + `.css` |
| The soccer field (explore 3 objects) | `src/screens/FieldScreen.tsx` + `.css` |
| Offside tutorial and practice | `src/screens/OffsideTutorialScreen.tsx`, `OffsidePracticeScreen.tsx` + `OffsideScreens.css` |
| Offside wording / stored plays (positions at the pass) | `src/story/scenes/offside.ts`, `offside.throughBall.ts` (guided steps), `offside.plays.ts` (practice) |
| The shared field (`TacticsBoard`), frames, playback (incl. the guided slow-downs), label placement | `src/components/tactics/` |
| The first match decision (sideline view, decision window, outcome) | `src/screens/MatchScreen.tsx` + `.css` |
| Match incident: wording, timeline, player paths, decision window setting | `src/story/scenes/match1.ts` |
| Match world (positions, offside at the pass), camera, perspective drawing | `src/components/match/` |
| After the call: the confrontation, your response, the aftermath | `src/screens/ConfrontationScreen.tsx` + `.css` |
| Confrontation wording, cast, paths, gestures, dialogue timing | `src/story/scenes/confrontation.ts` |
| Stick figures with faces, numbers, coaches, gestures | `src/components/match/MatchView.tsx` (`Look`) |
| Sound (generated in the browser: whistle, footsteps, crowd, voices, heartbeat) and the mute button | `src/audio/sound.ts`, `src/components/SoundToggle.tsx` |
| Background ambience (bedroom at night / in the morning, the field before the match) and which screen gets which | `src/audio/ambience.ts`, `src/audio/screenAmbience.ts` |
| The game clock: everything pauses while the tab is hidden | `src/utils/gameClock.ts` |
| The memory of the first call, and its aftermath | `src/screens/MemoryScreen.tsx` + `.css`; wording, timing, staging in `src/story/scenes/memory.ts` |
| The 88th-minute time skip (score) | `src/screens/Minute88Screen.tsx` + `.css` |
| The second decision: wording, play, timing, cutscenes | `src/screens/Match2Screen.tsx`, `src/story/scenes/match2.ts` |
| The second confrontation (four outcomes, your response) | `src/screens/Confrontation2Screen.tsx`; wording, cast, timing in `src/story/scenes/confrontation2.ts` |
| Full time: clock, final whistle, handshakes, score, empty field, flag, fade | `src/screens/FulltimeScreen.tsx` + `.css`; timing and staging in `src/story/scenes/fulltime.ts` |
| The ending's wording (personal passages, reflection, memoir) and timing | `src/story/scenes/ending.ts` |
| Later that night (bedroom, the two memories) | `src/screens/LaterScreen.tsx` + `.css`; the room's phone and flag in `BedroomBackdrop` (`later`) |
| The personal narrative, reflection, final question | `src/screens/NarrativeScreen.tsx` + `.css`; drawings in `src/components/ending/` |
| "The End", Play Again and What I Left Out | `src/screens/EndingScreen.tsx` + `.css` |
| The "What I Left Out" page: **all of its writing is in `reflection.md`** (Markdown) | `reflection.md`; page: `src/screens/LeftOutScreen.tsx` + `.css` |
| Morning wording / timings | `src/story/scenes/morning.ts`, `morning.timing.ts` |
| Field drawing (field, goals, stick-figure players) | `src/components/field/FieldBackdrop.tsx` |
| After turning around (one drawing: looking out, then down at the grass) | `src/components/field/OutsideViews.tsx` |
| The arrival camera move (pan sideways, then down, with blur and movement lines) | `src/components/field/fieldCamera.ts` |
| Objects on the grass (clipboard, ball) and the panels | `src/components/field/fieldArt.tsx`, `FieldPanel.tsx` (the flag is `RefereeFlag` with `pose="lying"`) |
| Phone frame / lock screen | `src/components/bedroom/PhoneFrame.tsx`, `LockScreen.tsx` |
| Shared full-screen scene styles | `src/styles/scene.css` |
| Bedroom drawing, night or day (each room piece is its own group) | `src/components/bedroom/BedroomBackdrop.tsx` + `.css` (colours) |
| Phone (status bar, app bars, reminder) | `src/components/bedroom/Phone.tsx` + `.css` |
| Scrolling feed (flick-and-glide animation) | `src/components/bedroom/Feed.tsx` |
| Feed illustrations, profile pictures, icons | `src/components/bedroom/feedArt.tsx` |
| Title flag illustration | `src/components/RefereeFlag.tsx` |
| Shared styles: colors, fonts, paper, buttons, focus, fades, reduced motion | `src/styles/global.css` |
| Clock time helpers (e.g. 11:59 PM → 12:00 AM) | `src/utils/clock.ts` |
| Fonts and paper texture | `src/assets/` |

## How the story works so far

1. **Begin** starts a new game: choices are cleared and scene 1 opens. **Skip to End**, under
   it, goes straight to the "What I Left Out" page; its "Back to the game" link then returns to
   the title screen.
2. **Scene 1 (the night before)** fills the whole window. It opens with a short cutscene:
   fade in from black, the phone's feed scrolls on its own, the soccer reminder slides
   down over it, the feed glides to a stop, and after a moment to read, the two choices
   fade in at the bottom. The choice is saved as `game.nightBefore`:
   - `'sleep'` – will lead to arriving at the soccer field
   - `'scroll'` – will lead to waking up late. Choosing it plays a short timelapse with no
     further clicks: the feed speeds up, the phone clock races from 10:30 PM past midnight
     to 3:07 AM, the room fades into darkness while the phone stays lit, "This action will
     have consequences…" fades in, and the scene fades to black.
3. **"The next morning…"** then leads to the branch:
   - **Kept scrolling → waking up late.** The same bedroom in daylight, a sleepy blur,
     the lock screen (9:30 AM: a text from an unknown number, 2 missed calls from the
     referee crew, three missed alarms), then
     "Just one more video, you said." and **Try again**, which restarts the night
     (not the title) with the bedtime choice cleared. This branch never reaches the field.
   - **Went to sleep → the soccer field.** A short establishing shot: looking across the
     field at stick-figure players warming up, then an unhurried stylised move (about 2.35 s):
     a sideways pan toward the grass outside the touchline, flowing into a downward pan
     onto the objects. Directional motion blur smears the scenery itself into soft streaks
     along the direction of travel, building with speed and gone once the view settles
     (reduced motion: a short crossfade). Then "Take a look around." The clipboard (the match
     sheet, up close), the ball and the assistant referee flag lie on the grass; each can
     be clicked, tapped or reached with Tab. The flag's panel has **What is offside?**
     and **Skip** (straight to the match).
4. **What is offside?** Four short guided steps on the same field as practice (blue
   attacks, red defends, red goalkeeper "GK"): who's who, "in line with or behind" the
   second-last opponent or the ball is onside, and the dashed line (parallel to the goal
   line) through whichever is closer to the goal; an offside through ball; the onside version; and what happens
   when the ball is closer to the goal than the second-last opponent (the line follows the
   ball). Each play slows into the pass, holds, speeds up, and slows into the touch.
   Replay and Next work at any moment. The three guided demonstrations are called
   **Scenario 1–3** (after a separate introduction). Then **Try it yourself**: four practice plays
   (raise the flag or keep it down, no timer, no score). The call can be made from the
   moment the ball is played; an early call is locked in and the play finishes first.
   Player labels appear only with the feedback, alongside a freeze-frame of the
   passing moment. The call is worked out from the stored positions at the pass.
   **Start Match** (always available in practice) goes to the match. Practice
   answers are not saved and don't affect the story.
5. **The match: the first decision.**
   - **Live (playable):** a first-person view from the near touchline at eye level (real
     perspective; the camera keeps in line with the second-last defender). The play develops
     between the halfway line and the penalty area; the whole field is there (goals, penalty
     areas, goalkeepers), with the penalty area and goal just outside the frame on the right
     (the camera turns at most 7° toward the goal). Red attacks, blue defends. A red through
     ball: at the pass the receiver is about 1.5 yards beyond the second-last defender. The
     buttons enable at the pass and a short decision window starts
     (`MATCH1_SETTINGS.decisionWindowMs`, 3 s); time running out keeps the flag down.
   - **The moment you decide** (timings in `MATCH1_SETTINGS.decision`): the call is locked, the
     countdown stops, a weighty selection sound plays, your button stands out while the other
     fades, the frame holds and "You raised the flag." / "You kept the flag down." appears in
     black handwriting over a lightened frame (1.3 s). It fades, a short pause, then "This
     action will have consequences…" with a low, quiet swell (2 s). That fades, then a dip to
     black (`cutFadeMs`). Time running out reads "You kept the flag down."
   - **Cutscene:** raise the flag → the receiver reaches the ball, your arm swings your flag
     up high (pole straight up, as when signalling offside), the referee whistles and play stops, 0–0. Keep it down or time out → the attacker carries on
     and scores past the goalkeeper, Red 1–0 Blue. Then the view fades to the touchline.
     Shots, cameras and paths are `GOAL_SHOT` / `STOP_SHOT` in `match1.ts`.

   The decision, whether it timed out, whether it matched the offside call (made from the
   world positions at the pass) and the score are saved in `game.match1`. Nothing on screen
   says whether the call was right.
6. **After the call.** First person, standing on the touchline. Flag up → the red team
   comes at you (the attacker turns, a teammate throws his arms up, two more arrive, the
   red coach shouts from across the pitch). Flag down or time out → the blue team (the
   defender's arm goes up, the keeper is furious, the blue coach shouts). Short speech
   bubbles near whoever is talking; faces, shirt numbers and gestures; the edges of the
   view soften and darken, the crowd gets muffled and a heartbeat comes in (all
   restrained). After a few seconds an arrow lets you look toward the other team (←/→ or
   tap), who quietly get on with it; one glances at you. Then two choices, no timer:
   **Explain your decision.** (you're cut off before you finish; they walk away) or
   **Ignore them and move on.** (they keep on, the referee steps in: "That's enough.
   Back up."). Both end the same way: everyone goes back, the noise fades, the view lowers
   to the flag in your hand, a moment of quiet, then **Try to remember what happened.**
   Saved in `game.confrontation`: the team that confronted you, whether you looked at the
   other team, and your response. Sound has a mute button (remembered in this browser);
   everything is understandable without it.
7. **The memory.** The field muffles, a heartbeat comes in, the view blurs and loses colour,
   and a voice from the confrontation sounds once, far off (no speech bubbles: nothing said
   in the confrontation appears again once it's over). The flag in your hand blurs and fades
   with the present, gone before the memory appears (and back only once it has gone). Then the
   original play, from your spot on the touchline, from just before the pass: at about 60%
   speed, slowing into the moment of the pass and holding there, with faded colour, soft
   edges and a drifting focus. Thoughts appear as plain handwriting over the scene: "Wait."
   "Where was he when the ball was played?" "He was off." — then "I knew he was off." (flag
   up) or "I missed it." (flag down / time out). Back in the present, looking down at your
   flag, the view rises to the field. Flag up: one red player looks back shaking his head,
   another holds your eye; "So why am I still thinking about it?" Flag down: a blue defender
   turns as he passes — "That was a horrible call." — and walks on; "Yeah. I know." A quiet
   moment, "Back to the game.", then **88th minute** with the score (Red 0–0 Blue / Red 1–0
   Blue). About 19 s in all; timings in `MEMORY_T`. Nothing says right or wrong.
8. **The second decision (88th minute).** After the card, on its own. The teams have changed
   ends, so Blue attacks toward the same goal and your touchline view is the same. A blue
   player dribbles forward, a teammate makes a diagonal run, and the red defender tracking
   him steps up just as he accelerates past; the through ball is played at almost exactly
   that moment (at the pass the receiver is 15 cm beyond the defender — the game never says
   which way it was). If your first call was wrong, "You made the wrong call last time."
   appears near the bottom shortly before the pass. The heartbeat and the crowd build as the
   attack develops. A 4.5 s window (`MATCH2_SETTINGS`), then the same confirmation and
   consequences sequence. Flag up: the flag, the whistle; the blue attacker stops and turns
   to you; the red defender, relieved. Flag down / time out: the attacker carries on, the red
   keeper dives, Blue scores and celebrates, a red defender turns to you. The score follows
   both calls (Red–Blue: 0–0, 0–1, 1–0 or 1–1). Saved in `game.match2` (decision, timed out,
   correct, response time, score). Then straight on to the second confrontation.
9. **The second confrontation.** The same two players come back, known by their numbers (red #9
   and blue #4; both also appear in the first confrontation and the memory). Four versions, from both calls: **A** (up, up — 0–0): blue #4, "He was on!" /
   "You've got to be kidding me!"; red #9 walks past, "Good call, ref.", with a small nod, and
   the view follows him briefly. **B** (up, down — 0–1): red #9, "You called ours!" / "How is
   that any different?" / "Are you serious?"; another red player gestures at the referee; Blue
   celebrates. **C** (down, up — 1–0): blue #4, "You let theirs go!" / "And now you're calling
   ours?" / "Unbelievable."; red #9 walks past, "Good call."; Red sets up the free kick.
   **D** (down, down — 1–1): blue #4 celebrating, "Good call, ref!" with a thumbs-up, then off
   to his teammates; red #9, "He was off!" / "Where's your flag?". The crowd lowers and a
   thought appears: "Wasn't he just yelling at me?" (A, D) or "Now they're going to think I'm
   doing it on purpose." (B, C). Then "Try to explain yourself." / "Let it go." (no timer).
   Explain: "From where I was standing—", cut off by "Whatever, man.", and he walks away. Let
   it go: nothing said; they walk away, one looks back shaking his head. If you explained the
   first time too, a second thought: "Why do I keep trying?" (explain) or "I had an
   explanation this time, too." (let it go). No consequences message. Saved in
   `game.confrontation2` (outcome, response). The screen is the first confrontation's
   (`ConfrontationView` with a `ConfrontVariant`); wording, cast and timing in
   `src/story/scenes/confrontation2.ts` (`CONFRONT2_T`).
10. **Full time.** The clock runs on from 88:50 into stoppage time while play peters out in
   midfield; the final whistle (short, short, long); players stop, shake hands and walk to
   their benches, where the coaches gather them. The full-time score appears on the same
   scoreboard ("Full time", Red x–y Blue; a draw is just a draw). The field empties and the
   crowd thins to a quiet ambience; you're alone on the touchline, the view lowers to the flag
   in your hand, holds about 3 s and slowly fades to black. Timing and staging in
   `src/story/scenes/fulltime.ts` (`FULLTIME_T`), screen `src/screens/FulltimeScreen.tsx`.
11. **Later that night.** About 2 s of black (the last of the crowd fading out), "Later that
   night.", then the same bedroom from the opening: the phone lies dark on the nightstand, the
   flag leans against the wall, the same night sounds as before the match, a little quieter. On
   narrow screens the view is centred a little further right so the nightstand stays in view.
   "What do you remember more clearly?" — **The position of the players.** (two blurred
   fragments of the second play: the passer on the ball, then the runner and the defender side
   by side; gone before the pass, so the call stays unresolved) or **What they said to you.**
   (two or three lines this playthrough actually heard, faint against the darkened room, with
   muffled voices; chosen in `rememberedLines()`). Both return to the room; then the room fades
   into the title screen's paper. `src/screens/LaterScreen.tsx`.
12. **In my own words.** On paper, with the title flag: "I referee soccer games almost every
   weekend.", then five passages, each with a small drawing (the flag going up with players in
   the distance; the same player from the first confrontation, frustrated and then giving a
   thumbs-up; me alone on the touchline as the players walk away; an unfinished "…" bubble
   fading; then nothing but the words and the flag). Click / tap / → to go on, the arrow at the
   bottom left (or ←) to go back; nothing has to finish first. Then "Have you ever been judged
   by a single moment?" — Yes. / I'm not sure. — a follow-up, a few seconds to think, and the
   final question, which stays until you go on. `src/screens/NarrativeScreen.tsx`, drawings in
   `src/components/ending/EndingArt.tsx`.
13. **The end.** The title flag, "The End" appearing word by word,
   then two small buttons: **Play Again** (clears every choice and returns to the title screen)
   and **What I Left Out**. `src/screens/EndingScreen.tsx`. The choices in the ending are saved
   in `game.epilogue`.
14. **What I Left Out.** A separate page styled as a plain written document (dark grey with white headings, a system
   sans-serif, left-aligned, about half the window wide up to 780 px; full width on phones),
   none of the game's look. It scrolls like an ordinary web page (the game's screens stay fixed
   to the window), with a "Back to the game" link to the finished ending screen; no choices are lost. Everything written on it comes from **`reflection.md`** (see below).
   Direct link: `…/#what-i-left-out`. `src/screens/LeftOutScreen.tsx`.

### Editing "What I Left Out" (`reflection.md`)

All the writing on the final page is in [`reflection.md`](reflection.md), in Markdown. Edit it
on GitHub (open the file, then the pencil icon), commit to `main`, and the site rebuilds and
publishes itself in about a minute (Actions → "Deploy to GitHub Pages"). No other file needs
to change. Supported: `#`/`##`/`###` headings, paragraphs (a blank line between them),
`**bold**`, `*italic*`, `> quotes`, `[links](https://…)` (other sites open in a new tab),
`- bulleted` and `1. numbered` lists, and `---` dividers. Raw HTML is shown as plain text. To check it, open
`https://choco377.github.io/to-raise-or-not-to-raise/#what-i-left-out`.

   **All the ending's wording — including the personal passages — is in
   `src/story/scenes/ending.ts`** (with its timings in `ENDING_T`), so the writing can be
   revised without touching the screens.

   Both decisions run on the same screen (`src/screens/IncidentScreen.tsx`); each incident is
   described in `src/story/scenes/match1.ts` (`MATCH1`) and `match2.ts` (`MATCH2`).

All pacing is in `src/story/scenes/nightBefore.timing.ts` and `morning.timing.ts`; all wording is in `src/story/scenes/`. "Back to title" is always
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

## Admin panel (development only)

The admin panel is a scene-testing tool for local development. It **never appears on the
published site** (it isn't even included in the production build): visitors go straight to
the title screen.

When you run the game locally with `npm run dev`, there's a small **Admin** button in the
**top-right corner of every scene** (also **Shift + D**). It opens any scene or branch
directly, with the earlier choices it needs filled in, and can restart the current scene,
pause/resume, change the playback speed (0.25×–2×) and reset the game. It also shows the
current scene, the score and the decisions so far. It's purely local: no backend, nothing saved.

- **To hide it locally too:** set `ADMIN_IN_DEVELOPMENT = false` in `src/debug/config.ts`.
- **To test a production build with it:** `VITE_ADMIN=true npm run build`, then `npm run preview`.

## Pausing in a hidden tab

The whole game pauses whenever its tab is hidden (switching tabs, minimising the window,
locking the phone) and carries on from exactly the same moment on return: cutscenes,
animations, camera moves, dialogue, thoughts, decision timers, CSS transitions and sound.
It works through one game clock (`src/utils/gameClock.ts`, installed in `src/main.tsx`) that
`setTimeout`, `setInterval`, `requestAnimationFrame`, `performance.now()` and CSS animations
all follow, so scenes need nothing special. The admin panel's pause and speed use the same
clock; returning to the tab never undoes a pause made there, and the mute setting is untouched.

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

Interface sounds (hover, click, decisions, the clipboard / ball / flag, the consequences swell)
are generated in the browser (`src/audio/uiSounds.ts`); buttons pick theirs with `data-sfx`.
They follow the mute button.

Crowd and voices in the match and confrontation: "large-crowd-medium-distance-stereo" by
eguobyte (https://freesound.org/people/eguobyte/sounds/360703/), CC0 1.0 (public domain),
via Wikimedia Commons; converted to `src/assets/audio/crowd-chatter.m4a` (mono AAC) and a
short WAV fallback. The whistle, footsteps, goal roar and heartbeat are generated in the
browser (`src/audio/sound.ts`).

Background ambience (`src/audio/ambience.ts`) is generated in the browser too: room tone,
crickets, distant cars and wind at night; birds and a distant road in the morning; wind,
balls being kicked and someone jogging past on the field. The field's distant chatter and
nearby conversations use the same CC0 crowd recording. The phone's notification chime is
generated in `src/audio/uiSounds.ts`. There is no music.
