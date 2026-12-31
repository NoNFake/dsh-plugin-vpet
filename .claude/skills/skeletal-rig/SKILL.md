---
name: skeletal-rig
description: Conventions for the Live2D-style 2D cutout WebP skeletal model, pose solver, animation loop, and clothing skins in dsh-plugin-vpet. Use when editing src/rig.js, src/skins.js, assets/rig/, tools/build-rig-parts.py, or preview/index.html.
---

# Skeletal Rig

Live2D-style 2D cutout skeletal puppet (`viewBox="0 0 220 240"`) using 24 aligned transparent WebP artwork parts (`assets/rig/`, ~132 KiB total) mounted on a hierarchical bone tree with smooth exponential damping in `requestAnimationFrame`. Matches the original chibi whale-maid art style from `docs/images/vpet-states.png` without primitive geometric SVG shapes.

## Asset Layout (`assets/rig/`)

- `shared/`: `back_hair.webp`, `tail.webp` (reused across all skins).
- `maid/` & `gothic/`: `head.webp`, `torso.webp`, `arm_l.webp`, `arm_r.webp`, `leg_l.webp`, `leg_r.webp`.
- `expr/`: feathered lower-face expression patches (`happy`, `sleep`, `star`, `panic`, `blank`) overlaid on the `head` bone — shared across both skins because both heads share identical face framing.
- `props/`: `keyboard`, `coffee`, `book`, `headphones`, `orb`.
- Generated/sliced offline by `tools/build-rig-parts.py` using chroma-key `greenness = g - max(r, b)` (smooth ramp `28..95`, despill clamp `g <= max(r, b) + 10` where `greenness > 10`).

## Bone Tree & Pivot Invariants

- Nested `<g data-bone="...">` hierarchy with fixed anatomical pivots in `BONE_PIVOTS`:
  - `root` → `hips` → `backHair`, `tail`, `legL`, `legR`, `torso` → `armL`, `armR`, `head`.
- SVG `rotate(+θ)` is clockwise:
  - `armL`: positive `+` raises arm outward/up-left; negative `-` moves inward across chest.
  - `armR`: negative `-` raises arm outward/up-right; positive `+` moves inward across chest.
- Never run `querySelector` inside `requestAnimationFrame` — cache DOM refs once in `constructor`.
- `evaluatePose(state, t, ctx)` must remain pure and return finite numbers for every bone property (`x`, `y`, `r`, `sx`, `sy`) and `shadowScale` across all 15 states plus `dragging: true`.
- Keep `walking` stride alternating between `legL` and `legR` with opposite `armL`/`armR` swing.
- Respect `motion === false` and `prefers-reduced-motion: reduce` by stopping the `rAF` loop and calling `rig.snap()`.

## Adding a Clothing Skin

1. Add the skin's 6 cutout parts (`head`, `torso`, `arm_l`, `arm_r`, `leg_l`, `leg_r`) under `assets/rig/<id>/` matching `maid/head` face framing so shared `expr/*.webp` patches align automatically.
2. Register the skin keys in `RIG_ASSET_KEYS` (`src/rig.js`), `SKIN_IDS`/`SKINS` (`src/skins.js`), and `skin.<id>` labels in `en`/`ru`/`zh` (`src/i18n.js`).
3. Run `node tools/build.mjs && node tools/check.mjs` to rebuild `lib/client.js` and verify all embedded WebP parts.
