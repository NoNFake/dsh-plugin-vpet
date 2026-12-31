# dsh-plugin-vpet

**Articulated 2D SVG skeletal whale-maid companion with autonomous walking, self-directed activities, and clothing skins (`Classic Maid` & `Gothic`).**

Replaced the old ~1.1 MB embedded WebP sprite loops with a real hierarchical 2D SVG skeleton (`src/rig.js`) animated smoothly via `requestAnimationFrame`.

## Features

- **Real 2D skeletal model:** Nested bone tree (`hips`, `torso`, `head`, `armL/R`, `handL/R`, `legL/R`, `tail`, `backHair`, `finL/R`, `ahoge`, `pupils`) with natural blinking, pointer gaze tracking, drag-dangling kicks, and zero external dependencies.
- **Autonomous life:** When idle, walks around the viewport on her own (facing left/right) and takes self-directed breaks (`walking`, `coffee`, `reading`, `music`, `stretching`, `playing`). Toggleable in settings; double-click triggers a random activity.
- **Clothing skins setting:** Dedicated outfit switcher with swatches inside the right-click settings panel:
  - `maid` — **Classic Maid** (navy dress, white lace apron with whale emblem, sky-blue bows, gold trim)
  - `gothic` — **Gothic** (obsidian/plum lolita dress, crimson corset lacing, bat-wing headdress & waist bow, ruby choker, silver crescent crest, dark stockings & buckled boots)
- **DSH states (15 total):** `idle`, `walking`, `typing`, `thinking`, `freezing`, `coffee`, `reading`, `music`, `stretching`, `playing`, `waiting`, `celebrate`, `error`, `sleeping`, `waving`.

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
