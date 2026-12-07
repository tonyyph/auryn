# Auryn — Aurora Numbers

*Merge into the light.* A 2048-style number puzzle for iOS and Android, built with Expo.

**Look: casual game UI over an aurora sky.** A royal purple-to-blue backdrop with the aurora on
top. Every object is a cartoon game piece: an ink outline (`OUTLINE`), a saturated gradient face
with a pill of shine across the top, a thick slab underneath, and display labels with a hard ink
drop. Buttons, tiles, counters, panels, ribbons, stickers and red badges all share it
(`src/components/primitives.tsx`, `NumberTile`). Colour has jobs: green is Play, gold is
achievement, violet is the daily, blue is secondary, ink is neutral. Home is a game lobby: record and streak resource bars, the wordmark with the core move drawn in real
tiles (the player's best merge, e.g. 1024 + 1024 → 2048, or 2 + 2 → 4 with "Swipe to merge two
equal tiles" for a new player), one green Play / Continue, the violet daily challenge, and
four light nav items. The merge plays once per real arrival on Home (`src/components/home/`),
with a light band across the background; its resting frame is the Reduce Motion and screenshot
layout. The game HUD shows a large score, a tilted record plate
with a "NEW BEST!" sticker, a ladder of the next tiles to reach, corner brackets around the board,
a "COMBO ×N" or "512!" callout, and a dock of Undo (its pip shows the single charge), the Aurora meter, Restart and Rules. Copy is written
in a game voice in English and Vietnamese.

**Themes.** Settings → Theme picks the look, applied at once: **Arcade** (the game look,
default), **Aurora** (the original night look: no outlines, pastel keycaps, midnight panels)
and **Sunset** (arcade on a warm coral-to-plum sky). A skin (`src/theme/skins.ts`) only
changes materials: key tones, outline, panels, board tray, sky, tile palette, logo colours and
type drops. Tokens (`keyTones`, `OUTLINE`, `STROKE`, `tileMaterial`, `type`) read the active
skin at render time, stylesheets that use them are built per skin with `themed()`, and the root
layout remounts each screen in place on a change, keeping navigation. Saved in settings
(`theme`); unknown values fall back to Arcade. Dev: `auryn://dev?theme=aurora`.

**Theme icons and launch screen.**
- **App icon.** Each theme has its own app icon (`assets/app-icons/`). Arcade is the primary icon. Aurora and Sunset are alternates declared for `expo-alternate-app-icons` in `app.json`.
- **When the icon changes.** Picking a theme in Settings also switches the icon (`src/services/appIcon.ts`). It never happens on launch, because iOS shows its own notice on every change.
- **One-time notice.** The first theme change shows a popup, once only (`onboarding.iconNoticeShown`), saying the icon will follow.
- **Launch screen.** The native splash is fixed in the binary, so it stays neutral. `src/components/LaunchSplash.tsx` starts as an exact copy of it, then shifts to the theme's sky and mark and fades into the app.
- **Dev deep link.** `?theme=` changes the theme only, not the icon.

**Daily challenge.** One board per calendar day, the same for everyone: the starting board
comes from the day's seed and the tile after move N from (day, N), so equal play gives equal
boards (`src/engine/daily.ts`). One run a day, no undo, a 🔥 streak for consecutive days. The
classic game is parked while the daily is on the board and comes back untouched.

**Share card.** A 1080 × 1350 card: Auryn and "Daily challenge #N" on top, the highest tile
large in the middle, the real final board under it (from the saved result), and "Same board.
How high can you merge?" at the foot. The daily result (end of run, or "See result" from Home,
read from the saved result so it survives a relaunch) previews it with "Challenge friends",
which captures it with `react-native-view-shot` and opens the system share sheet with the
caption; game over and 2048 share the same card. No challenge link yet: image and caption only.

Dev links for the Home states: `auryn://dev?state=fresh&screen=home&still=1` (new install),
`preset=late&state=daily&screen=home&still=1` (run in progress, daily open),
`daily=1&moves=left` then `screen=home` (daily in progress), `daily=end&moves=right` (finish the
daily through the real flow), `screen=result` (see result from Home). `still=1` pins the hero to
its resting frame for screenshots.

**Challenge links.** A shared daily result carries a link,
`https://auryn-play.vercel.app/c/<day>?s=<score>&t=<top tile>`. The page (`web/challenge`, Vercel
project `auryn-play`, one function at `api/c.js`) titles itself per link for message previews
("Beat 12,840 on Auryn Daily #4"), opens the app with `auryn://challenge?d=…&s=…&t=…`, and offers
the store once `APP_STORE_URL` is set on the Vercel project. On iOS the link itself is a
universal link (`applinks:auryn-play.vercel.app`, served from `web/challenge/public/.well-known`,
team `YC5GD8U2GQ`): with the app installed it opens `src/app/c/[day].tsx` directly; this only
works in signed device builds, not in the simulator. In the app (`src/app/challenge.tsx`)
today's challenge can be accepted at once; the score to beat shows under the board, and the
result says who won. Links to another day explain themselves and point to today. The link is
only a target: nothing in it is trusted beyond being well-formed (`src/engine/challenge.ts`).
Dev: `auryn://challenge?d=<today>&s=1200&t=128`.

**Daily reminder.** Off until the player asks for it (a "Remind me tomorrow" button on the
first daily result, or Settings). Local notifications only: up to three evenings at 7 PM are
scheduled on the device and re-planned when the result, the switch or the language changes and
when the app goes to the background (`src/presentation/reminders.ts`, `src/services/reminders.ts`).
Tapping a reminder opens today's board, or today's result once it's done.

**Review prompt and error reporting.** The store's rating prompt is requested after 2048, a new
best (from the third run) or a 3-day streak, at most once per 120 days (`src/services/review.ts`).
Expo Observe records JavaScript errors, native crashes and time-to-interactive in release builds;
a screen that throws shows a plain "Try again" screen (`src/components/CrashScreen.tsx`).

**Aurora meter.** Merges of 8+ charge it (+1 more for a multi-merge swipe), up to 20.
Full, it lights up any one tile: the tile is removed, nothing spawns, the meter empties.
The charge lives on the board, so undo takes it back, and a locked board with a full meter is
not game over (`src/engine/aurora.ts`).

**Daily missions.** Three a day, picked from the date (`src/engine/missions.ts`), counted in
any mode, shown from the Home pill, with an in-game banner when one completes.

**Game Center.** A local Expo module (`modules/game-center`, Swift) signs in at launch,
submits the classic best (`auryn.best`) and daily scores (`auryn.daily`, a recurring daily
leaderboard), and opens the leaderboards. Both leaderboards must be created in App Store
Connect. The module is absent on Android, web and Expo Go, and the buttons hide there.

## Checks

`pnpm verify` runs typecheck, lint and Jest; GitHub Actions runs the same on every push to
`master` and every pull request (`.github/workflows/ci.yml`), plus the store metadata limits.
Engine, persistence and presentation are unit-tested; screens are tested with React Native
Testing Library (`src/app/__tests__`), with Reanimated, Worklets and expo-audio mocked in
`jest.setup.js`.

## Run it

```sh
pnpm install
pnpm start          # Metro; press i / a, or scan with Expo Go 58
pnpm ios            # build and run iOS locally; requires Xcode and CocoaPods
pnpm android        # expo start --android
pnpm web            # browser build (arrow keys work there)
pnpm assets         # regenerate the theme icons, splash marks and aurora layers (tools/generate-assets.mjs)
pnpm sounds         # regenerate the sound effects (tools/generate-sounds.mjs)
```

The iOS command clears inherited `GEM_HOME` and `GEM_PATH` so CocoaPods uses the gems
for its own Ruby installation, avoiding conflicts between RVM and Homebrew Ruby.

Stack: Expo SDK 58, React Native 0.88, Expo Router 58, Reanimated 4.7 / Worklets 0.13,
Gesture Handler 3.3 (hook API), expo-audio, expo-haptics, AsyncStorage, Zustand. Versions
were resolved with `npx expo install`, and `npx expo-doctor` passes 20/20.

**Expo Go runs the game.** Everything you play with ships in Expo Go 58. Three things only work
in a development or store build and switch themselves off in Expo Go: Game Center (the local
`modules/game-center`), error reporting (`expo-observe`) and, on Android, notifications. For the
full app use a development build. For a standalone build, use `npx expo run:ios|android` (local) or `eas build`
(the bundle id is `com.auryn.numbers`).

## TestFlight

EAS project: [cuongphan2/auryn](https://expo.dev/accounts/cuongphan2/projects/auryn).
The `production` profile in `eas.json` builds a signed App Store Release IPA.
EAS manages the build number remotely and increments it for each build.
The generated `ios/` and `android/` folders are ignored; EAS regenerates them from app config.

First-time setup (requires an active Apple Developer Program membership).
Use Apple ID `ynotechcially@gmail.com` and complete password/2FA prompts directly
in your terminal:

```sh
pnpm eas:whoami       # should show cuongphan2
pnpm build:ios        # sign in to Apple when prompted; configure distribution signing
pnpm submit:ios       # create/select the App Store Connect app and configure upload credentials
```

Alternatively, run `pnpm release:ios` for checks, signing, building, and upload in
one command, including the first-time interactive setup.

Use `com.auryn.numbers` for the App Store Connect bundle ID. After the first submission,
set `submit.production.ios.ascAppId` in `eas.json` to the numeric Apple ID from
App Store Connect → AURYN → App Information. This identifies the upload destination.
For automated uploads, use `pnpm eas:credentials` → production → App Store Connect
to configure an API key for EAS Submit. Keep private keys and passwords out of Git.

Subsequent releases:

```sh
pnpm release:ios      # checks, builds, and automatically uploads that same build
pnpm eas:builds       # view recent iOS builds
```

After Apple finishes processing the upload, add the build to a tester group in
App Store Connect → TestFlight. External testing requires Apple's beta review;
enable a public link on the external group if you want to share an install link.
Uploading to TestFlight does not release the app publicly on the App Store.

## Checks

```sh
pnpm verify         # tsc --noEmit + expo lint + jest (129 tests)
```

| Suite | Covers |
| --- | --- |
| `src/engine/__tests__` | the four required left-merge examples, all four directions, one merge per tile per move, score, invalid moves (no spawn / score / move / undo cost), spawn only into empty cells and ≈10% fours, full-but-mergeable ≠ game over, win once then keep going, undo restores exactly, deterministic seeded RNG, statistics never double count |
| `src/presentation/__tests__` | motion/resolved frames (no ghosts, survivors on top), input buffer policy (max one buffered swipe, interrupt drops it, stale completions ignored) |
| `src/persistence/__tests__` | latest-write-wins serialised writer, versioned envelope, corrupt/missing data fallbacks, restoring a won game |
| `src/state/__tests__` | store integration: game over → undo → game over counts once, restored celebrated game does not re-celebrate, settings persist |
| `src/theme/__tests__` | WCAG contrast for every tile, text colour and keycap tone, board fits SE → Pro Max → iPad without scrolling, Manrope and Rowdies cover Vietnamese, Manrope has `tnum`, every tile value fits its tile |
| `src/components/game/__tests__` | swipe threshold / dominant axis / flick, tile ladder steps |

## Architecture

```
src/engine/        Pure TypeScript rules: board.ts (slide/merge/spawn), session.ts (undo, stats, milestone flags). No React.
src/presentation/  frames.ts (what the board draws per phase), turnController.ts (input policy while animating)
src/persistence/   schema.ts (versioned, validated), writer.ts (serialised + debounced), storage.ts
src/state/         appStore.ts (Zustand: engine + persistence wiring), environment.ts (system Reduce Motion, app active), screenReader.ts
src/feedback/      sound + haptics (one cue per move, never per merge)
src/i18n/          en.ts (source + type), vi.ts
src/theme/         colors, tiles (material per value), typography, layout (spacing, radii, responsive board), motion tokens
src/components/    AuroraBackground, NumberTile, game/{GameBoard, AnimatedTile, ScoreHeader, Hud, GameControls}, Overlay, dialogs, primitives (Key, Sticker)
src/app/           Expo Router screens: index (Home), game, stats, settings, dev + preview (dev only)
tools/             generate-assets.mjs, generate-sounds.mjs
```

**A turn.** A swipe commits to the store immediately (rules state is never behind). The board
then shows a *motion frame*: every tile slides (120 ms, hard ease-out) to its destination still
showing its old value, and consumed tiles slide underneath their survivors. Everything the turn
resolves into is scheduled with that frame on the UI thread, delayed to the *resolve moment*
(`duration.resolve`, 80 ms, when the slide has covered ≈98% of its distance): the survivor swaps
to its doubled value with a 1 → 1.06 → 1 pulse and a halo, consumed tiles vanish, the spawned
tile fades and scales in from 0.88, and the score, "+N" and combo callout land. Because none of
this waits on React, it stays in sync on a busy JS thread. The *resolved frame* that follows
(a Reanimated completion callback) is visually identical; it only drops the consumed tiles and
second faces. Tiles are keyed by stable engine ids, so nothing remounts between frames.

**Input while animating.** At most one direction is buffered, and a newer swipe replaces it. It
commits when the slide ends, against the latest state. Undo, restart, leaving the screen and
backgrounding the app all interrupt: the buffer is dropped and the board snaps to the committed
state.

**Statistics definitions.** These are in `src/engine/session.ts`:
- *Best score* is never lowered by undo.
- *Games completed* counts games that ended with no moves, or were replaced by a new game after
  at least one move. Each game counts once.
- *Games reaching 2048* counts each game once.
- *Highest tile* is never lowered by undo.
- *Valid moves*: an undo takes its move back off.

The flags that prevent double counting (`celebrated`, `winCounted`, `finishCounted`) live
outside the undo snapshot on purpose.

**Persistence.** The app autosaves after every committed change: the session (tile ids, score,
moves, undo snapshot, flags), stats, settings and onboarding. Each key has its own writer that
only ever writes the newest snapshot, with one write in flight. Saves don't depend on the
background event, which only flushes the queue early. Bad data falls back safely: a session is
all-or-nothing, and stats and settings recover field by field.

**Reduce Motion.** The app follows the OS setting, and the in-app toggle can only add to it: when
the system asks for reduced motion, the toggle shows on and is locked. With it on, the aurora and
the Home tiles are still, slides take 70 ms, merges use the halo only (no scale), and screens fade.

## Dev links (development builds only)

`src/app/dev.tsx` and `src/app/preview.tsx` redirect home when `__DEV__` is false.

```sh
xcrun simctl openurl booted "exp://127.0.0.1:8081/--/dev?preset=nearWin&moves=left"   # 2048 → celebration
xcrun simctl openurl booted "exp://127.0.0.1:8081/--/dev?preset=nearOver&moves=left&seed=1"  # game over
xcrun simctl openurl booted "exp://127.0.0.1:8081/--/dev?preset=combo&moves=left"           # COMBO ×3 callout
xcrun simctl openurl booted "exp://127.0.0.1:8081/--/dev?preset=late&lang=vi&pad=1"
xcrun simctl openurl booted "exp://127.0.0.1:8081/--/dev?screen=preview"               # all tiles + button states
```

Params: `preset` (sparse, mid, late, combo, nearWin, nearOver, full, new), `screen`
(game, help, stats, settings, preview), `lang` (en, vi), `pad` and `rm` (0/1), `moves`
(comma list), `burst=1` (40 ms between moves), `undo=1` (undo mid-slide), `reset=stats`.

Store captures use `preset=store-<name>` (hero, mechanic, combo, comboLead, nearWin, nearWinLead,
late, nearOver, nearOverLead, final): real games played by the engine in
`~/auryn-store-previews/scripts/simulate.ts`, saved in `src/dev/storeSessions.json` together with the
spawner state, so swipes after loading spawn exactly what was planned. `sfxlog=1` prints each sound
with a timestamp (`[auryn-sfx]`) and mutes LogBox for clean recordings. Every dev link now resets the
navigation stack first; a cold launch's resumed game no longer stays mounted underneath.

## Assets and licences

- **Fonts:** Rowdies (display, buttons, score, tile numerals) and Manrope (running text), both SIL
  Open Font License 1.1, via `@expo-google-fonts/rowdies` and `@expo-google-fonts/manrope`.
  Both cover Vietnamese (checked in `src/theme/__tests__`).
- **Icon, splash, aurora layers, grain:** original geometry rendered by `tools/generate-assets.mjs`
  (`pnpm assets`), with the blur baked in so the app only animates transforms.
- **Sounds:** synthesised from sine partials by `tools/generate-sounds.mjs` (`pnpm sounds`).
  There are no samples and no third-party audio.
- **Icons:** solid game-UI glyphs from Kenney's "Game Icons" pack (CC0, licence in
  `assets/icons/LICENSE-kenney.txt`), tinted in `src/components/Icon.tsx`. The restart glyph is
  drawn there in the same style. No icon font, no emoji.

## Known limits

- Real touch swipes have not been tested on the simulator, because I didn't drive it with mouse
  input. Turns were driven through the same store and board code via dev links. The swipe maths
  is unit tested. Thresholds (24 pt drag, or a ≥ 450 pt/s flick of 10 pt) should be tuned on a
  real phone.
- 60 fps has not been measured. Tile motion runs on the UI thread, and the background is static
  images moved by transforms, but no profiling was done on a mid-range Android device.
- Android has not been run. All styles used (`boxShadow`, per-side border colours, gradients) are
  supported by RN 0.88 on Android, but nothing was checked visually there.
- VoiceOver flow (board description, the four custom move actions, announcements) is implemented
  but was not walked through with VoiceOver on.
