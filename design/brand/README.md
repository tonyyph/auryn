# Auryn mark: "merge into light"

Two rounded tiles set on a diagonal. Where they meet, light comes through.

- Two tiles meeting is the **merge**.
- The light is the **Aurora meter** and **Light up**.
- The keycap build is the **tactile** feel of the game.

Every theme uses the same geometry. Only the material changes.

## The intersection: variant A

Both variants are rendered in `intersection-variants.png`.

**A (shipped).** The light is the true intersection of the two tiles: the back tile's shape, clipped to the front face.

- It is inset by half the outline, so the light never covers an ink edge.
- Its two rounded corners come from the tiles themselves (front top-right, back bottom-left). Nothing is pasted on top.
- It is the largest bright area the geometry allows (104 of 228 units), so it still reads at 60 px and shows as a lit corner at 32 px.

**B (not chosen).** A frosted overlap with a four-point sparkle.

- Fine at large sizes, but the sparkle shrinks to a dot at 32 px.
- A four-point sparkle is the generic "AI / magic" symbol, so it would make the mark less ownable.

## Geometry (`tools/brand.mjs` → `GEO`)

Units of the 400 × 400 mark box, which is also the splash image box.

| | |
| --- | --- |
| Tile | 228 × 228, corner radius 60 |
| Back tile | top right |
| Front tile | bottom left |
| Offset | 124 on both axes → 104 × 104 intersection |
| Placement | `x0 = 24`, `y0 = 12`, centred on the Arcade silhouette (tiles + 24 slab). Every theme uses the same placement, so native → themed splash never jumps |
| Light | from the top left: shine pill on top faces, slab and soft contact shadow below |
| Icon mark width | 655 px of 1024 (64%) |
| Android foreground mark width | 430 px of 1024. The diagonal stays inside the 66 dp safe circle (626 px) |

## Materials (`THEMES`)

| | Arcade (primary) | Aurora | Sunset |
| --- | --- | --- | --- |
| Outline | `#0B0F2E`, 12 | none (inner rim highlight) | `#2A0B33`, 12 |
| Slab depth | 24 | 10 | 24 |
| Back tile | `#D2B0FF → #9A5CFF`, slab `#5B2BB8` | `#D6C6FA → #9272E8`, slab `#4B3A8E` | `#FFC2E0 → #FF6FA8`, slab `#9E2A60` |
| Front tile | `#8CF7D6 → #3FD9AE`, slab `#1E9C7C` | `#B4FAE7 → #35D8AC`, slab `#1C7F69` | `#FFE680 → #FFB020`, slab `#A85A00` |
| Light core / accent | `#FFF6D6` / `#FFD25A` | `#F2FFFA` / `#91F4DA` | `#FFFBEF` / `#FFE066` |
| Background | `#3B2394 → #24307F → #141C52`, soft lift | `#0C1630 → #090F20 → #070B16`, one aurora band | `#FF8A5B → #C93F8E → #3E176E`, soft lift |
| Android background colour | image (sky) | `#090F20` | `#C93F8E` |

## Files

| Path | What |
| --- | --- |
| `assets/icon.png`, `assets/app-icons/arcade.png` | Primary icon (Arcade). 1024², RGB with no alpha, sRGB chunk |
| `assets/app-icons/{aurora,sunset}.png` | Alternate icons (`expo-alternate-app-icons` in app.json) |
| `assets/android-icon-{background,foreground,monochrome}.png` | Primary adaptive icon. Monochrome is a pure silhouette with no stacked opacity |
| `assets/app-icons/{aurora,sunset}-foreground.png` | Alternate adaptive foregrounds |
| `assets/favicon.png` | Primary icon, 64 px |
| `assets/splash-icon.png` | Native splash (theme-neutral Aurora mark on `#070B16`), 1024 px, transparent |
| `assets/splash/{theme}.png` | Whole themed mark |
| `assets/splash/{theme}-{back,front,light}.png` | Layers that `LaunchSplash` animates. Same box as above |
| `design/brand/source/*.svg` | Vector sources of all of the above |

## Launch

- **Native splash.** It is fixed in the binary (expo-splash-screen config can't change at run time). It shows the neutral mark until the app is ready.
- **`src/components/LaunchSplash.tsx`.** Its first frame is an exact copy of the native splash. It then plays once, about 650 ms over an app that is already ready:
  - **Arcade / Sunset:** the keycaps slide 6 pt into each other; the light flashes on once.
  - **Aurora:** the tiles settle in place; the light spreads softly.
  - **Reduce Motion:** a short crossfade with no movement or scale.
  - No sound, no haptics, no text.

## Verified on a Release simulator build

`recordings/`: cold launches recorded from a Release build on the iPhone 16 Pro Max simulator (iOS 18.1).

- `launch-{arcade,aurora,sunset}.mp4` and `frames-*.png`: the native splash hands over with no jump, then the themed motion plays (~600 ms).
- `launch-sunset-reduce-motion.mp4`: a short crossfade only.
- `theme-icon-notice.png`: the one-time popup.
- `ios-icon-changed-alert.png`: the system alert.
- `home-screen-*.png`: the icon after switching themes.

## Regenerate

```bash
pnpm assets                       # icons, Android layers, splash marks (+ unchanged aurora layers)
pnpm brand:sheets [captures-dir]  # previews + SVG sources in design/brand/
                                  # captures-dir: 07-theme-{arcade,aurora,sunset}.png for icons-with-ui.png
npx expo prebuild --platform ios --clean   # native picks up icons/splash (ios/ is generated, never edited)
```
