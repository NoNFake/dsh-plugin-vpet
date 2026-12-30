# dsh-plugin-vpet

**Chibi whale-maid VTuber companion with 10 animated states.**

![Ten animated states: idle, typing, thinking, freezing, coffee, waiting, celebrate, error, sleeping, and waving](docs/images/vpet-states.png)

Inspired by [Yifffan/dsh-plugin-whale-pet](https://github.com/Yifffan/dsh-plugin-whale-pet), upgraded with frame-animated transparent WebP loops (4 frames each, 320×320, ~1.1 MB total) instead of static SVG bobbing.

## Live Preview

Open [preview/index.html](preview/index.html) directly in a browser — no server or build step needed.

Features in the offline preview:
- All 10 animated loops (`idle`, `typing`, `thinking`, `freezing`, `coffee`, `waiting`, `celebrate`, `error`, `sleeping`, `waving`).
- Draggable floating pet widget with speech bubble and size slider (`65%–160%`).
- Dark / Light / Checkerboard background toggle and auto-cycle simulation.

## States

| State | File | Suggested DSH trigger |
|---|---|---|
| `idle` | `assets/sprites/idle.webp` | `resting` |
| `typing` | `assets/sprites/typing.webp` | `working` |
| `thinking` | `assets/sprites/thinking.webp` | `working` (alternate) |
| `freezing` | `assets/sprites/freezing.webp` | long stall / disconnect |
| `coffee` | `assets/sprites/coffee.webp` | `resting` (idle break) |
| `waiting` | `assets/sprites/waiting.webp` | `waiting` (approval / input) |
| `celebrate` | `assets/sprites/celebrate.webp` | `celebrate` (`turn/end: completed`) |
| `error` | `assets/sprites/error.webp` | `error` (`turn/end: error`) |
| `sleeping` | `assets/sprites/sleeping.webp` | `sleeping` (idle timeout) |
| `waving` | `assets/sprites/waving.webp` | click / greeting |

## Animated Preview Grid

| | | | | |
| :---: | :---: | :---: | :---: | :---: |
| ![idle](assets/sprites/idle.webp) | ![typing](assets/sprites/typing.webp) | ![thinking](assets/sprites/thinking.webp) | ![freezing](assets/sprites/freezing.webp) | ![coffee](assets/sprites/coffee.webp) |
| `idle` | `typing` | `thinking` | `freezing` | `coffee` |
| ![waiting](assets/sprites/waiting.webp) | ![celebrate](assets/sprites/celebrate.webp) | ![error](assets/sprites/error.webp) | ![sleeping](assets/sprites/sleeping.webp) | ![waving](assets/sprites/waving.webp) |
| `waiting` | `celebrate` | `error` | `sleeping` | `waving` |

## Installation in DSH

> **Status:** This repository currently contains the animated sprite pack, slicer tool, and offline preview. The DSH plugin runtime (`package.json`, `cordis.patch.yml`, `lib/index.js`, `lib/client.js`, `lib/remote.js`, `lib/typert.host.js`) is **not wired up yet**, so DSH cannot install it until that step is completed.

Once the plugin bundle is added, it will install the same way as `dsh-plugin-whale-pet` in DSH's plugin installer:

```text
github:NoNFake/dsh-plugin-vpet
```

## Regenerating Sprites

Slice 2x2 `#00FF00` chroma-key sprite sheets into transparent animated WebP loops:

```sh
python3 -B tools/slice-sprites.py <manifest.json>
```

Requires Python 3 with `pillow` and `numpy`. See [.claude/skills/sprite-pipeline/SKILL.md](.claude/skills/sprite-pipeline/SKILL.md) for chroma-key and baseline invariants.
