---
name: skeletal-rig
description: Conventions for the Live2D-style 2D cutout WebP skeletal model, pose solver, animation loop, and clothing skins in dsh-plugin-vpet. Use when editing src/rig.js, src/skins.js, assets/rig/, tools/build-rig-parts.py, or preview/index.html.
---

# Skeletal Rig

Live2D-style 2D cutout skeletal puppet (`viewBox="0 0 220 240"`) using 35 aligned transparent WebP artwork parts (`assets/rig/`, ~199 KiB total) mounted on a hierarchical bone tree with smooth exponential damping in `requestAnimationFrame`. Matches the original chibi whale-maid art style (`maid`) and includes a **full-dark monochrome Gothic** skin (`gothic`: zero red, jet-black hair & tail, winged black eyeliner, black lips).

## Asset Layout (`assets/rig/`)

- `maid/` (15 files): `head`, `head_happy`, `head_sleep`, `head_star`, `head_panic`, `head_blank`, `back_hair`, `tail`, `torso` (outer sleeves trimmed), `upper_arm_l`, `upper_arm_r`, `forearm_l`, `forearm_r`, `leg_l`, `leg_r`.
- `gothic/` (16 files): full-dark monochrome counterparts including `head*`, `back_hair`, `tail`, sleeveless corset `torso`, `upper_arm_l`, `upper_arm_r`, `forearm_l`, `forearm_r`, `leg_l`, `leg_r`, `coffee`.
- `props/` (4 files): `keyboard`, `coffee`, `book`, `orb` (awkward oversized headphones removed — `music` uses animated floating `♪ ♫ ♬` notes).
- **Arm layering & tucked sleep pose:** Render `armL`/`armR` **in front of** `torso` (still behind `head`) so hands rest cleanly on her lap/apron during `sleeping` and clasp politely in front during `waiting`, `coffee`, `reading`, and `typing`. In `sleeping`, tuck `legL`/`legR` inward underneath the skirt (`±54°`, `sy: 0.72`) and anchor the sleep bubble at the lowered cheek position (`cy="132"`).
- **Full-head expression swapping (zero seam):** Replaced partial face-patch overlays (`assets/rig/expr/`) with full normalized `200×174` head WebPs per expression (`align_bottom=True`). Blinking and expression transitions have 0px jitter and zero temple shadow/seam.
- **Under-chin hair trim (neck visibility):** `trim_under_chin_hair()` in `tools/build-rig-parts.py` erases only the stray center back-hair tuft below `chin_y + 3` (`x ∈ [34%..66%]`), leaving cheek-framing side locks intact so the neck, gothic choker + onyx pendant, and maid collar + sky-blue bow stay cleanly visible beneath the chin.
- Generated/sliced offline by `tools/build-rig-parts.py` using chroma-key `greenness = g - max(r, b)` (smooth ramp `28..95`, despill clamp `g <= max(r, b) + 10` where `greenness > 10`).

## Bone Tree & Pivot Invariants

- Nested `<g data-bone="...">` hierarchy with fixed anatomical pivots in `BONE_PIVOTS`:
  - `root` → `hips` → `backHair`, `tail`, `legL`, `legR`, `torso` → `armL` → `forearmL`, `armR` → `forearmR`, `head`.
- SVG `rotate(+θ)` is clockwise:
  - `armL`: positive `+` raises arm outward/up-left; negative `-` moves inward across chest.
  - `armR`: negative `-` raises arm outward/up-right; positive `+` moves inward across chest.
- Never run `querySelector` inside `requestAnimationFrame` — cache DOM refs once in `constructor`.
- `evaluatePose(state, t, ctx)` must remain pure and return finite numbers for every bone property (`x`, `y`, `r`, `sx`, `sy`) and `shadowScale` across all 16 states (including mouse-rub `petting` reaction with floating hearts and no drawn hand) plus `dragging: true`.
- Keep click squash gentle (`impulse(0.04)`, clamped to `±0.045` with damped spring `180, 14`) so clicks produce a soft elastic bounce rather than flattening the sprite.
- Keep `walking` stride alternating between `legL` and `legR` with opposite `armL`/`armR` swing, and lift only the swinging foot (`legL.y` / `legR.y`) so the planted foot stays grounded.
- **Arm canvas & cuff split:** `split_arm_at_elbow()` normalizes both skins' arms to 86px height on a spacious `100×124` canvas (shoulder top locked at `y=14`, 24px bottom clearance so fingers never clip), erases both peach skin AND its dark outline from `upper_arm_*`, and leaves only skin + outline + rounded 4px cuff cap on `forearm_*` with `±16°` relaxed inward bend.
- **Per-skin slender shoulder placement (`ARM_LAYOUT`):** Mount arms at petite `34×42` size directly on each bodice's measured shoulder width (`maid`: `x=65/121, y=122`, elbows `[82,142]`/`[137,142]`; `gothic`: `x=71/115, y=122`, elbows `[88,136]`/`[132,136]`) with a rounded 9px skin cap tucked up inside the cuff, and update `this.pivots` in `setSkin()` so neither shoulders nor elbows ever detach during `waving`/`celebrate`/`stretching`.
- **Forearm springs & foreshortening:** Drive `forearmL`/`forearmR` with 2nd-order damped springs (`forearmLSpring`, `forearmRSpring`) driven by shoulder angular velocity plus subtle `sy`/`sx` depth foreshortening so arms swing smoothly instead of looking rigid.
- Respect `motion === false` and `prefers-reduced-motion: reduce` by stopping the `rAF` loop and calling `rig.snap()`.
- **Visual QA rule:** Always verify `preview/index.html` in a real browser across BOTH skins and all 15 cards after modifying part coordinates or layering.

## Adding a Clothing Skin

1. Add all per-skin cutout parts under `assets/rig/<id>/` (`head`, `head_{happy,sleep,star,panic,blank}`, `back_hair`, `tail`, sleeveless `torso`, `arm_l`, `arm_r`, `leg_l`, `leg_r`, plus optional `headphones`/`coffee`).
2. Register the skin keys in `RIG_ASSET_KEYS` (`src/rig.js`), `SKIN_IDS`/`SKINS` (`src/skins.js`), and `skin.<id>` labels in `en`/`ru`/`zh` (`src/i18n.js`).
3. Run `node tools/build.mjs && node tools/check.mjs` and inspect `preview/index.html` in the browser.
