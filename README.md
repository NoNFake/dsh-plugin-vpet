# dsh-plugin-vpet

**Articulated 2D cutout skeletal whale-maid companion for DeepSeek Harness with autonomous walking, self-directed activities, head-rub petting, and clothing skins (`Classic Maid` & `Full-Dark Gothic`).**

![Classic Maid and Full-Dark Gothic skins](docs/images/vpet-skins.png)

## All 16 States

### Classic Maid (`maid`)

![Classic Maid 16 states](docs/images/vpet-states.png)

### Full-Dark Gothic (`gothic`)

![Full-Dark Gothic 16 states](docs/images/vpet-gothic-states.png)

## Features

- **Live2D-style 2D cutout skeleton:** 35 aligned transparent WebP layers (`assets/rig/`, ~197 KiB raw, ~400 KiB total bundle) mounted on a hierarchical bone tree (`hips`, `backHair`, `tail`, `legL/R`, `torso`, `armL/R` → `forearmL/R`, `head`).
- **Organic motion & physics:** Tiered per-bone damping, 2nd-order damped springs for hair, tail, forearms, and gentle click bounce (`±4.5%`), dual-harmonic breathing, volume-preserving squash & stretch, grounded walking stride, and natural blinking.
- **Autonomous life:** When idle, walks around the viewport on her own (facing left/right without overwriting your saved position) and takes non-repeating breaks (`walking`, `coffee`, `reading`, `music`, `stretching`, `playing`). Toggleable in settings; double-click triggers a random activity.
- **Interactive petting:** Rub/stroke across her head with the mouse (or click her head) for the `petting` reaction with floating hearts and `Pat pat~ ♥`; click her body to `waving`.
- **Clothing skins & size setting:** Dedicated outfit switcher with swatches inside the right-click settings panel plus a `50%–200%` size control:
  - `maid` — **Classic Maid** (navy dress, white lace apron with whale emblem, sky-blue bows, gold trim)
  - `gothic` — **Full-Dark Gothic** (zero red: jet-black hair & tail, black roses, bat wings, silver cross, winged black eyeliner, black lips, corset dress with crescent crest, dark stockings & platform boots)
- **DSH states (16 total):** `idle`, `walking`, `typing`, `thinking`, `freezing`, `coffee`, `reading`, `music`, `stretching`, `playing`, `waiting`, `celebrate`, `error`, `sleeping`, `waving`, `petting`.

## Live Preview

Open [preview/index.html](preview/index.html) directly in a browser — no server or build step needed. It loads the real built `lib/client.js` bundle directly over `file://`.

## Installation in DSH

```text
github:NoNFake/dsh-plugin-vpet
```

Prebuilt `lib/` files are committed so Git installation works without build hooks or runtime downloads.

## Development & Verification

```sh
node tools/build.mjs
node tools/check.mjs
```
