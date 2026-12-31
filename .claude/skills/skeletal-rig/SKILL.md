---
name: skeletal-rig
description: Conventions for the articulated 2D SVG skeletal model, pose solver, animation loop, and clothing skins in dsh-plugin-vpet. Use when editing src/rig.js, src/skins.js, or preview/index.html.
---

# Skeletal Rig

Zero-dependency hierarchical 2D SVG character rig (`viewBox="0 0 220 240"`) driven by a pure pose solver and exponential damping in `requestAnimationFrame`. Replaces the removed WebP sprite sheet pipeline (`assets/sprites/`, `tools/slice-sprites.py`).

## Bone Tree & Pivot Invariants

- Nested `<g data-bone="...">` hierarchy with fixed anatomical pivots in `BONE_PIVOTS`:
  - `root` → `hips` → `backHair`, `tail`, `legL`, `legR`, `torso` → `armL` → `handL`, `armR` → `handR`, `head` → `finL`, `finR`, `ahoge`, plus `pupils` for cursor gaze tracking.
- Always apply `transform` around each bone's pivot via `PetRig.applyPose`. Never run `querySelector` inside `requestAnimationFrame` — cache DOM refs once in `constructor`.
- `evaluatePose(state, t, ctx)` must remain pure and return finite numbers for every bone property (`x`, `y`, `r`, `sx`, `sy`), `shadowScale`, `pupilX`, and `pupilY` across all 15 states plus `dragging: true`.
- Keep `walking` stride alternating between `legL` and `legR` with opposite `armL`/`armR` swing.
- Respect `motion === false` and `prefers-reduced-motion: reduce` by stopping the `rAF` loop and calling `rig.snap()`.

## Adding a Clothing Skin

1. Add the skin ID to `SKIN_IDS` and its swatch/palette entry (`--dress-1`, `--dress-2`, `--dress-hi`, `--trim`, `--lace`, `--apron`, `--apron-shade`, `--ribbon`, `--ribbon-dark`, `--sock`, `--shoe`, `--shoe-hi`, `--prop-1`, `--prop-2`, `--prop-glow`, `--badge-bg`, `--ink-line`) in `src/skins.js`.
2. Add any unique silhouette accessories inside `<g data-skin-only="<id>">` in `src/rig.js` and a matching display rule in `src/pet.css`.
3. Add localized `skin.<id>` labels to `en`, `ru`, and `zh` in `src/i18n.js`.
4. Run `node tools/build.mjs && node tools/check.mjs` to rebuild `lib/client.js` and verify invariants.
